<script setup lang="ts">
import { computed, ref } from "vue";
import { BookOpen, CalendarHeart, Check, Heart, Search } from "@lucide/vue";
import AreaCliente from "./components/AreaCliente.vue";
import Cabecalho from "./components/Cabecalho.vue";
import Inicio from "./components/Inicio.vue";
import Janela from "./components/Janela.vue";
import Sacola from "./components/Sacola.vue";
import Produto from "./components/Produto.vue";
import Foto from "./components/Foto.vue";
import { useClube } from "./useClube";
import { artigos, frequencia, brl, limpar, type Item } from "./catalogo";

const {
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
} = useClube();
const aba = ref("");
const busca = ref("");
const protocolo = ref("");
const titulos: Record<string, string> = {
  planos: "Conheça os planos",
  sobre: "O Clube das Flores",
  loja: "Loja do Clube",
  favoritos: "Meus favoritos",
  busca: "Buscar no Clube",
  sacola: "Minha sacola",
  conta: "Minha conta",
  concierge: "Concierge Afetivo",
  checkout: "Solicitar orçamento",
  cuidados: "Cuide das suas flores",
  menu: "Menu",
  sucesso: "Solicitação recebida",
};
const detalhe = computed(() => todos.value.find((i) => i.slug === aba.value));
const artigo = computed(() => artigos.find((a) => a.slug === aba.value));
const titulo = computed(
  () => detalhe.value?.nome || artigo.value?.titulo || titulos[aba.value] || "Catálogo",
);
const lista = computed(() => {
  if (aba.value === "planos") return planos.value;
  if (aba.value === "loja") return produtos.value;
  return todos.value.filter((i) => favoritos.value.includes(i.slug));
});
const resultados = computed(() => {
  const termos = limpar(busca.value).split(" ");
  const opcoes = [
    ...todos.value.map((i) => ({
      slug: i.slug,
      nome: i.nome,
      info: i.descricao + " " + (i.arranjos_mes ? frequencia(i) + " assinatura" : ""),
    })),
    ...artigos.map((a) => ({ slug: a.slug, nome: a.titulo, info: "flores cuidados diário" })),
    { slug: "concierge", nome: "Concierge Afetivo", info: "lembretes datas aniversários presentes" },
  ];
  return opcoes.filter((r) => termos.every((t) => limpar(r.nome + " " + r.info).includes(t)));
});
function abrir(id: string) {
  if (id === "checkout") iniciarPedido();
  if (id === "busca") busca.value = "";
  aba.value = id;
}
function escolher(i: Item) {
  adicionar(i);
  abrir("sacola");
}
function concluir(id: string) {
  protocolo.value = id;
  limparSacola();
  abrir("sucesso");
}
</script>
<template>
  <Cabecalho :planos="planos" :favoritos="favoritos.length" :quantidade="quantidade" @abrir="abrir" />
  <Inicio :planos="planos" @abrir="abrir" />
  <Janela
    v-if="aba"
    :key="aba"
    :titulo="titulo"
    :ampla="['loja', 'planos', 'favoritos'].includes(aba)"
    @fechar="abrir('')"
  >
    <nav v-if="aba === 'menu'" class="menu-celular">
      <button @click="abrir('planos')">Assinaturas</button>
      <button @click="abrir('loja')">Loja do Clube</button>
      <button @click="abrir('concierge')">Concierge Afetivo</button>
      <button @click="abrir('cuidados')">Cuide das suas Flores</button>
      <a href="#diario" @click="abrir('')">Nosso Diário Floral</a>
      <button @click="abrir('busca')">Buscar no Clube</button>
      <button @click="abrir('favoritos')">Favoritos</button>
      <button @click="abrir('conta')">Minha conta</button>
      <button class="botao" @click="abrir('planos')">Assine agora</button>
    </nav>
    <div v-else-if="aba === 'sobre'" class="editorial">
      <img class="apresentacao" :src="'./assets/clube.webp'" alt="Caixa do Clube com flores frescas" />
      <h3>Como funciona a assinatura?</h3>
      <p>
        Escolha quantos arranjos quer receber por mês e informe a cidade e o CEP. Você pode assinar para
        a sua casa ou presentear alguém.
      </p>
      <p>
        A equipe da Shopping de Flores confirma a disponibilidade das flores, os valores e as datas de
        entrega com você antes da ativação.
      </p>
      <button class="botao" @click="abrir('planos')">Ver planos de assinatura</button>
    </div>
    <template v-else-if="['loja', 'planos', 'favoritos'].includes(aba)">
      <p v-if="aba === 'planos'">
        Escolha a frequência dos arranjos. A seleção de flores varia conforme a estação.
      </p>
      <p v-else-if="aba === 'loja'">
        Escolha um produto avulso ou acrescente um presente à sua primeira entrega.
      </p>
      <p v-else>Seus favoritos ficam salvos neste navegador.</p>
      <div class="cards">
        <Produto
          v-for="item in lista"
          :key="item.slug"
          :item="item"
          :atual="atual"
          :salvo="favoritos.includes(item.slug)"
          @abrir="abrir"
          @favoritar="favoritar"
          @escolher="escolher"
        />
      </div>
      <div v-if="aba === 'favoritos' && !lista.length" class="vazio">
        <Heart />
        <h3>Você ainda não tem favoritos</h3>
        <p>Toque no coração de um plano ou produto para salvá-lo aqui.</p>
        <button class="botao" @click="abrir('planos')">Conhecer os planos</button>
        <button class="link" @click="abrir('loja')">Visitar a loja</button>
      </div>
      <p v-else-if="!lista.length">O catálogo está temporariamente indisponível.</p>
    </template>
    <div v-else-if="detalhe" class="detalhe">
      <Produto
        :item="detalhe"
        :atual="atual"
        :salvo="favoritos.includes(detalhe.slug)"
        @abrir="abrir"
        @favoritar="favoritar"
        @escolher="escolher"
      />
      <p>
        {{
          detalhe.arranjos_mes
            ? "A composição acompanha a estação. Você combina os dias de entrega com a equipe antes de ativar a assinatura."
            : "Item avulso, com disponibilidade e entrega confirmadas pela equipe."
        }}
      </p>
      <button class="link" @click="abrir(detalhe.arranjos_mes ? 'planos' : 'loja')">
        {{ detalhe.arranjos_mes ? "Comparar todos os planos" : "Ver todos os produtos" }}
      </button>
    </div>
    <template v-else-if="aba === 'busca'">
      <label class="campo-busca"
        ><Search /><input
          autofocus
          type="search"
          placeholder="Ex. lírio, vela ou água"
          aria-label="Pesquisar no Clube"
          v-model="busca"
      /></label>
      <div class="resultados">
        <button v-for="r in resultados" :key="r.slug" @click="abrir(r.slug)">
          <CalendarHeart v-if="r.slug === 'concierge'" /><Foto v-else :id="r.slug" />{{ r.nome }}
        </button>
      </div>
      <p v-if="!resultados.length">Nenhum resultado. Experimente pesquisar por “flores” ou “aroma”.</p>
    </template>
    <Sacola
      v-else-if="aba === 'sacola'"
      :atual="atual"
      :avulsos="avulsos"
      :total="total"
      @abrir="abrir"
      @mudar="mudar"
      @retirar="definirPlano('')"
    />
    <AreaCliente
      v-else-if="['checkout', 'conta', 'concierge'].includes(aba)"
      :aba="aba"
      :plano="atual?.slug || null"
      :itens="linhas"
      :chave="chave"
      @abrir="abrir"
      @concluir="concluir"
    >
      <template #resumo>
        <div class="resumo">
          <p v-if="atual">{{ atual.nome }} · {{ frequencia(atual) }}</p>
          <p v-for="l in avulsos" :key="l.produto.slug">{{ l.quantidade }} × {{ l.produto.nome }}</p>
          <b>{{
            total !== null ? "Subtotal sem frete · " + brl(total) : "Valores e entrega sob consulta"
          }}</b>
        </div>
      </template>
    </AreaCliente>
    <div v-else-if="aba === 'sucesso'" class="vazio">
      <Check />
      <h3>Pedido de orçamento registrado</h3>
      <p>
        Protocolo {{ protocolo.slice(0, 8).toUpperCase() }}. Aguarde a confirmação da equipe sobre
        valores e entrega. A solicitação está pendente e não gera cobrança.
      </p>
      <button class="botao" @click="abrir('conta')">Acompanhar em Minha Conta</button>
    </div>
    <div v-else-if="aba === 'cuidados'" class="editorial">
      <p>
        Corte as pontas das hastes na diagonal, use um vaso limpo e escolha um local fresco, longe do sol
        direto.
      </p>
      <div class="resultados">
        <button v-for="a in artigos" :key="a.slug" @click="abrir(a.slug)">
          <Foto :id="a.slug" />{{ a.titulo }}
        </button>
      </div>
    </div>
    <div v-else-if="artigo" class="editorial">
      <Foto :id="artigo.slug" />
      <div v-for="[nome, passo] of artigo.passos" :key="nome">
        <h3>{{ nome }}</h3>
        <p>{{ passo }}</p>
      </div>
      <button class="link" @click="abrir('cuidados')">
        <BookOpen :size="18" /> Mais dicas de cuidados
      </button>
    </div>
    <p v-else>Esta opção não está disponível no momento.</p>
  </Janela>
</template>
