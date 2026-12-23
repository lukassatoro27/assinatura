// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DOMWrapper, flushPromises, mount, type VueWrapper } from "@vue/test-utils";
import App from "../src/App.vue";
import { base, type Conta, type Linha } from "../src/catalogo";

const api = vi.hoisted(() => ({
  modo: "supabase",
  rpc: vi.fn(),
  acessar: vi.fn(),
  sair: vi.fn(),
}));
vi.mock("../src/api", () => api);

const contaTeste: Conta = {
  nome: "Pessoa de teste",
  email: "cliente@example.invalid",
  solicitacoes: [],
  lembretes: [],
};
const protocolo = "1abcdef2-1234-4f44-8541-099410448000";
let app: VueWrapper;
let conta: Conta;
type Argumentos = {
  p_dados: { plano: string | null; itens: Linha[]; cidade: string };
  p_nome: string;
  p_ocasiao: string;
  p_data: string;
  p_id: string;
};

// O jsdom não implementa a abertura de diálogos em todas as versões.
function elemento(seletor: string) {
  const el = document.querySelector<HTMLElement>(seletor);
  if (!el) throw new Error("Elemento ausente: " + seletor);
  return el;
}

function texto(el: Element) {
  return el.textContent?.replace(/\s+/g, " ").trim() || "";
}

async function clicar(nome: string, escopo = "dialog[open]") {
  const alvo = Array.from(elemento(escopo).querySelectorAll("button")).find(
    (b) => b.getAttribute("aria-label") === nome || texto(b) === nome,
  );
  if (!alvo) throw new Error("Botão ausente em " + escopo + ": " + nome);
  expect(alvo.disabled).toBe(false);
  alvo.click();
  await flushPromises();
}

async function preencher(nome: string, valor: string) {
  const campo = elemento('dialog[open] [name="' + nome + '"]');
  await new DOMWrapper(campo).setValue(valor);
}

async function enviar() {
  await new DOMWrapper(elemento("dialog[open] form")).trigger("submit");
  await flushPromises();
}

async function abrir() {
  app = mount(App, { attachTo: document.body });
  await flushPromises();
}

beforeEach(async () => {
  vi.resetAllMocks();
  localStorage.clear();
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
      },
    },
    close: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = false;
      },
    },
  });
  conta = structuredClone(contaTeste);
  api.rpc.mockImplementation(async (nome: string, args: Argumentos) => {
    switch (nome) {
      case "catalogo":
        return structuredClone(base);
      case "conta":
        return structuredClone(conta);
      case "solicitar": {
        const pedido = args.p_dados;
        conta.solicitacoes.push({
          id: protocolo,
          criado_em: "2027-01-02T15:30:00Z",
          plano: pedido.plano,
          itens: pedido.itens.map(({ slug, quantidade }) => ({ slug, quantidade })),
          cidade: pedido.cidade,
          status: "pendente",
        });
        return { id: protocolo, status: "pendente" };
      }
      case "lembrete": {
        const novo = {
          id: "data-teste",
          nome: args.p_nome,
          ocasiao: args.p_ocasiao,
          data: args.p_data,
        };
        conta.lembretes.push(novo);
        return novo;
      }
      case "excluir_lembrete":
        conta.lembretes = conta.lembretes.filter((l) => l.id !== args.p_id);
        return { id: args.p_id };
      default:
        throw new Error("Função desconhecida: " + nome);
    }
  });
  await abrir();
});

afterEach(() => {
  app.unmount();
  document.body.innerHTML = "";
  localStorage.clear();
});

