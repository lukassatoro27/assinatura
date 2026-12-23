import { computed, onMounted, ref, watch } from "vue";
import { base, mesclar, type Catalogo, type Item, type Linha } from "./catalogo";
import { modo, rpc } from "./api";

// Mantém as chaves já usadas na instalação anterior. Nenhum dado de entrega vai para a sacola.
function ler(chave: string) {
  try {
    return JSON.parse(localStorage.getItem("flores:" + chave) || "null");
  } catch {
    return null;
  }
}
function guardar(chave: string, dados: unknown) {
  try {
    localStorage.setItem("flores:" + chave, JSON.stringify(dados));
  } catch {
    /* O modo privado ainda permite comprar na aba atual. */
  }
}
export function useClube() {
  const catalogo = ref<Catalogo>(base);
  const planos = computed(() => catalogo.value.planos);
  const produtos = computed(() => catalogo.value.produtos);
  const todos = computed(() => [...planos.value, ...produtos.value]);
  const salvo = ler("sacola");
  const lista = ler("favoritos");
  const favoritos = ref<string[]>(
    Array.isArray(lista) ? [...new Set<string>(lista.filter((s) => typeof s === "string"))] : [],
  );
  const plano = ref<string>(typeof salvo?.plano === "string" ? salvo.plano : "");
  const chave = ref<string>(
    typeof salvo?.chave === "string" && /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(salvo.chave)
      ? salvo.chave
      : "",
  );
  const itens = ref<Linha[]>([]);
  if (Array.isArray(salvo?.itens)) {
    for (const item of salvo.itens) {
      if (
        typeof item?.slug === "string" &&
        Number.isInteger(item.quantidade) &&
        item.quantidade > 0 &&
        item.quantidade <= 99 &&
        !itens.value.some((i) => i.slug === item.slug)
      )
        itens.value.push({ slug: item.slug, quantidade: item.quantidade });
    }
  }
  const atual = computed(() => planos.value.find((i) => i.slug === plano.value));
  const avulsos = computed(() =>
    itens.value.flatMap((l) => {
      const p = produtos.value.find((i) => i.slug === l.slug);
      return p ? [{ produto: p, quantidade: l.quantidade }] : [];
    }),
  );
  const linhas = computed(() =>
    avulsos.value.map(({ produto, quantidade }) => ({ slug: produto.slug, quantidade })),
  );
  const quantidade = computed(() =>
    avulsos.value.reduce((n, l) => n + l.quantidade, atual.value ? 1 : 0),
  );
  const total = computed(() => {
    if (atual.value && atual.value.preco_centavos == null) return null;
    let subtotal = atual.value?.preco_centavos || 0;
    for (const { produto, quantidade } of avulsos.value) {
      if (produto.preco_centavos == null) return null;
      subtotal += quantidade * produto.preco_centavos;
    }
    return subtotal;
  });
  onMounted(async () => {
    if (modo !== "supabase") return;
    try {
      const dados = await rpc<Catalogo>("catalogo");
      catalogo.value = mesclar(dados);
      if ((plano.value && !atual.value) || itens.value.length !== linhas.value.length) {
        plano.value = atual.value?.slug ?? "";
        itens.value = linhas.value;
        chave.value = "";
      }
    } catch {
      /* Sem dados do servidor, o catálogo inicial só mostra valores sob consulta. */
    }
  });
  watch(favoritos, (f) => guardar("favoritos", f));
  watch([plano, itens, chave], ([plano, itens, chave]) => guardar("sacola", { plano, itens, chave }));
  function favoritar(slug: string) {
    favoritos.value = favoritos.value.includes(slug)
      ? favoritos.value.filter((i) => i !== slug)
      : [...favoritos.value, slug];
  }
  function definirPlano(slug: string) {
    if (plano.value !== slug) chave.value = "";
    plano.value = slug;
  }
  function mudar(slug: string, qtd: number) {
    const ids = itens.value.filter((i) => i.slug !== slug);
    if (qtd > 0) ids.push({ slug, quantidade: Math.min(qtd, 99) });
    itens.value = ids.sort((a, b) => a.slug.localeCompare(b.slug));
    chave.value = "";
  }
  function adicionar(item: Item) {
    if (item.arranjos_mes) definirPlano(item.slug);
    else mudar(item.slug, 1 + (itens.value.find((i) => i.slug === item.slug)?.quantidade ?? 0));
  }
  function iniciarPedido() {
    if (!chave.value) chave.value = crypto.randomUUID();
  }
  function limparSacola() {
    itens.value = [];
    plano.value = "";
    chave.value = "";
  }
  return {
    planos,
    produtos,
    todos,
    favoritos,
    atual,
    avulsos,
    linhas,
    quantidade,
    total,
    chave,
    favoritar,
    definirPlano,
    mudar,
    adicionar,
    iniciarPedido,
    limparSacola,
  };
}
