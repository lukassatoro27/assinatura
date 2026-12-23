/** Cliente para as funções públicas de clube-das-flores.sql e para o Supabase Auth. */
export const modo = "supabase" as string;

declare global {
  interface Window {
    CLUBE_CONFIG?: { supabaseUrl?: string; supabasePublishableKey?: string };
  }
}

const url = window.CLUBE_CONFIG?.supabaseUrl?.trim().replace(/\/+$/, "") || "";
const chave = window.CLUBE_CONFIG?.supabasePublishableKey?.trim() || "";
const armazenamento = "clube.sessao:" + url;
const login = () => new Error("LOGIN");
const indisponivel = () =>
  new Error("Não foi possível acessar o clube agora. Tente novamente em instantes.");

// A confirmação de e-mail usa login explícito no site. Nunca abra sessão a
// partir de credenciais recebidas por URL ou as deixe no histórico da página.
if (/[#&](?:access_token|refresh_token)=/.test(window.location.hash)) {
  window.history.replaceState(window.history.state, "", location.pathname + location.search);
}

function configurar() {
  let valido = /^sb_publishable_[\w-]+$/.test(chave);
  if (!valido && chave.startsWith("eyJ")) {
    // Somente a chave pública anon no formato antigo.
    try {
      const corpo = chave.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      valido = JSON.parse(atob(corpo)).role === "anon";
    } catch {
      valido = false;
    }
  }
  try {
    const destino = new URL(url);
    valido =
      valido &&
      destino.origin === url &&
      (destino.protocol === "https:" ||
        ["localhost", "127.0.0.1", "[::1]"].includes(destino.hostname));
  } catch {
    valido = false;
  }
  if (!valido)
    throw new Error(
      "O acesso ao clube ainda não foi configurado. Verifique os dados públicos do Supabase em config.js.",
    );
}

type Sessao = {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  email: string;
  nome: string;
};

function ler(): Sessao | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(armazenamento) || "null");
    return s?.access_token && s?.refresh_token && Number.isFinite(s.expires_at) ? s : null;
  } catch {
    return null;
  }
}

function guardar(dados: any, anterior?: Sessao): Sessao {
  if (!dados?.access_token || !dados?.refresh_token) throw indisponivel();
  const u = dados.user;
  const nome = u?.user_metadata?.nome || u?.user_metadata?.full_name;
  const s: Sessao = {
    access_token: dados.access_token,
    refresh_token: dados.refresh_token,
    expires_at:
      Number(dados.expires_at) || Math.floor(Date.now() / 1000) + Number(dados.expires_in || 3600),
    email: u?.email || anterior?.email || "",
    nome: typeof nome === "string" ? nome : anterior?.nome || "",
  };
  try {
    sessionStorage.setItem(armazenamento, JSON.stringify(s));
  } catch {
    throw new Error("Habilite o armazenamento de sessão do navegador para entrar.");
  }
  return s;
}

