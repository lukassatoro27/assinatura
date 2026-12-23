"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronDown,
  Heart,
  Search,
  ShoppingBag,
  UserRound,
  Menu,
  X,
  Minus,
  Plus,
  Trash2,
  Check,
  BookOpen,
  CalendarHeart,
} from "lucide-react";
import { Foto, Flor, Marca, Beneficios } from "./arte";
import {
  artigos,
  base,
  mesclar,
  frequencia,
  limpar,
  brl,
  type Item,
  type Linha,
  type Catalogo,
} from "./catalogo";
import { modo, rpc } from "./api";
import { Area } from "./conta";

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
function Janela({
  titulo,
  children,
  fechar,
  ampla = false,
}: {
  titulo: string;
  children: ReactNode;
  fechar: () => void;
  ampla?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      el.close();
      document.body.style.overflow = anterior;
    };
  }, []);
  return (
    <dialog
      className={ampla ? "ampla" : ""}
      aria-labelledby="titulo-janela"
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        fechar();
      }}
      onClick={(e) => {
        if (e.target === ref.current) fechar();
      }}
    >
      <div className="janela">
        <div className="cab-modal">
          <h2 id="titulo-janela">{titulo}</h2>
          <button aria-label="Fechar" onClick={fechar} className="icone">
            <X />
          </button>
        </div>
        <div className="conteudo">{children}</div>
      </div>
    </dialog>
  );
}
function guardar(chave: string, dados: unknown) {
  try {
    localStorage.setItem("flores:" + chave, JSON.stringify(dados));
  } catch {}
}
function ler(chave: string) {
  try {
    return JSON.parse(localStorage.getItem("flores:" + chave) || "null");
  } catch {
    return null;
  }
}
export default function Home() {
  const [catalogo, setCatalogo] = useState<Catalogo>(base);
  const [aba, setAba] = useState(""),
    [dropdown, setDropdown] = useState(false);
  const [favoritos, setFavoritos] = useState<string[]>([]);
  const [plano, setPlano] = useState(""),
    [itens, setItens] = useState<Linha[]>([]);
  const [busca, setBusca] = useState("");
  const [pronto, setPronto] = useState(false),
    [protocolo, setProtocolo] = useState("");
  const menu = useRef<HTMLDivElement>(null);
  const chave = useRef("");
  const { planos, produtos } = catalogo;
  const tudo = [...planos, ...produtos];
  const atual = planos.find((p) => p.slug === plano);
  const linhas = itens.filter((l) => produtos.some((p) => p.slug === l.slug));
  const quantidade = linhas.reduce((n, item) => n + item.quantidade, atual ? 1 : 0);
  const artigo = artigos.find((a) => a.slug === aba);
  const detalhe = tudo.find((p) => p.slug === aba);
  const total = linhas.reduce(
    (v, l) => v + (produtos.find((p) => p.slug === l.slug)?.preco_centavos || 0) * l.quantidade,
    atual?.preco_centavos || 0,
  );
  const conhecido =
    (!atual || atual.preco_centavos != null) &&
    linhas.every((l) => produtos.find((p) => p.slug === l.slug)?.preco_centavos != null);
  useEffect(() => {
    const salvo = ler("sacola"),
      f = ler("favoritos");
    if (Array.isArray(f)) setFavoritos(f.filter((x) => typeof x === "string"));
    if (typeof salvo?.plano === "string") setPlano(salvo.plano);
    if (Array.isArray(salvo?.itens))
      setItens(
        salvo.itens.filter(
          (i: Linha) =>
            typeof i?.slug === "string" &&
            Number.isInteger(i.quantidade) &&
            i.quantidade >= 1 &&
            i.quantidade <= 99,
        ),
      );
    if (typeof salvo?.chave === "string") chave.current = salvo.chave;
    setPronto(true);
    if (modo === "supabase")
      rpc<Catalogo>("catalogo")
        .then((r) => setCatalogo(mesclar(r)))
        .catch(() => {});
    const sairMenu = (e: Event) => {
      if (!menu.current?.contains(e.target as Node)) setDropdown(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDropdown(false);
    };
    document.addEventListener("click", sairMenu);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("click", sairMenu);
      document.removeEventListener("keydown", tecla);
    };
  }, []);
  useEffect(() => {
    if (pronto) guardar("favoritos", favoritos);
  }, [pronto, favoritos]);
  useEffect(() => {
    if (pronto) guardar("sacola", { plano, itens, chave: chave.current });
  }, [pronto, plano, itens]);
  function abrir(id: string) {
    setDropdown(false);
    if (id === "busca") setBusca("");
    if (id === "checkout" && !chave.current) {
      chave.current = crypto.randomUUID();
      guardar("sacola", { plano, itens, chave: chave.current });
    }
    setAba(id);
  }
  function favoritar(slug: string) {
    setFavoritos((f) => (f.includes(slug) ? f.filter((x) => x !== slug) : [...f, slug]));
  }
  function mudar(slug: string, qtd: number) {
    chave.current = "";
    setItens((anteriores) => {
      const novo = anteriores.filter((l) => l.slug !== slug);
      if (qtd > 0) novo.push({ slug, quantidade: Math.min(qtd, 99) });
      return novo.sort((a, b) => a.slug.localeCompare(b.slug));
    });
  }
  function escolher(p: Item) {
    if (p.arranjos_mes) {
      chave.current = "";
      setPlano(p.slug);
    } else mudar(p.slug, 1 + (linhas.find((l) => l.slug === p.slug)?.quantidade || 0));
    abrir("sacola");
  }
  function concluir(id: string) {
    setProtocolo(id);
    chave.current = "";
    setPlano("");
    setItens([]);
    abrir("sucesso");
  }
  function coracao(i: Item) {
    const salvo = favoritos.includes(i.slug);
    return (
      <button
        className="icone coracao"
        aria-pressed={salvo}
        onClick={() => favoritar(i.slug)}
        aria-label={(salvo ? "Remover dos favoritos, " : "Favoritar ") + i.nome}
      >
        <Heart fill={salvo ? "currentColor" : "none"} />
      </button>
    );
  }
  function card(i: Item) {
    return (
      <article className="card" key={i.slug}>
        {coracao(i)}
        <button className="miniatura" onClick={() => abrir(i.slug)}>
          <span className="quadro">
            <Foto id={i.slug} />
          </span>
          <strong>{i.nome}</strong>
        </button>
        {i.arranjos_mes && <b>{frequencia(i)}</b>}
        <p>{i.descricao}</p>
        <span className="preco">
          {brl(i.preco_centavos)}
          {i.arranjos_mes && i.preco_centavos != null ? " / mês" : ""}
        </span>
        <button className="botao" onClick={() => escolher(i)}>
          {i.arranjos_mes
            ? atual && atual.slug !== i.slug
              ? "Trocar plano"
              : "Escolher plano"
            : "Adicionar à sacola"}
        </button>
      </article>
    );
  }
  const navegar = (mobile = false) => (
    <>
      {mobile ? (
        <button onClick={() => abrir("planos")}>Assinaturas</button>
      ) : (
        <div ref={menu} className="menu-planos">
          <button
            aria-expanded={dropdown}
            aria-controls="opcoes-planos"
            onClick={() => setDropdown((v) => !v)}
          >
            Assinaturas <ChevronDown size={16} />
          </button>
          {dropdown && (
            <div id="opcoes-planos">
              {planos.map((p) => (
                <button key={p.slug} onClick={() => abrir(p.slug)}>
                  <Foto id={p.slug} />
                  {p.nome}
                </button>
              ))}
              <button onClick={() => abrir("planos")}>Comparar planos</button>
            </div>
          )}
        </div>
      )}
      <button onClick={() => abrir("loja")}>Loja do Clube</button>
      <button onClick={() => abrir("concierge")}>Concierge Afetivo</button>
      <button onClick={() => abrir("cuidados")}>Cuide das suas Flores</button>
      <a href="#diario" onClick={() => abrir("")}>
        Nosso Diário Floral
      </a>
    </>
  );
  const correspondencias = [
    ...tudo.map((i) => ({
      slug: i.slug,
      nome: i.nome,
      info: i.descricao + " " + (i.arranjos_mes ? frequencia(i) + " assinatura" : ""),
    })),
    ...artigos.map((a) => ({ slug: a.slug, nome: a.titulo, info: "flores cuidados diário" })),
    {
      slug: "concierge",
      nome: "Concierge Afetivo",
      info: "lembretes datas aniversários presentes",
    },
  ].filter((r) =>
    limpar(busca)
      .split(" ")
      .every((t) => limpar(r.nome + " " + r.info).includes(t)),
  );
  const resumo = (
    <div className="resumo">
      {atual && (
        <p>
          {atual.nome} · {frequencia(atual)}
        </p>
      )}
      {linhas.map((l) => (
        <p key={l.slug}>
          {l.quantidade} × {produtos.find((i) => i.slug === l.slug)?.nome}
        </p>
      ))}
      <b>{conhecido ? "Subtotal sem frete · " + brl(total) : "Valores e entrega sob consulta"}</b>
    </div>
  );
  return (
    <>
      <header id="inicio">
        <div className="topo">
          <em>Uma experiência Shopping de Flores</em>
          <div>
            <button onClick={() => abrir("favoritos")}>
              <Heart />
              <span>Favoritos{favoritos.length ? " (" + favoritos.length + ")" : ""}</span>
            </button>
            <button onClick={() => abrir("conta")}>
              <UserRound />
              <span>Minha Conta</span>
            </button>
          </div>
        </div>
        <div className="cabecalho">
          <button
            className="abrir-menu icone"
            aria-label="Abrir menu"
            onClick={() => abrir("menu")}
          >
            <Menu />
          </button>
          <a className="brasao" href="#inicio" aria-label="Página inicial">
            <img
              src="./assets/brasao.webp"
              alt="O Clube das Flores, Flores para viver"
              width="992"
              height="1006"
            />
          </a>
          <a className="nome" href="#inicio">
            <Marca />
          </a>
          <div className="acoes">
            <button className="icone" aria-label="Buscar" onClick={() => abrir("busca")}>
              <Search />
            </button>
            <button
              className="icone bag"
              aria-label={"Sacola, " + quantidade + " itens"}
              onClick={() => abrir("sacola")}
            >
              <ShoppingBag />
              <small>{quantidade}</small>
            </button>
            <button className="botao linha" onClick={() => abrir("planos")}>
              Assine agora
            </button>
          </div>
          <nav aria-label="Principal">{navegar()}</nav>
        </div>
      </header>
      <main>
        <section className="hero">
          <img
            fetchPriority="high"
            src="./assets/clube.webp"
            alt="Caixa floral do Clube aberta ao lado de um arranjo de lírios e alstroemérias cor-de-rosa"
            width="2098"
            height="749"
          />
          <div className="chamada">
            <div className="ornamento">
              <Flor />
            </div>
            <h1>
              Flores em casa
              <br />
              transformam
              <br className="desktop" /> a rotina.
            </h1>
            <p>
              Arranjos frescos, aromas, cuidados
              <br className="desktop" /> e inspirações para uma vida
              <br className="desktop" /> mais leve e acolhedora.
            </p>
            <button className="botao" onClick={() => abrir("sobre")}>
              Conheça o clube
            </button>
          </div>
        </section>
        <Beneficios />
        <section className="loja" id="loja">
          <img
            src="./assets/loja.webp"
            alt="Difusor com varetas, spray e vela da Loja do Clube"
            width="1859"
            height="846"
          />
          <div>
            <small>Loja do Clube</small>
            <h2>
              A mesma sensação
              <br />
              de flores, todos os dias.
            </h2>
            <p>
              Aromas, velas e presentes exclusivos
              <br className="desktop" /> para prolongar a experiência do Clube na sua casa.
            </p>
            <button className="botao linha" onClick={() => abrir("loja")}>
              Visitar a loja
            </button>
            <Foto id="galho" />
          </div>
        </section>
        <section className="planos" id="assinaturas">
          <Foto id="arabesco" />
          <Foto id="arabesco" />
          <h2 className="ornamento">Escolha a sua experiência</h2>
          <div className="escolhas">
            {planos.map((i) => (
              <button key={i.slug} onClick={() => abrir(i.slug)}>
                <Foto id={i.slug} />
                <strong>{i.nome}</strong>
                <em>{frequencia(i)}</em>
                {i.preco_centavos != null && <span>{brl(i.preco_centavos)} / mês</span>}
              </button>
            ))}
          </div>
          {planos.length ? (
            <button className="botao" onClick={() => abrir("planos")}>
              Conheça os planos
            </button>
          ) : (
            <p>Os planos estão temporariamente indisponíveis.</p>
          )}
        </section>
        <section className="convite-clube" id="concierge">
          <Foto id="convite" />
          <div>
            <h2>Concierge Afetivo</h2>
            <em>A gente lembra por você.</em>
            <p>Cadastre datas especiais e planeje presentes com flores e carinho, na data certa.</p>
          </div>
          <button onClick={() => abrir("concierge")} className="botao linha">
            Conhecer o concierge
          </button>
          <Foto id="ramo" />
        </section>
        <section className="diario" id="diario">
          <h2 className="ornamento">
            <Flor />
            Nosso Diário Floral
            <Flor />
          </h2>
          <p>Dicas, cuidados e inspirações para viver cercado de flores.</p>
          <div>
            {artigos.map((a) => (
              <button key={a.slug} onClick={() => abrir(a.slug)}>
                <Foto id={a.slug} />
                <span>
                  {a.titulo}
                  <b>Ler mais</b>
                </span>
              </button>
            ))}
          </div>
        </section>
      </main>
      <footer>
        <a href="#inicio">
          <Marca />
        </a>
        <nav aria-label="Rodapé">
          <button onClick={() => abrir("sobre")}>Sobre o Clube</button>
          <button onClick={() => abrir("planos")}>Assinaturas</button>
          <button onClick={() => abrir("loja")}>Loja do Clube</button>
          <button onClick={() => abrir("concierge")}>Concierge Afetivo</button>
          <a href="#diario">Nosso Diário Floral</a>
        </nav>
        <div>
          <img src="./assets/selo.webp" alt="" width="909" height="907" />
          Uma submarca da
          <br />
          Shopping de Flores
        </div>
      </footer>
      {aba && (
        <Janela
          key={aba}
          titulo={artigo?.titulo || detalhe?.nome || titulos[aba]}
          ampla={["loja", "planos", "favoritos"].includes(aba)}
          fechar={() => abrir("")}
        >
          {aba === "menu" && (
            <nav className="menu-celular">
              {navegar(true)}
              <button onClick={() => abrir("busca")}>Buscar no Clube</button>
              <button onClick={() => abrir("favoritos")}>Favoritos</button>
              <button onClick={() => abrir("conta")}>Minha conta</button>
              <button className="botao" onClick={() => abrir("planos")}>
                Assine agora
              </button>
            </nav>
          )}
          {aba === "sobre" && (
            <div className="editorial">
              <img
                className="apresentacao"
                src="./assets/clube.webp"
                alt="Caixa do Clube com flores frescas"
              />
              <h3>Como funciona a assinatura?</h3>
              <p>
                Escolha quantos arranjos quer receber por mês e informe a cidade e o CEP. Você pode
                assinar para a sua casa ou presentear alguém.
              </p>
              <p>
                A equipe da Shopping de Flores confirma a disponibilidade das flores, os valores e
                as datas de entrega com você antes da ativação.
              </p>
              <button className="botao" onClick={() => abrir("planos")}>
                Ver planos de assinatura
              </button>
            </div>
          )}
          {["loja", "planos", "favoritos"].includes(aba) && (
            <>
              {aba === "planos" && (
                <p>
                  Escolha a frequência dos arranjos. A seleção de flores varia conforme a estação.
                </p>
              )}
              {aba === "loja" && (
                <p>Escolha um produto avulso ou acrescente um presente à sua primeira entrega.</p>
              )}
              {aba === "favoritos" && <p>Seus favoritos ficam salvos neste navegador.</p>}
              <div className="cards">
                {(aba === "loja"
                  ? produtos
                  : aba === "planos"
                    ? planos
                    : tudo.filter((i) => favoritos.includes(i.slug))
                ).map(card)}
              </div>
              {aba === "favoritos" && !tudo.some((i) => favoritos.includes(i.slug)) && (
                <div className="vazio">
                  <Heart />
                  <h3>Você ainda não tem favoritos</h3>
                  <p>Toque no coração de um plano ou produto para salvá-lo aqui.</p>
                  <button className="botao" onClick={() => abrir("planos")}>
                    Conhecer os planos
                  </button>
                  <button className="link" onClick={() => abrir("loja")}>
                    Visitar a loja
                  </button>
                </div>
              )}
              {((aba === "loja" && !produtos.length) || (aba === "planos" && !planos.length)) && (
                <p>O catálogo está temporariamente indisponível.</p>
              )}
            </>
          )}
          {detalhe && (
            <div className="detalhe">
              {card(detalhe)}
              <p>
                {detalhe.arranjos_mes
                  ? "A composição acompanha a estação. Você combina os dias de entrega com a equipe antes de ativar a assinatura."
                  : "Item avulso, com disponibilidade e entrega confirmadas pela equipe."}
              </p>
              <button
                className="link"
                onClick={() => abrir(detalhe.arranjos_mes ? "planos" : "loja")}
              >
                {detalhe.arranjos_mes ? "Comparar todos os planos" : "Ver todos os produtos"}
              </button>
            </div>
          )}
          {aba === "busca" && (
            <>
              <label className="campo-busca">
                <Search />
                <input
                  autoFocus
                  type="search"
                  placeholder="Ex. lírio, vela ou água"
                  aria-label="Pesquisar no Clube"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                />
              </label>
              <div className="resultados">
                {correspondencias.map((r) => (
                  <button key={r.slug} onClick={() => abrir(r.slug)}>
                    {r.slug === "concierge" ? <CalendarHeart /> : <Foto id={r.slug} />}
                    {r.nome}
                  </button>
                ))}
              </div>
              {!correspondencias.length && (
                <p>Nenhum resultado. Experimente pesquisar por “flores” ou “aroma”.</p>
              )}
            </>
          )}
          {aba === "sacola" &&
            (!quantidade ? (
              <div className="vazio">
                <ShoppingBag />
                <h3>Sua sacola está vazia</h3>
                <button className="botao" onClick={() => abrir("planos")}>
                  Escolher um plano
                </button>
                <button className="link" onClick={() => abrir("loja")}>
                  Visitar a loja
                </button>
              </div>
            ) : (
              <>
                <div className="itens">
                  {atual && (
                    <div>
                      <Foto id={atual.slug} />
                      <div>
                        <strong>{atual.nome}</strong>
                        <span>{frequencia(atual)}</span>
                        <button className="link" onClick={() => abrir("planos")}>
                          Trocar plano
                        </button>
                      </div>
                      <button
                        className="icone"
                        aria-label="Remover plano"
                        onClick={() => {
                          chave.current = "";
                          setPlano("");
                        }}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  )}
                  {linhas.map((l) => {
                    const p = produtos.find((i) => i.slug === l.slug)!;
                    return (
                      <div key={l.slug}>
                        <Foto id={l.slug} />
                        <div>
                          <strong>{p.nome}</strong>
                          <span>
                            {brl(p.preco_centavos)}
                            {p.preco_centavos != null ? " / un." : ""}
                          </span>
                          <div className="qtd">
                            <button
                              disabled={l.quantidade === 1}
                              aria-label={"Diminuir quantidade de " + p.nome}
                              onClick={() => mudar(l.slug, l.quantidade - 1)}
                            >
                              <Minus />
                            </button>
                            <span>{l.quantidade}</span>
                            <button
                              disabled={l.quantidade >= 99}
                              aria-label={"Aumentar quantidade de " + p.nome}
                              onClick={() => mudar(l.slug, l.quantidade + 1)}
                            >
                              <Plus />
                            </button>
                          </div>
                        </div>
                        <button
                          className="icone"
                          aria-label={"Remover " + p.nome}
                          onClick={() => mudar(l.slug, 0)}
                        >
                          <Trash2 />
                        </button>
                      </div>
                    );
                  })}
                </div>
                <div className="botoes">
                  {!atual && (
                    <button className="link" onClick={() => abrir("planos")}>
                      Incluir assinatura
                    </button>
                  )}
                  <button className="link" onClick={() => abrir("loja")}>
                    Ver mais produtos
                  </button>
                </div>
                <p className="aviso">
                  {conhecido ? "Subtotal sem frete · " + brl(total) + ". " : ""}A equipe confirma
                  valores, disponibilidade e entrega antes da contratação. Nenhum pagamento será
                  feito agora.
                </p>
                <button className="botao cheio" onClick={() => abrir("checkout")}>
                  Solicitar orçamento
                </button>
              </>
            ))}
          {["checkout", "conta", "concierge"].includes(aba) && (
            <Area
              aba={aba}
              abrir={abrir}
              plano={atual?.slug || null}
              itens={linhas}
              resumo={resumo}
              concluir={concluir}
              chave={chave.current}
            />
          )}
          {aba === "sucesso" && (
            <div className="vazio">
              <Check />
              <h3>Pedido de orçamento registrado</h3>
              <p>
                Protocolo {protocolo.slice(0, 8).toUpperCase()}. Aguarde a confirmação da equipe
                sobre valores e entrega. A solicitação está pendente e não gera cobrança.
              </p>
              <button className="botao" onClick={() => abrir("conta")}>
                Acompanhar em Minha Conta
              </button>
            </div>
          )}
          {aba === "cuidados" && (
            <div className="editorial">
              <p>
                Corte as pontas das hastes na diagonal, use um vaso limpo e escolha um local fresco,
                longe do sol direto.
              </p>
              <div className="resultados">
                {artigos.map((a) => (
                  <button key={a.slug} onClick={() => abrir(a.slug)}>
                    <Foto id={a.slug} />
                    {a.titulo}
                  </button>
                ))}
              </div>
            </div>
          )}
          {artigo && (
            <div className="editorial">
              <Foto id={artigo.slug} />
              {artigo.passos.map(([nome, passo]) => (
                <div key={nome}>
                  <h3>{nome}</h3>
                  <p>{passo}</p>
                </div>
              ))}
              <button className="link" onClick={() => abrir("cuidados")}>
                <BookOpen size={18} /> Mais dicas de cuidados
              </button>
            </div>
          )}
        </Janela>
      )}
    </>
  );
}
