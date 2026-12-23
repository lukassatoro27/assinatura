import type { CSSProperties } from "react";
export function Flor() {
  return (
    <svg aria-hidden="true" className="flor" viewBox="0 0 32 32" fill="currentColor">
      {[0, 90, 180, 270].map((a) => (
        <path
          key={a}
          transform={"rotate(" + a + " 16 16)"}
          d="M16 13.8 C7.8 9.2 11.4 4.9 16 1 Q25.9 8.2 16 13.8Z"
        />
      ))}
      <circle cx="16" cy="16" r="2" />
    </svg>
  );
}
export function Marca() {
  return (
    <span className="marca">
      <span>O Clube das Flores</span>
      <small>
        <Flor />
        Flores para viver
        <Flor />
      </small>
    </span>
  );
}
const recortes: Record<string, number[]> = {
  lirio: [194, 910, 139, 112],
  tulipa: [442, 910, 138, 112],
  orquidea: [690, 910, 137, 112],
  convite: [59, 1152, 221, 126],
  agua: [46, 1361, 168, 102],
  estacao: [365, 1361, 141, 102],
  arranjo: [682, 1361, 158, 102],
  galho: [899, 645, 108, 146],
  arabesco: [0, 885, 108, 203],
  ramo: [855, 1141, 125, 76],
  difusor: [704, 28, 335, 785],
  spray: [1063, 55, 304, 754],
  vela: [1385, 319, 334, 495],
};
export function Foto({ id }: { id: string }) {
  const [x, y, w, h] = recortes[id] || recortes.lirio;
  const loja = ["difusor", "spray", "vela"].includes(id);
  const W = loja ? 1859 : 1024,
    H = loja ? 846 : 1536;
  const style: CSSProperties = {
    aspectRatio: w + " / " + h,
    backgroundSize: (W / w) * 100 + "% " + (H / h) * 100 + "%",
    backgroundPosition: (100 * x) / (W - w) + "% " + (100 * y) / (H - h) + "%",
    backgroundImage: loja ? "url(./assets/loja.webp)" : "url(./assets/colecao.webp)",
  };
  return <span aria-hidden="true" style={style} className={"foto " + id} />;
}
export function Beneficios() {
  return (
    <section className="beneficios">
      <h2>Por que ter flores em casa?</h2>
      <div>
        <svg viewBox="0 0 52 52" aria-hidden="true">
          <path d="M26 41C15 30 18 16 26 7c8 9 11 23 0 34Zm-4-28C15 13 10 9 10 12c0 17 7 25 16 29m4-28c7 0 12-4 12-1 0 17-7 25-16 29M11 24H2c4 12 10 20 24 17 14 3 20-5 24-17h-9" />
        </svg>
        <p>
          <b>Mais bem-estar</b>Trazem leveza e<br /> boa energia.
        </p>
      </div>
      <div>
        <svg viewBox="0 0 52 52" aria-hidden="true">
          <path d="M2 24 26 5l24 19h-6v22H8V24H2Z" />
          <path d="M26 39c-4-4-10-8-10-13 0-6 7-8 10-2 3-6 10-4 10 2 0 5-6 9-10 13Z" />
        </svg>
        <p>
          <b>Casa mais viva</b>Deixam os ambientes
          <br /> mais bonitos e acolhedores.
        </p>
      </div>
      <div>
        <svg viewBox="0 0 52 52" aria-hidden="true">
          <path d="M24 46c0-14-3-19-12-28m12 17c1-7 7-11 14-15M23 30C9 31 5 19 5 5c14 3 21 9 18 25Zm4-2c1-12 6-15 21-17-1 8-6 21-21 17Z" />
        </svg>
        <p>
          <b>Conexão com a natureza</b>Um respiro verde
          <br /> na rotina.
        </p>
      </div>
    </section>
  );
}
