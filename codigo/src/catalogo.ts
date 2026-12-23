export type Item = {
  slug: string;
  nome: string;
  preco_centavos: number | null;
  arranjos_mes?: number;
  descricao: string;
};
export type Linha = { slug: string; quantidade: number };
export type Catalogo = { planos: Item[]; produtos: Item[] };
export type Lembrete = { id: string; nome: string; ocasiao: string; data: string };
export type Conta = {
  email: string;
  nome: string;
  solicitacoes: {
    id: string;
    criado_em: string;
    plano: string | null;
    status_assinatura?: string;
    itens: Linha[];
    cidade: string;
    status: string;
  }[];
  lembretes: Lembrete[];
};
export const base: Catalogo = {
  planos: [
    {
      slug: "lirio",
      nome: "Plano Lírio",
      arranjos_mes: 1,
      preco_centavos: null,
      descricao: "Um arranjo novo a cada mês para dar um toque de cor à casa.",
    },
    {
      slug: "tulipa",
      nome: "Plano Tulipa",
      arranjos_mes: 2,
      preco_centavos: null,
      descricao: "Duas ocasiões por mês para renovar as flores do seu cantinho favorito.",
    },
    {
      slug: "orquidea",
      nome: "Plano Orquídea",
      arranjos_mes: 4,
      preco_centavos: null,
      descricao: "Quatro arranjos por mês para quem gosta de variar as flores a cada semana.",
    },
  ],
  produtos: [
    {
      slug: "difusor",
      nome: "Difusor de aromas",
      preco_centavos: null,
      descricao: "Um perfume delicado para deixar na entrada de casa.",
    },
    {
      slug: "spray",
      nome: "Spray de ambiente",
      preco_centavos: null,
      descricao: "Um toque de frescor para a sala antes de receber visitas.",
    },
    {
      slug: "vela",
      nome: "Vela aromática",
      preco_centavos: null,
      descricao: "Luz suave e aroma floral para os seus momentos de pausa.",
    },
  ],
};
export const artigos = [
  {
    slug: "agua",
    titulo: "Quantidade de água ideal para cada flor",
    passos: [
      [
        "Comece pelo vaso",
        "Lave o vaso com água e detergente e enxágue bem. Retire as folhas que ficariam abaixo da linha da água.",
      ],
      [
        "Ajuste o nível",
        "Para rosas e lírios de corte, comece com água fresca até cerca de um terço do vaso. Para gérberas, use uma camada mais rasa, de 3 a 5 cm, e confira o nível diariamente.",
      ],
      [
        "Renove a água",
        "Troque a água todos os dias ou assim que ficar turva. Com uma tesoura limpa e afiada, apare as pontas das hastes na diagonal antes de recolocá-las no vaso.",
      ],
    ],
  },
  {
    slug: "estacao",
    titulo: "Flores da estação",
    passos: [
      [
        "Observe a feira",
        "As flores mais bonitas da semana costumam dar boas pistas da estação. Pergunte à florista o que chegou dos produtores e observe a firmeza das pétalas.",
      ],
      [
        "Combine cores",
        "No verão, experimente girassóis com folhagens leves. Em dias mais frescos, combine tons de rosa e branco em um arranjo de lírios e alstroemérias. A disponibilidade varia com o cultivo e a região.",
      ],
      [
        "Deixe o arranjo mudar",
        "Misture botões e flores abertas. Assim, enquanto algumas flores se despedem, outras começam a abrir.",
      ],
    ],
  },
  {
    slug: "arranjo",
    titulo: "Passo a passo: monte seu arranjo",
    passos: [
      [
        "Prepare as hastes",
        "Escolha um vaso limpo e separe as hastes por altura. Remova folhas danificadas e corte as pontas aos poucos para acertar a proporção.",
      ],
      [
        "Crie uma base",
        "Cruze algumas folhagens na boca do vaso. Distribua as flores maiores em alturas diferentes e preencha os espaços com as menores.",
      ],
      [
        "Olhe de todos os lados",
        "Gire o vaso e ajuste as flores para que cada uma tenha espaço. Escolha um lugar fresco, com luz indireta e longe de frutas maduras.",
      ],
    ],
  },
];
export const brl = (centavos: number | null) =>
  centavos == null
    ? "Sob consulta"
    : (centavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const frequencia = (i: Item) =>
  i.arranjos_mes === 1 ? "1 arranjo por mês" : i.arranjos_mes + " arranjos por mês";
export const limpar = (txt: string) =>
  txt
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
export function mesclar(dados: Catalogo): Catalogo {
  const cruzar = (origem: Item[], ativos: Item[]) =>
    origem.flatMap((i) => {
      const encontrado = ativos.find((a) => a.slug === i.slug);
      return encontrado ? [{ ...i, ...encontrado }] : [];
    });
  return {
    planos: cruzar(base.planos, dados.planos),
    produtos: cruzar(base.produtos, dados.produtos),
  };
}
