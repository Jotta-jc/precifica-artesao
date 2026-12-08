import { ROTULOS_COMPLEXIDADE, ROTULOS_EXCLUSIVIDADE } from "./precificacao";
import { ROTULOS_TIPO, TEXTOS_PRECO } from "./produtos";

/* Guia "Como usar" (Etapa C1): os textos da página /como-usar, na ordem da
   jornada. Os rótulos citados são os das telas; onde já existe constante
   (tipo, complexidade, exclusividade, preços), o texto usa a constante.
   Mudou um rótulo de tela citado aqui → atualize este arquivo. */

/** Pedaço de texto: comum ou em negrito (rótulo de tela, nome de botão). */
export type Trecho = string | { forte: string };

export interface SecaoComoUsar {
  /** Âncora da seção (#id) e chave. */
  id: string;
  numero: number;
  titulo: string;
  paraQueServe: string;
  /** Cada passo é uma linha numerada, feita de trechos. */
  passos: Trecho[][];
  /** Parágrafo depois dos passos (atenção, dica). */
  observacao?: Trecho[];
  /** Mostra "(se quiser)" no título. */
  opcional?: boolean;
  /** Botão "Ir para …" (as seções da página do produto não têm). */
  link?: { href: string; rotulo: string };
}

const f = (texto: string): Trecho => ({ forte: texto });

