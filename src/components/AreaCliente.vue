<script setup lang="ts">
import { computed, onMounted, ref, reactive } from "vue";
import { CalendarPlus, Trash2 } from "@lucide/vue";
import { base, type Conta, type Lembrete, type Linha } from "../catalogo";
import { acessar, modo, rpc, sair } from "../api";
import Foto from "./Foto.vue";

const props = defineProps<{
  aba: string;
  plano: string | null;
  itens: Linha[];
  chave: string;
}>();
const emit = defineEmits<{
  abrir: [slug: string];
  concluir: [id: string];
}>();

const conta = ref<Conta | null>(null);
const aguarde = ref(true);
const ocupado = ref(false);
const entrar = ref(false);
const criar = ref(false);
const aviso = ref("");
const erro = ref("");
const remover = ref("");
const emailAcesso = ref("");
const senha = ref("");

const entrega = reactive({
  nome: "",
  email: "",
  telefone: "",
  cidade: "",
  cep: "",
  presente: false,
  destinatario: "",
  observacoes: "",
});
const novaData = reactive({ nome: "", ocasiao: "", data: "" });

const convite = computed(() => {
  if (props.aba === "checkout") return "Entre para registrar seu pedido de orçamento.";
  if (props.aba === "concierge") return "Entre para cadastrar suas datas especiais.";
  return "Entre para consultar seus pedidos e lembretes.";
});

const nomes = new Map([...base.planos, ...base.produtos].map((i) => [i.slug, i.nome]));
const dataPedido = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo" });

function limparMensagens() {
  erro.value = "";
  aviso.value = "";
}

function tratarErro(e: unknown) {
  if (e instanceof Error && e.message === "LOGIN") {
    if (conta.value) aviso.value = "Entre de novo para continuar.";
    conta.value = null;
    entrar.value = true;
    return;
  }
  erro.value =
    e instanceof Error && !(e instanceof TypeError) ? e.message : "Confira a conexão e tente novamente.";
}

async function carregarConta() {
  aguarde.value = true;
  entrar.value = false;
  limparMensagens();
  try {
    const cliente = await rpc<Conta>("conta");
    conta.value = cliente;
    entrega.nome = cliente.nome || "";
    entrega.email = cliente.email || "";
  } catch (e) {
    tratarErro(e);
  } finally {
    aguarde.value = false;
  }
}

onMounted(carregarConta);

async function executar(acao: () => Promise<void>) {
  if (ocupado.value) return;
  limparMensagens();
  ocupado.value = true;
  try {
    await acao();
  } catch (e) {
    tratarErro(e);
  } finally {
    ocupado.value = false;
  }
}

function alternarAcesso() {
  criar.value = !criar.value;
  senha.value = "";
  limparMensagens();
}

function autenticar() {
  return executar(async () => {
    const info = await acessar(criar.value ? "criar" : "entrar", emailAcesso.value, senha.value);
    senha.value = "";
    if (info) {
      aviso.value = info;
      criar.value = false;
      return;
    }
    await carregarConta();
  });
}

function encerrarSessao() {
  return executar(async () => {
    await sair();
    emit("abrir", "");
  });
}

function solicitar() {
  return executar(async () => {
    const telefone = entrega.telefone.replace(/\D/g, "");
    const cep = entrega.cep.replace(/\D/g, "");
    if (!/^(55)?\d{10,11}$/.test(telefone)) throw new Error("Confira o telefone com DDD.");
    if (cep.length !== 8) throw new Error("O CEP deve ter 8 dígitos.");
    if (entrega.nome.length < 2 || entrega.cidade.length < 2)
      throw new Error("Confira o nome e a cidade de entrega.");
    if (entrega.presente && entrega.destinatario.length < 2)
      throw new Error("Informe o nome de quem vai receber o presente.");
    const { id } = await rpc<{ id: string }>("solicitar", {
      p_dados: {
        ...entrega,
        telefone,
        cep,
        destinatario: entrega.presente ? entrega.destinatario : "",
        plano: props.plano,
        itens: props.itens,
        chave: props.chave,
      },
    });
    emit("concluir", id);
  });
}

function salvarData() {
  return executar(async () => {
    const cliente = conta.value;
    if (!cliente) return;
    if (!novaData.nome || !novaData.ocasiao) throw new Error("Preencha o nome da pessoa e a ocasião.");
    const novo = await rpc<Lembrete>("lembrete", {
      p_nome: novaData.nome,
      p_ocasiao: novaData.ocasiao,
      p_data: novaData.data,
    });
    cliente.lembretes = [...cliente.lembretes.filter((l) => l.id !== novo.id), novo].sort((a, b) =>
      a.data.localeCompare(b.data),
    );
    Object.assign(novaData, { nome: "", ocasiao: "", data: "" });
    aviso.value = "Data salva. Adicione ao seu calendário para receber o lembrete.";
  });
}