async function enviar(caminho: string, corpo: object, token?: string) {
  const controller = new AbortController();
  const limite = setTimeout(() => controller.abort(), 20000);
  try {
    const res = await fetch(url + caminho, {
      method: "POST",
      headers: {
        apikey: chave,
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(corpo),
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: controller.signal,
    });
    const dados = res.status === 204 ? null : await res.json();
    return { ok: res.ok, status: res.status, dados };
  } catch {
    throw new Error(
      "Não foi possível confirmar a operação. Confira sua conexão e tente novamente.",
    );
  } finally {
    clearTimeout(limite);
  }
}

function falha({ status, dados }: Awaited<ReturnType<typeof enviar>>) {
  const mensagens: Record<string, string> = {
    invalid_credentials: "E-mail ou senha incorretos.",
    weak_password: "Escolha uma senha mais forte, combinando letras, números e símbolos.",
    email_not_confirmed: "Confirme o e-mail de cadastro antes de entrar.",
    email_address_invalid: "Confira o endereço de e-mail.",
    email_exists: "Se você já possui uma conta, use a opção de entrar.",
    user_already_exists: "Se você já possui uma conta, use a opção de entrar.",
    signup_disabled: "O cadastro está temporariamente fechado.",
    PGRST202: "As funções do clube ainda não estão disponíveis no banco de dados.",
  };
  const codigo = dados?.error_code || dados?.code;
  if (codigo === "42501" && dados?.message === "Entre na sua conta para continuar.") return login();
  if (["22023", "P0002"].includes(codigo) && typeof dados?.message === "string") {
    return new Error(dados.message);
  }
  if (status === 429)
    return new Error("Muitas tentativas. Aguarde alguns minutos para tentar novamente.");
  if (mensagens[codigo]) return new Error(mensagens[codigo]);
  if (status === 409)
    return new Error("Já existe um registro com esses dados. Consulte sua conta.");
  return indisponivel();
}

// Um único refresh simultâneo impede o reúso acidental do mesmo token.
let renovacao: { token: string; promessa: Promise<Sessao> } | undefined;

async function renovar(s: Sessao): Promise<Sessao> {
  if (renovacao?.token === s.refresh_token) return renovacao.promessa;
  const promessa = (async () => {
    const resposta = await enviar("/auth/v1/token?grant_type=refresh_token", {
      refresh_token: s.refresh_token,
    });
    if (ler()?.refresh_token !== s.refresh_token) throw login();
    if (!resposta.ok) {
      if ([400, 401, 403].includes(resposta.status)) {
        sessionStorage.removeItem(armazenamento);
        throw login();
      }
      throw falha(resposta);
    }
    return guardar(resposta.dados, s);
  })();
  renovacao = { token: s.refresh_token, promessa };
  try {
    return await promessa;
  } finally {
    if (renovacao?.promessa === promessa) renovacao = undefined;
  }
}

export async function acessar(tipo: string, email: string, senha: string): Promise<string> {
  configurar();
  if (!["entrar", "criar"].includes(tipo))
    throw new Error("Selecione como deseja acessar o clube.");
  const criando = tipo === "criar";
  const r = await enviar(criando ? "/auth/v1/signup" : "/auth/v1/token?grant_type=password", {
    email: email.trim(),
    password: senha,
  });
  if (!r.ok) throw falha(r);
  if (criando && !r.dados?.access_token) {
    return "Confira seu e-mail para confirmar o cadastro. Em seguida, entre com seu e-mail e senha.";
  }
  guardar(r.dados);
  return "";
}

export async function sair(): Promise<void> {
  const s = ler();
  if (!s) return;
  sessionStorage.removeItem(armazenamento);
  // Revoga apenas a sessão atual. A cópia local já foi descartada, inclusive sem rede.
  await enviar("/auth/v1/logout?scope=local", {}, s.access_token).catch(() => undefined);
}

export async function rpc<T = any>(nome: string, args: Record<string, unknown> = {}): Promise<T> {
  configurar();
  if (!["catalogo", "conta", "solicitar", "lembrete", "excluir_lembrete"].includes(nome)) {
    throw new Error("Operação desconhecida.");
  }
  const caminho = "/rest/v1/rpc/clube_" + nome;
  let s: Sessao | null = null;
  if (nome !== "catalogo") {
    s = ler();
    if (!s) throw login();
    if (s.expires_at * 1000 < Date.now() + 30000) s = await renovar(s);
  }
  let r = await enviar(caminho, args, s?.access_token);
  if (s && r.status === 401) {
    if (ler()?.access_token !== s.access_token) throw login();
    s = await renovar(s);
    r = await enviar(caminho, args, s.access_token);
    if (r.status === 401) {
      if (ler()?.access_token === s.access_token) sessionStorage.removeItem(armazenamento);
      throw login();
    }
  }
  if (!r.ok) throw falha(r);
  const dados = r.dados;
  if (!dados || typeof dados !== "object") throw indisponivel();
  if (nome === "conta" && s) {
    return {
      ...dados,
      email: s.email || dados.email || "",
      nome: dados.nome || s.nome || "",
      solicitacoes: dados.solicitacoes || [],
      lembretes: dados.lembretes || [],
    } as T;
  }
  return dados as T;
}
