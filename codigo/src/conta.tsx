import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { CalendarPlus, Trash2 } from "lucide-react";
import { base, type Conta, type Lembrete, type Linha } from "./catalogo";
import { acessar, modo, rpc, sair } from "./api";
import { Foto } from "./arte";

type Props = {
  aba: string;
  abrir: (s: string) => void;
  plano: string | null;
  itens: Linha[];
  resumo: ReactNode;
  chave: string;
  concluir: (s: string) => void;
};
function mensagem(e: unknown) {
  return e instanceof Error && !(e instanceof TypeError)
    ? e.message
    : "Confira a conexão e tente novamente.";
}
function nomeDe(slug: string) {
  return [...base.planos, ...base.produtos].find((x) => x.slug === slug)?.nome || slug;
}
function dia(d: string) {
  return d.split("-").reverse().join("/");
}
function calendario(l: Lembrete) {
  const escape = (s: string) =>
    s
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
    "SUMMARY:" + escape(l.ocasiao + " • " + l.nome),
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
export function Area({ aba, abrir, plano, itens, resumo, concluir, chave }: Props) {
  const [conta, setConta] = useState<Conta | null>(null),
    [aguarde, setAguarde] = useState(true),
    [ocupado, setOcupado] = useState(false);
  const [entrar, setEntrar] = useState(false),
    [criar, setCriar] = useState(false),
    [aviso, setAviso] = useState("");
  const [erro, setErro] = useState(""),
    [presente, setPresente] = useState(false),
    [remover, setRemover] = useState("");
  const [tentativa, recarregar] = useState(0);
  useEffect(() => {
    let ativo = true;
    setAguarde(true);
    setErro("");
    rpc<Conta>("conta")
      .then((d) => {
        if (ativo) {
          setConta(d);
          setEntrar(false);
        }
      })
      .catch((e) => {
        if (ativo) {
          if (mensagem(e) === "LOGIN") setEntrar(true);
          else setErro(mensagem(e));
        }
      })
      .finally(() => {
        if (ativo) setAguarde(false);
      });
    return () => {
      ativo = false;
    };
  }, [tentativa]);
  async function executar(fn: () => Promise<void>) {
    if (ocupado) return;
    setErro("");
    setAviso("");
    setOcupado(true);
    try {
      await fn();
    } catch (e) {
      if (mensagem(e) === "LOGIN") {
        setConta(null);
        setEntrar(true);
        setAviso("Entre de novo para continuar.");
      } else setErro(mensagem(e));
    } finally {
      setOcupado(false);
    }
  }
  function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const dados = new FormData(form);
    const campo = (s: string) => String(dados.get(s) || "").trim();
    executar(async () => {
      if (entrar) {
        const info = await acessar(
          criar ? "criar" : "entrar",
          campo("email"),
          String(dados.get("senha") || ""),
        );
        if (info) {
          setAviso(info);
          setCriar(false);
        } else recarregar((t) => t + 1);
      } else if (aba === "checkout") {
        const telefone = campo("telefone").replace(/\D/g, ""),
          cep = campo("cep").replace(/\D/g, "");
        if (!/^(55)?\d{10,11}$/.test(telefone)) throw new Error("Confira o telefone com DDD.");
        if (cep.length !== 8) throw new Error("O CEP deve ter 8 dígitos.");
        if (
          [campo("nome"), campo("cidade"), ...(presente ? [campo("destinatario")] : [])].some(
            (v) => v.length < 2,
          )
        )
          throw new Error("Confira o nome e a cidade de entrega.");
        const pedido = {
          nome: campo("nome"),
          email: campo("email"),
          telefone,
          cep,
          cidade: campo("cidade"),
          presente,
          destinatario: presente ? campo("destinatario") : "",
          observacoes: campo("observacoes"),
          plano,
          itens,
          chave,
        };
        const r = await rpc<{ id: string }>("solicitar", { p_dados: pedido });
        concluir(r.id);
      } else if (aba === "concierge" && conta) {
        const novo = await rpc<Lembrete>("lembrete", {
          p_nome: campo("nome"),
          p_ocasiao: campo("ocasiao"),
          p_data: campo("data"),
        });
        setConta({
          ...conta,
          lembretes: [...conta.lembretes.filter((l) => l.id !== novo.id), novo].sort((a, b) =>
            a.data.localeCompare(b.data),
          ),
        });
        setAviso("Data salva. Adicione ao seu calendário para receber o lembrete.");
        form.reset();
      }
    });
  }
  const status = (
    <>
      {erro && (
        <p className="erro" role="alert">
          {erro}
        </p>
      )}
      {aviso && (
        <p className="aviso" role="status">
          {aviso}
        </p>
      )}
    </>
  );
  const botao = (label: string) => (
    <button type="submit" className="botao cheio" disabled={ocupado}>
      {ocupado ? "Aguarde…" : label}
    </button>
  );
  const email = (
    <label>
      E-mail
      <input
        required
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={conta?.email || ""}
        maxLength={254}
        placeholder="nome@exemplo.com"
      />
    </label>
  );
  const inicio =
    aba === "checkout" ? (
      resumo
    ) : aba === "concierge" ? (
      <div className="desc-concierge">
        <Foto id="convite" />
        <p>
          Guarde aniversários e outras datas especiais. Para receber um aviso uma semana antes,
          importe o lembrete no seu calendário.
        </p>
      </div>
    ) : null;
  if (aguarde)
    return (
      <>
        {inicio}
        <p role="status">Consultando sua conta…</p>
      </>
    );
  if (entrar)
    return (
      <>
        {inicio}
        <p>
          Entre para{" "}
          {aba === "checkout"
            ? "registrar seu pedido de orçamento"
            : aba === "concierge"
              ? "cadastrar suas datas especiais"
              : "consultar seus pedidos e lembretes"}
          .
        </p>
        {modo === "supabase" ? (
          <form onSubmit={enviar}>
            {email}
            <label>
              Senha
              <input
                name="senha"
                required
                minLength={criar ? 8 : 1}
                type="password"
                autoComplete={criar ? "new-password" : "current-password"}
                placeholder={criar ? "Pelo menos 8 caracteres" : "Sua senha"}
              />
            </label>
            {status}
            {botao(criar ? "Criar conta" : "Entrar")}
            <button
              type="button"
              className="link"
              onClick={() => {
                setCriar(!criar);
                setAviso("");
                setErro("");
              }}
            >
              {criar ? "Já tenho uma conta" : "Criar minha conta"}
            </button>
          </form>
        ) : (
          <a href="/signin-with-chatgpt?return_to=/" target="_top" className="botao">
            Entrar com ChatGPT
          </a>
        )}
      </>
    );
  if (!conta)
    return (
      <>
        {inicio}
        {status}
        <button className="link" onClick={() => recarregar((t) => t + 1)}>
          Tentar novamente
        </button>
      </>
    );
  if (aba === "checkout")
    return (
      <>
        {inicio}
        <form onSubmit={enviar}>
          <h3>Seus dados</h3>
          <label>
            Nome completo
            <input
              name="nome"
              required
              minLength={2}
              maxLength={120}
              defaultValue={conta.nome || ""}
              autoComplete="name"
            />
          </label>
          <div className="dupla">
            {email}
            <label>
              WhatsApp com DDD
              <input
                type="tel"
                name="telefone"
                autoComplete="tel"
                required
                maxLength={22}
                placeholder="(19) 99999-9999"
              />
            </label>
          </div>
          <h3>Onde será a entrega?</h3>
          <div className="dupla">
            <label>
              Cidade
              <input
                name="cidade"
                autoComplete="address-level2"
                required
                minLength={2}
                maxLength={100}
              />
            </label>
            <label>
              CEP
              <input
                name="cep"
                autoComplete="postal-code"
                inputMode="numeric"
                required
                maxLength={9}
                placeholder="00000-000"
              />
            </label>
          </div>
          <label className="check">
            <input
              type="checkbox"
              checked={presente}
              onChange={(e) => setPresente(e.target.checked)}
            />
            É um presente
          </label>
          {presente && (
            <label>
              Quem vai receber?
              <input name="destinatario" required minLength={2} maxLength={120} />
            </label>
          )}
          <label>
            Observações (opcional)
            <textarea
              name="observacoes"
              maxLength={1000}
              placeholder="Preferência de data ou flores, por exemplo."
            />
          </label>
          <p className="nota">
            Seus dados serão usados pela Shopping de Flores para preparar o orçamento e combinar a
            entrega. A solicitação fica pendente até a confirmação, sem cobrança automática.
          </p>
          {status}
          {botao("Enviar solicitação")}
          <button type="button" disabled={ocupado} className="link" onClick={() => abrir("sacola")}>
            Voltar à sacola
          </button>
        </form>
      </>
    );
  if (aba === "concierge")
    return (
      <>
        {inicio}
        <form onSubmit={enviar}>
          <label>
            Nome da pessoa
            <input name="nome" required maxLength={120} placeholder="Quem você quer presentear?" />
          </label>
          <div className="dupla">
            <label>
              Ocasião
              <input name="ocasiao" required maxLength={120} placeholder="Aniversário" />
            </label>
            <label>
              Data especial
              <input name="data" type="date" min="1900-01-01" max="9999-12-31" required />
            </label>
          </div>
          {botao("Salvar data")}
          {status}
        </form>
        {conta.lembretes.length > 0 && <h3>Minhas datas</h3>}
        {conta.lembretes.map((l) => (
          <div className="lembrete" key={l.id}>
            <div>
              <b>
                {l.nome} · {l.ocasiao}
              </b>
              <span>{dia(l.data)}</span>
              <button className="link" onClick={() => calendario(l)}>
                <CalendarPlus size={18} />
                Adicionar ao calendário
              </button>
            </div>
            {remover !== l.id ? (
              <button
                className="icone"
                aria-label={"Excluir data de " + l.nome}
                onClick={() => setRemover(l.id)}
              >
                <Trash2 />
              </button>
            ) : (
              <div>
                <button
                  className="link"
                  disabled={ocupado}
                  onClick={() =>
                    executar(async () => {
                      await rpc("excluir_lembrete", { p_id: l.id });
                      setConta({
                        ...conta,
                        lembretes: conta.lembretes.filter((r) => r.id !== l.id),
                      });
                      setRemover("");
                      setAviso("Data removida.");
                    })
                  }
                >
                  Excluir
                </button>
                <button className="link" onClick={() => setRemover("")}>
                  Cancelar
                </button>
              </div>
            )}
          </div>
        ))}
      </>
    );
  return (
    <div className="minha">
      <p>{conta.nome || conta.email}</p>
      <h3>Minhas solicitações</h3>
      {!conta.solicitacoes.length && <p>Você ainda não fez uma solicitação.</p>}
      {conta.solicitacoes.map((p) => (
        <div className="resumo" key={p.id}>
          <b>
            {p.id.slice(0, 8).toUpperCase()} · {p.status}
          </b>
          {p.plano && (
            <p>
              {nomeDe(p.plano)}
              {p.status_assinatura ? " · assinatura " + p.status_assinatura : ""}
            </p>
          )}
          {p.itens.map((i) => (
            <p key={i.slug}>
              {i.quantidade} × {nomeDe(i.slug)}
            </p>
          ))}
          <span>
            {new Date(p.criado_em).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })} ·{" "}
            {p.cidade}
          </span>
        </div>
      ))}
      {status}
      <button className="botao cheio" onClick={() => abrir("planos")}>
        Ver planos
      </button>
      <button className="link" onClick={() => abrir("concierge")}>
        Concierge Afetivo ({conta.lembretes.length})
      </button>
      {modo === "supabase" ? (
        <button
          className="link"
          onClick={() =>
            executar(async () => {
              await sair();
              abrir("");
            })
          }
        >
          Sair da conta
        </button>
      ) : (
        <a className="link" href="/signout-with-chatgpt?return_to=/" target="_top">
          Sair da conta
        </a>
      )}
    </div>
  );
}