export const SECOES_COMO_USAR: SecaoComoUsar[] = [
  {
    id: "dados-do-atelie",
    numero: 1,
    titulo: "Dados do ateliê",
    paraQueServe:
      "É a base do preço de todas as suas peças: o valor da sua hora, as suas despesas e o seu lucro.",
    passos: [
      ["Abra ", f("Dados do ateliê"), ". No celular, toque em ", f("Mais"), " e depois em ", f("Dados do ateliê"), "."],
      ["Em ", f("Nome do ateliê"), ", escreva o nome do seu ateliê."],
      ["Em ", f("Seu nível"), ", escolha o seu nível. Se não souber, toque em ", f("Responder o termômetro"), " (passo 2 deste guia)."],
      ["Em ", f("Despesas fixas do mês"), ", escreva quanto você paga todo mês, vendendo ou não: luz, internet, celular, MEI."],
      ["Em ", f("Dias de trabalho no mês"), " e ", f("Horas de trabalho por dia"), ", escreva quanto tempo você trabalha no ateliê."],
      ["Em ", f("Taxas de venda"), ", confira a taxa da maquininha ou do site que você mais usa."],
      ["Em ", f("Lucro mínimo"), " e ", f("Lucro ideal"), ", escreva quanto quer ganhar além dos custos. Se não souber, toque em ", f("Usar valores sugeridos"), "."],
      ["Toque em ", f("Salvar"), "."],
    ],
    observacao: [
      "Atenção: alguns campos já vêm preenchidos. Confira um por um antes de salvar. Se quiser, em ",
      f("Logo do ateliê"),
      ", toque em ",
      f("Escolher logo"),
      ". Ele aparece na sua vitrine.",
    ],
    link: { href: "/empresa", rotulo: "Dados do ateliê" },
  },
  {
    id: "termometro",
    numero: 2,
    titulo: "Termômetro da marca",
    opcional: true,
    paraQueServe: "Ajuda a descobrir o seu nível e o valor da sua hora. Leva uns 2 minutos.",
    passos: [
      ["Em Dados do ateliê, toque em ", f("Responder o termômetro"), "."],
      ["Responda ", f("Você está começando a vender agora?"), ". Se for ", f("Sim"), ", as perguntas somem e o resultado é o nível 1."],
      ["Se for ", f("Não"), ", responda as 5 perguntas."],
      ["Veja o ", f("Resultado"), ": o valor da sua hora e o nível sugerido."],
      ["Para usar o nível sugerido, toque em ", f("Salvar e mudar meu nível"), ". Para só guardar as respostas, toque em ", f("Só salvar as respostas"), "."],
    ],
    observacao: [
      "Se o nível sugerido for o mesmo que você já usa, aparece só o botão ",
      f("Salvar respostas"),
      ". Nada é guardado até você tocar num desses botões.",
    ],
    link: { href: "/empresa/termometro", rotulo: "o termômetro" },
  },
  {
    id: "materiais",
    numero: 3,
    titulo: "Materiais",
    paraQueServe: "É a lista do que você compra para produzir: fios, tecidos, botões, embalagens.",
    passos: [
      ["Abra ", f("Materiais"), " e toque em ", f("Novo material"), "."],
      ["Em ", f("Nome"), ", escreva o material (por exemplo, Fio náutico branco)."],
      ["Escolha a ", f("Categoria"), ". Se não tiver a que você quer, toque em ", f("Criar categoria nova"), "."],
      ["Em ", f("Unidade de uso"), ", escolha como você mede o material na peça: gramas, quilos, metros, centímetros, mililitros, litros, unidades ou pares."],
      ["Em ", f("Preço da compra"), ", escreva quanto você paga por um rolo, novelo ou pacote."],
      ["Em ", f("Quanto vem em cada compra"), ", escreva quanto vem nele (por exemplo, 150 metros). O sistema calcula o custo de cada metro."],
      ["Se quiser, preencha ", f("Estoque mínimo"), " e ", f("Estoque inicial"), "."],
      ["Toque em ", f("Salvar material"), ". Repita para cada material."],
    ],
    link: { href: "/materiais", rotulo: "Materiais" },
  },
  {
    id: "estoque",
    numero: 4,
    titulo: "Estoque",
    opcional: true,
    paraQueServe: "Guarda o que entra e o que sai dos seus materiais.",
    passos: [
      ["Abra ", f("Estoque"), ". No celular, toque em ", f("Mais"), " e depois em ", f("Estoque"), "."],
      ["Comprou: toque em ", f("Registrar compra"), ", escolha o ", f("Material"), ", preencha ", f("Quantas embalagens você comprou?"), " e ", f("Quanto você pagou no total?"), " e toque em ", f("Registrar"), "."],
      ["Usou ou perdeu: toque em ", f("Registrar uso"), ", escolha o ", f("Material"), ", preencha ", f("Quanto você usou ou perdeu?"), " e toque em ", f("Registrar"), "."],
      ["Contou e deu diferente: toque em ", f("Corrigir contagem"), ", escolha o ", f("Material"), ", preencha ", f("Quanto você contou agora?"), " e toque em ", f("Registrar"), "."],
    ],
    observacao: ["Ao registrar uma compra, o custo do material passa a ser o último preço pago."],
    link: { href: "/estoque", rotulo: "Estoque" },
  },
  {
    id: "produto",
    numero: 5,
    titulo: "Cadastrar um produto",
    paraQueServe: "É o que você vende: peças e aulas.",
    passos: [
      ["Abra ", f("Produtos"), " e toque em ", f("Novo produto"), "."],
      ["Escreva o ", f("Nome"), " e escolha a ", f("Categoria"), "."],
      ["Em ", f("Tipo"), ", escolha ", f(ROTULOS_TIPO.fisico), " ou ", f(ROTULOS_TIPO.aula), "."],
      ["Em ", f("Horas para fazer a peça"), ", escreva o tempo que você leva. Sem o tempo, o preço sai baixo demais."],
      ["Em ", f("Complexidade"), ", escolha ", f(ROTULOS_COMPLEXIDADE.simples), ", ", f(ROTULOS_COMPLEXIDADE.media), " ou ", f(ROTULOS_COMPLEXIDADE.dificil), "."],
      [
        "Em ", f("Exclusividade"), ", escolha ",
        f(ROTULOS_EXCLUSIVIDADE.regular), ", ",
        f(ROTULOS_EXCLUSIVIDADE.encomenda), ", ",
        f(ROTULOS_EXCLUSIVIDADE.limitada), " ou ",
        f(ROTULOS_EXCLUSIVIDADE.unica), ".",
      ],
      ["Se tiver, preencha ", f("Embalagem"), " e ", f("Outros gastos da peça"), "."],
      ["Toque em ", f("Salvar produto"), ". A página do produto abre."],
    ],
    observacao: [
      "Se for ",
      f(ROTULOS_TIPO.aula),
      ", os nomes mudam: ",
      f("Horas de aula e preparo"),
      " e ",
      f("Apostila ou material entregue"),
      ". Aula não tem ",
      f("Exclusividade"),
      " nem ",
      f("Embalagem"),
      ".",
    ],
    link: { href: "/produtos", rotulo: "Produtos" },
  },
  {
    id: "ficha-tecnica",
    numero: 6,
    titulo: "Ficha técnica",
    paraQueServe: "Diz quanto de cada material a peça usa. Sem ela, o preço não conta o material.",
    passos: [
      ["Na página do produto, desça até ", f("Ficha técnica"), "."],
      ["Em ", f("Material"), ", escolha um material."],
      ["Em ", f("Quanto a peça usa"), ", escreva a quantidade na unidade do material (por exemplo, em metros)."],
      ["Toque em ", f("Adicionar à ficha"), ". Repita para cada material da peça."],
    ],
    observacao: ["Aula não tem ficha técnica."],
  },
  {
    id: "preco",
    numero: 7,
    titulo: "Escolher o preço",
    paraQueServe: "Mostra quanto cobrar para pagar o seu tempo, os custos e ainda ter lucro.",
    passos: [
      ["Se mudou algo em ", f("Dados do produto"), ", toque em ", f("Salvar alterações"), " antes. O preço usa só o que está salvo."],
      ["Na página do produto, desça até ", f("Preço de venda"), "."],
      [
        "Em ", f("Escolha o preço de venda"), ", toque em uma opção. ",
        f(TEXTOS_PRECO.minimo.rotulo), `: ${TEXTOS_PRECO.minimo.frase} `,
        f(TEXTOS_PRECO.justo.rotulo), `: ${TEXTOS_PRECO.justo.frase} `,
        f(TEXTOS_PRECO.sugerido.rotulo), ` (o recomendado): ${TEXTOS_PRECO.sugerido.frase} `,
        f(TEXTOS_PRECO.outro.rotulo), `: ${TEXTOS_PRECO.outro.frase}`,
      ],
      ["Quer mais ou menos lucro? Arraste a barra ", f("Escolha o seu lucro"), " ou toque em ", f("− 1%"), " e ", f("+ 1%"), ". O preço passa para ", f(TEXTOS_PRECO.outro.rotulo), "."],
      ["Toque em ", f("Salvar preço"), ". Só esse botão guarda o preço."],
      ["Logo abaixo, em ", f("Para onde vai o dinheiro desta venda"), ", veja quanto vai para o material, o seu salário, as despesas, as taxas e o lucro."],
    ],
  },
  {
    id: "foto-e-vitrine-do-produto",
    numero: 8,
    titulo: "Foto e vitrine do produto",
    paraQueServe: "Mostra a peça para as clientes na sua vitrine.",
    passos: [
      ["Na página do produto, em ", f("Foto do produto"), ", toque em ", f("Escolher foto"), "."],
      ["Em ", f("Na vitrine"), ", escolha ", f("Sim, mostrar"), "."],
      ["Escreva a ", f("Descrição"), " e escolha o ", f("Preço na vitrine"), " e o ", f("Prazo"), "."],
      ["Toque em ", f("Salvar na vitrine"), "."],
    ],
    observacao: ["O produto só aparece para as clientes depois que você publicar a sua vitrine (passo 9)."],
  },
  {
    id: "vitrine",
    numero: 9,
    titulo: "Sua vitrine",
    paraQueServe:
      "É a página onde as clientes veem seus produtos e falam com você pelo WhatsApp.",
    passos: [
      ["Abra ", f("Vitrine"), ". No celular, toque em ", f("Mais"), " e depois em ", f("Vitrine"), "."],
      ["Escolha o ", f("Endereço da vitrine"), "."],
      ["Escreva o seu ", f("WhatsApp"), ". Sem ele, a vitrine não pode ser publicada."],
      ["Se quiser, preencha ", f("Instagram"), " e ", f("Sobre o ateliê"), "."],
      ["Toque em ", f("Publicar minha vitrine"), "."],
      ["Toque em ", f("Ver minha vitrine"), " para ver como ela ficou."],
    ],
    observacao: ["Para mandar às clientes, copie o endereço que aparece em ", f("Seu link"), "."],
    link: { href: "/empresa/vitrine", rotulo: "Vitrine" },
  },
  {
    id: "calculo-rapido",
    numero: 10,
    titulo: "Cálculo rápido",
    opcional: true,
    paraQueServe: "Faz a conta de uma peça sem cadastrar nada. Nada é salvo.",
    passos: [
      ["Abra ", f("Cálculo rápido"), ". No celular, toque em ", f("Mais"), " e depois em ", f("Cálculo rápido"), "."],
      ["Preencha ", f("Tipo"), ", ", f("Horas para fazer a peça"), ", ", f("Complexidade"), " e ", f("Exclusividade"), "."],
      ["Em ", f("Materiais"), ", escolha os materiais do cadastro, ou escreva tudo junto em ", f("Materiais sem cadastro (valor total)"), "."],
      ["Veja o ", f("Resultado"), ". Para fazer outra conta, toque em ", f("Começar de novo"), "."],
    ],
    link: { href: "/calculadora-rapida", rotulo: "Cálculo rápido" },
  },
];

/** Aviso no fim do guia: telas antigas que ainda não devem ser usadas. */
export const AVISO_PEDIDOS =
  "Pedidos e Clientes estão sendo refeitos. Por enquanto, não use essas telas.";