describe("O Clube das Flores", () => {
  it("compara os três planos e preserva o favorito ao reabrir o site", async () => {
    await clicar("Assine agora", "header");
    const cards = [...document.querySelectorAll("dialog .card")];
    expect(cards.map((c) => texto(c.querySelector("strong")!))).toEqual([
      "Plano Lírio",
      "Plano Tulipa",
      "Plano Orquídea",
    ]);
    expect(cards.map((c) => texto(c.querySelector("b")!))).toEqual([
      "1 arranjo por mês",
      "2 arranjos por mês",
      "4 arranjos por mês",
    ]);
    await clicar("Favoritar Plano Tulipa");
    app.unmount();
    await abrir();
    await clicar("Favoritos (1)", "header");
    expect(document.querySelectorAll("dialog .card")).toHaveLength(1);
    expect(texto(elemento("dialog .card"))).toContain("Plano Tulipa");
    await clicar("Remover dos favoritos, Plano Tulipa");
    expect(document.querySelectorAll("dialog .card")).toHaveLength(0);
  });

  it("encontra uma flor sem acento e abre o plano correspondente", async () => {
    await clicar("Buscar", "header");
    await new DOMWrapper(elemento('dialog input[type="search"]')).setValue("ORQUIDEA");
    expect(document.querySelectorAll("dialog .resultados button")).toHaveLength(1);
    await clicar("Plano Orquídea");
    expect(texto(elemento("dialog"))).toContain("4 arranjos por mês");
  });

  it("combina uma assinatura e avulsos, valida o CEP e registra o presente no histórico", async () => {
    await clicar("Assine agora", "header");
    await clicar("Plano Tulipa");
    await clicar("Escolher plano");
    await clicar("Ver mais produtos");
    await clicar("Vela aromática");
    await clicar("Adicionar à sacola");
    await clicar("Aumentar quantidade de Vela aromática");
    expect(texto(elemento("dialog .qtd"))).toBe("2");
    await clicar("Diminuir quantidade de Vela aromática");
    expect(texto(elemento("dialog .qtd"))).toBe("1");
    await clicar("Aumentar quantidade de Vela aromática");
    await clicar("Solicitar orçamento");
    expect(texto(elemento("dialog .resumo"))).toContain("2 × Vela aromática");
    await preencher("nome", conta.nome);
    await preencher("email", conta.email);
    await preencher("telefone", "(19) 90000-0000");
    await preencher("cidade", "Campinas");
    await preencher("cep", "123");
    expect(document.querySelector('[name="destinatario"]')).toBeNull();
    await new DOMWrapper(elemento('dialog input[type="checkbox"]')).setValue(true);
    await preencher("destinatario", "Outra pessoa");
    await enviar();
    expect(api.rpc.mock.calls.some(([nome]) => nome === "solicitar")).toBe(false);
    await preencher("cep", "13000-000");
    await enviar();
    const pedidos = api.rpc.mock.calls.filter(([nome]) => nome === "solicitar");
    expect(pedidos).toHaveLength(1);
    expect(pedidos[0][1].p_dados).toMatchObject({
      chave: expect.stringMatching(/^[\da-f-]{36}$/i),
      nome: conta.nome,
      email: conta.email,
      telefone: "19900000000",
      cidade: "Campinas",
      cep: "13000000",
      presente: true,
      destinatario: "Outra pessoa",
      plano: "tulipa",
      itens: [{ slug: "vela", quantidade: 2 }],
    });
    expect(texto(elemento("dialog"))).toContain("1ABCDEF2");
    expect(texto(elemento("header .bag"))).toBe("0");
    await clicar("Acompanhar em Minha Conta");
    const linha = texto(elemento("dialog .resumo"));
    expect(linha).toContain("pendente");
    expect(linha).toContain("Plano Tulipa");
    expect(linha).toContain("2 × Vela aromática");
    expect(linha).toContain("Campinas");
  });

  it("salva uma data e exige confirmação para excluir o lembrete", async () => {
    await clicar("Conhecer o concierge", "main");
    await preencher("nome", "Pessoa de teste");
    await preencher("ocasiao", "Aniversário");
    await preencher("data", "2030-03-08");
    await enviar();
    expect(api.rpc).toHaveBeenCalledWith("lembrete", {
      p_nome: "Pessoa de teste",
      p_ocasiao: "Aniversário",
      p_data: "2030-03-08",
    });
    expect(texto(elemento("dialog .lembrete"))).toContain("08/03/2030");
    await clicar("Excluir data de Pessoa de teste");
    expect(conta.lembretes).toHaveLength(1);
    await clicar("Excluir");
    expect(api.rpc).toHaveBeenCalledWith("excluir_lembrete", { p_id: "data-teste" });
    expect(document.querySelector("dialog .lembrete")).toBeNull();
  });
});