function excluirData(id: string) {
  return executar(async () => {
    const cliente = conta.value;
    if (!cliente) return;
    await rpc("excluir_lembrete", { p_id: id });
    cliente.lembretes = cliente.lembretes.filter((l) => l.id !== id);
    remover.value = "";
    aviso.value = "Data removida.";
  });
}

function calendario(l: Lembrete) {
  const titulo = (l.ocasiao + " • " + l.nome)
    .replace(/\\/g, "\\\\")
    .replace(/[\r\n]+/g, " ")
    .replace(/[,;]/g, (m) => "\\" + m);
  const linhas = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//O Clube das Flores//Concierge//PT-BR",
    "BEGIN:VEVENT",
    "UID:" + l.id + "@clubedasflores",
    "DTSTAMP:" + new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
    "DTSTART;VALUE=DATE:" + l.data.replace(/-/g, ""),
    "SUMMARY:" + titulo,
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    "TRIGGER:-P7D",
    "DESCRIPTION:Planejar o presente com o Clube das Flores",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ];
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([linhas.join("\r\n")], { type: "text/calendar;charset=utf-8" }),
  );
  link.download = "concierge-" + l.data + ".ics";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1500);
}
</script>

<template>
  <slot v-if="aba === 'checkout'" name="resumo" />
  <div v-else-if="aba === 'concierge'" class="desc-concierge">
    <Foto id="convite" />
    <p>
      Guarde aniversários e outras datas especiais. Para receber um aviso uma semana antes, importe o
      lembrete no seu calendário.
    </p>
  </div>

  <p v-if="aguarde" role="status">Consultando sua conta…</p>

  <template v-else-if="entrar">
    <p>{{ convite }}</p>
    <form v-if="modo === 'supabase'" @submit.prevent="autenticar">
      <label>
        E-mail
        <input
          v-model.trim="emailAcesso"
          required
          name="email"
          type="email"
          autocomplete="email"
          maxlength="254"
          placeholder="nome@exemplo.com"
        />
      </label>
      <label>
        Senha
        <input
          v-model="senha"
          name="senha"
          required
          :minlength="criar ? 8 : 1"
          type="password"
          :autocomplete="criar ? 'new-password' : 'current-password'"
          :placeholder="criar ? 'Pelo menos 8 caracteres' : 'Sua senha'"
        />
      </label>
      <p v-if="erro" class="erro" role="alert">{{ erro }}</p>
      <p v-if="aviso" class="aviso" role="status">{{ aviso }}</p>
      <button type="submit" class="botao cheio" :disabled="ocupado">
        {{ ocupado ? "Aguarde…" : criar ? "Criar conta" : "Entrar" }}
      </button>
      <button type="button" class="link" :disabled="ocupado" @click="alternarAcesso">
        {{ criar ? "Já tenho uma conta" : "Criar minha conta" }}
      </button>
    </form>
    <a v-else href="/signin-with-chatgpt?return_to=/" target="_top" class="botao">
      Entrar com ChatGPT
    </a>
  </template>

  <template v-else-if="!conta">
    <p v-if="erro" class="erro" role="alert">{{ erro }}</p>
    <button class="link" @click="carregarConta">Tentar novamente</button>
  </template>

  <form v-else-if="aba === 'checkout'" @submit.prevent="solicitar">
    <h3>Seus dados</h3>
    <label>
      Nome completo
      <input
        v-model.trim="entrega.nome"
        name="nome"
        required
        minlength="2"
        maxlength="120"
        autocomplete="name"
      />
    </label>
    <div class="dupla">
      <label>
        E-mail
        <input
          v-model.trim="entrega.email"
          required
          name="email"
          type="email"
          autocomplete="email"
          maxlength="254"
          placeholder="nome@exemplo.com"
        />
      </label>
      <label>
        WhatsApp com DDD
        <input
          v-model.trim="entrega.telefone"
          type="tel"
          name="telefone"
          autocomplete="tel"
          required
          maxlength="22"
          placeholder="(19) 99999-9999"
        />
      </label>
    </div>
    <h3>Onde será a entrega?</h3>
    <div class="dupla">
      <label>
        Cidade
        <input
          v-model.trim="entrega.cidade"
          name="cidade"
          autocomplete="address-level2"
          required
          minlength="2"
          maxlength="100"
        />
      </label>
      <label>
        CEP
        <input
          v-model.trim="entrega.cep"
          name="cep"
          autocomplete="postal-code"
          inputmode="numeric"
          required
          maxlength="9"
          placeholder="00000-000"
        />
      </label>
    </div>
    <label class="check">
      <input v-model="entrega.presente" type="checkbox" />
      É um presente
    </label>
    <label v-if="entrega.presente">
      Quem vai receber?
      <input
        v-model.trim="entrega.destinatario"
        name="destinatario"
        required
        minlength="2"
        maxlength="120"
      />
    </label>
    <label>
      Observações (opcional)
      <textarea
        v-model.trim="entrega.observacoes"
        name="observacoes"
        maxlength="1000"
        placeholder="Preferência de data ou flores, por exemplo."
      ></textarea>
    </label>
    <p class="nota">
      Seus dados serão usados pela Shopping de Flores para preparar o orçamento e combinar a entrega. A
      solicitação fica pendente até a confirmação, sem cobrança automática.
    </p>
    <p v-if="erro" class="erro" role="alert">{{ erro }}</p>
    <button type="submit" class="botao cheio" :disabled="ocupado">
      {{ ocupado ? "Aguarde…" : "Enviar solicitação" }}
    </button>
    <button type="button" :disabled="ocupado" class="link" @click="emit('abrir', 'sacola')">
      Voltar à sacola
    </button>
  </form>

  <template v-else-if="aba === 'concierge'">
    <form @submit.prevent="salvarData">
      <label>
        Nome da pessoa
        <input
          v-model.trim="novaData.nome"
          name="nome"
          required
          maxlength="120"
          placeholder="Quem você quer presentear?"
        />
      </label>
      <div class="dupla">
        <label>
          Ocasião
          <input
            v-model.trim="novaData.ocasiao"
            name="ocasiao"
            required
            maxlength="120"
            placeholder="Aniversário"
          />
        </label>
        <label>
          Data especial
          <input
            v-model="novaData.data"
            name="data"
            type="date"
            min="1900-01-01"
            max="9999-12-31"
            required
          />
        </label>
      </div>
      <button type="submit" class="botao cheio" :disabled="ocupado">
        {{ ocupado ? "Aguarde…" : "Salvar data" }}
      </button>
      <p v-if="erro" class="erro" role="alert">{{ erro }}</p>
      <p v-if="aviso" class="aviso" role="status">{{ aviso }}</p>
    </form>
    <h3 v-if="conta.lembretes.length">Minhas datas</h3>
    <div v-for="l in conta.lembretes" :key="l.id" class="lembrete">
      <div>
        <b>{{ l.nome }} · {{ l.ocasiao }}</b>
        <span>{{ l.data.split("-").reverse().join("/") }}</span>
        <button class="link" @click="calendario(l)">
          <CalendarPlus :size="18" />Adicionar ao calendário
        </button>
      </div>
      <button
        v-if="remover !== l.id"
        class="icone"
        :aria-label="'Excluir data de ' + l.nome"
        :disabled="ocupado"
        @click="remover = l.id"
      >
        <Trash2 />
      </button>
      <div v-else>
        <button class="link" :disabled="ocupado" @click="excluirData(l.id)">Excluir</button>
        <button class="link" :disabled="ocupado" @click="remover = ''">Cancelar</button>
      </div>
    </div>
  </template>

  <div v-else class="minha">
    <p>{{ conta.nome || conta.email }}</p>
    <h3>Minhas solicitações</h3>
    <p v-if="!conta.solicitacoes.length">Você ainda não fez uma solicitação.</p>
    <div v-for="p in conta.solicitacoes" :key="p.id" class="resumo">
      <b>{{ p.id.slice(0, 8).toUpperCase() }} · {{ p.status }}</b>
      <p v-if="p.plano">
        {{ nomes.get(p.plano) || p.plano
        }}{{ p.status_assinatura ? " · assinatura " + p.status_assinatura : "" }}
      </p>
      <p v-for="i in p.itens" :key="i.slug">{{ i.quantidade }} × {{ nomes.get(i.slug) || i.slug }}</p>
      <span>{{ dataPedido.format(new Date(p.criado_em)) }} · {{ p.cidade }}</span>
    </div>
    <p v-if="erro" class="erro" role="alert">{{ erro }}</p>
    <button class="botao cheio" @click="emit('abrir', 'planos')">Ver planos</button>
    <button class="link" @click="emit('abrir', 'concierge')">
      Concierge Afetivo ({{ conta.lembretes.length }})
    </button>
    <button v-if="modo === 'supabase'" class="link" :disabled="ocupado" @click="encerrarSessao">
      Sair da conta
    </button>
    <a v-else class="link" href="/signout-with-chatgpt?return_to=/" target="_top">Sair da conta</a>
  </div>
</template>
