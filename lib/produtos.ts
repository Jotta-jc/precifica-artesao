/* Regras de produto (Jornada 2). Funções puras: sem banco e sem React.
   Todo preço vem do motor (lib/precificacao.ts); aqui só se montam as
   entradas do motor a partir do produto, da ficha técnica e do ateliê. */

import type { UnidadeUso } from "@/lib/materiais";
import type { ConfiguracoesAtelie } from "@/services/atelie.service";

/* Caminho relativo de propósito: o Vitest roda sem o atalho "@/" (não há
   configuração do Vitest no projeto). Os "import type" acima somem na
   compilação e não precisam do atalho para rodar. */
import {
  calcularCustoPeca,
  calcularPecasParaMeta,
  calcularPrecos,
  calcularValorHora,
  centavos,
  custoDoMaterial,
  ErroPrecificacao,
  PADROES_PRECO,
  ROTULOS_COMPLEXIDADE,
  ROTULOS_EXCLUSIVIDADE,
  type Complexidade,
  type CustoPeca,
  type Exclusividade,
  type Precos,
} from "./precificacao";
import { calcularValorHoraNivel, metaDoNivel, valorDoNivel } from "./nivelHora";
import { normalizarTexto } from "./texto";
import type { PrazoProduto } from "./vitrine";

// ---------------------------------------------------------------------
// Tipos
// ---------------------------------------------------------------------

export type TipoProduto = "fisico" | "aula";

export const ROTULOS_TIPO: Record<TipoProduto, string> = {
  fisico: "Peça física",
  aula: "Aula",
};

/** Produto como a tela nova lê e grava (colunas novas de products). */
export interface Produto {
  id: number;
  nome: string;
  tipo: TipoProduto;
  categoria_id: number | null;
  nivel_complexidade: Complexidade;
  nivel_exclusividade: Exclusividade;
  /** Horas de trabalho na peça (ou de aula e preparo). */
  tempo_producao: number;
  embalagem: number;
  custos_extras: number;
  /** Preço de venda escolhido (é o que os Pedidos usam). */
  preco: number | null;
  preco_sugerido: number | null;
  ativo: boolean;
  /** Nome da categoria (vem da ligação categoria_id). */
  categoria_info: { nome: string } | null;
  /* Vitrine (migration 20261120090000). */
  descricao: string | null;
  publicado: boolean;
  /** false = "Preço sob consulta". */
  mostrar_preco: boolean;
  prazo: PrazoProduto;
  /** Só com "sob_encomenda" (1 a 365). */
  prazo_dias: number | null;
  /** Caminho da foto no bucket "vitrine" (migration 20261120200000). Só
      services/fotos.service.ts grava. */
  foto: string | null;
}

/** Campos que o cadastro e a edição gravam. */
export type DadosProduto = Pick<
  Produto,
  | "nome"
  | "tipo"
  | "categoria_id"
  | "nivel_complexidade"
  | "nivel_exclusividade"
  | "tempo_producao"
  | "embalagem"
  | "custos_extras"
>;

/** Item da ficha técnica, com os dados atuais do material. */
export interface ItemFicha {
  id: number;
  material_id: number;
  /** Quanto a peça usa, na unidade de uso do material. */
  quantidade: number;
  /** Sempre o materials.custo_por_unidade ATUAL (0 quando não há custo). */
  custo_por_unidade: number;
  /** true quando o material não tem custo (vazio ou ≤ 0): a peça sai mais barata do que deveria. */
  semCusto: boolean;
  nome: string;
  unidade: UnidadeUso;
  ativo: boolean;
}

/**
 * O que o preço precisa das configurações do ateliê (frações: 0.15 = 15%).
 * Sem marca_fator: desde a Etapa V o preço usa sempre fator da marca 1.
 */
export type AtelieParaPreco = Pick<
  ConfiguracoesAtelie,
  | "meta_faturamento"
  | "custos_fixos_mensais"
  | "dias_trabalhados"
  | "horas_por_dia"
  | "taxas_venda"
  | "margem_minima"
  | "margem_ideal"
  | "nivel_hora"
  | "modo_hora"
>;

/** O que o valor da hora e a meta do mês precisam do ateliê. */
type AtelieParaHora = Pick<
  AtelieParaPreco,
  | "modo_hora"
  | "nivel_hora"
  | "meta_faturamento"
  | "custos_fixos_mensais"
  | "dias_trabalhados"
  | "horas_por_dia"
>;

/** O que o cálculo de preço precisa do produto. */
export type ProdutoParaPreco = Pick<
  Produto,
  | "tipo"
  | "tempo_producao"
  | "embalagem"
  | "custos_extras"
  | "nivel_complexidade"
  | "nivel_exclusividade"
>;

export interface ResultadoPrecoProduto {
  valorHora: number;
  custo: CustoPeca;
  precos: Precos;
  /** Materiais + embalagem + extras (usado nas "peças para a meta"). */
  custoDireto: number;
}

// ---------------------------------------------------------------------
// Validação
// ---------------------------------------------------------------------

const TIPOS: TipoProduto[] = ["fisico", "aula"];
const COMPLEXIDADES = Object.keys(PADROES_PRECO.complexidade) as Complexidade[];
const EXCLUSIVIDADES = Object.keys(PADROES_PRECO.exclusividade) as Exclusividade[];

function naoNegativo(valor: unknown): boolean {
  return typeof valor === "number" && Number.isFinite(valor) && valor >= 0;
}

/** Erros por campo. Objeto vazio = tudo certo. */
export function validarProduto(
  dados: Partial<DadosProduto>
): Partial<Record<keyof DadosProduto, string>> {
  const erros: Partial<Record<keyof DadosProduto, string>> = {};

  if (!dados.nome || dados.nome.trim() === "") {
    erros.nome = "Digite o nome do produto.";
  }
  if (!dados.tipo || !TIPOS.includes(dados.tipo)) {
    erros.tipo = "Escolha se é uma peça física ou uma aula.";
  }
  if (!dados.nivel_complexidade || !COMPLEXIDADES.includes(dados.nivel_complexidade)) {
    erros.nivel_complexidade = "Escolha a complexidade.";
  }
  if (!dados.nivel_exclusividade || !EXCLUSIVIDADES.includes(dados.nivel_exclusividade)) {
    erros.nivel_exclusividade = "Escolha a exclusividade.";
  }
  if (!naoNegativo(dados.tempo_producao)) {
    erros.tempo_producao = "Digite o tempo em horas (zero ou mais).";
  }
  if (!naoNegativo(dados.embalagem)) {
    erros.embalagem = "Digite o valor da embalagem (zero ou mais).";
  }
  if (!naoNegativo(dados.custos_extras)) {
    erros.custos_extras = "Digite o valor dos extras (zero ou mais).";
  }

  return erros;
}

// ---------------------------------------------------------------------
// Preço (sempre pelo motor)
// ---------------------------------------------------------------------

/** Horas de trabalho no mês = dias de trabalho × horas por dia. */
export function horasPorMes(diasTrabalhados: number, horasPorDia: number): number {
  return diasTrabalhados * horasPorDia;
}

/**
 * Valor da hora do ateliê (Etapa V):
 *  - modo "nivel": valor do nível + despesas fixas ÷ horas do mês;
 *  - modo "manual": (meta + despesas fixas) ÷ horas do mês (fórmula antiga).
 * Horas ≤ 0 → HORAS_INVALIDAS; valores negativos → VALOR_NEGATIVO.
 */
export function valorHoraDoAtelie(atelie: AtelieParaHora): number {
  const horas = horasPorMes(atelie.dias_trabalhados, atelie.horas_por_dia);

  if (atelie.modo_hora === "manual") {
    return calcularValorHora({
      metaMensal: atelie.meta_faturamento,
      custosFixosMensais: atelie.custos_fixos_mensais,
      horasPorMes: horas,
    });
  }

  return calcularValorHoraNivel({
    nivel: atelie.nivel_hora,
    custosFixosMensais: atelie.custos_fixos_mensais,
    horasPorMes: horas,
  });
}

/**
 * Meta do mês do ateliê (o salário do mês, sem as despesas fixas):
 *  - modo "nivel": valor do nível × horas do mês;
 *  - modo "manual": a meta digitada (meta_faturamento).
 */
export function metaDoAtelie(atelie: AtelieParaHora): number {
  if (atelie.modo_hora === "manual") return atelie.meta_faturamento;
  return metaDoNivel(
    atelie.nivel_hora,
    horasPorMes(atelie.dias_trabalhados, atelie.horas_por_dia)
  );
}

/**
 * Preço do produto pelo motor: valor/hora → custo da peça → três preços.
 * Aula: sem ficha técnica, sem embalagem e com exclusividade "regular".
 * Fator da marca sempre 1 (Etapa V). Erros do motor (ErroPrecificacao)
 * sobem para a tela.
 */
export function calcularPrecoProduto(
  produto: ProdutoParaPreco,
  itens: Pick<ItemFicha, "quantidade" | "custo_por_unidade">[],
  atelie: AtelieParaPreco
): ResultadoPrecoProduto {
  const aula = produto.tipo === "aula";

  const valorHora = valorHoraDoAtelie(atelie);

  const custo = calcularCustoPeca({
    materiais: aula
      ? []
      : itens.map((i) => ({ quantidade: i.quantidade, custoPorUnidade: i.custo_por_unidade })),
    horas: produto.tempo_producao,
    valorHora,
    percentualComplexidade: PADROES_PRECO.complexidade[produto.nivel_complexidade],
    embalagem: aula ? 0 : produto.embalagem,
    extras: produto.custos_extras,
  });

  const precos = calcularPrecos({
    custoTotal: custo.custoTotal,
    taxasVenda: atelie.taxas_venda,
    margemMinima: atelie.margem_minima,
    margemIdeal: atelie.margem_ideal,
    fatorMarca: 1,
    fatorExclusividade: aula
      ? PADROES_PRECO.exclusividade.regular
      : PADROES_PRECO.exclusividade[produto.nivel_exclusividade],
  });

  /* Única soma fora do motor: os três valores que ele mesmo devolveu. */
  const custoDireto = centavos(custo.custoMateriais + custo.embalagem + custo.extras);

  return { valorHora, custo, precos, custoDireto };
}

/**
 * Quantas peças vender no mês para atingir a meta, com o preço escolhido.
 * A meta vem de metaDoAtelie (nível × horas, ou a meta digitada no manual);
 * as despesas fixas entram somadas, como antes.
 */
export function calcularMetaProduto(
  precoVenda: number,
  resultado: Pick<ResultadoPrecoProduto, "custoDireto">,
  atelie: AtelieParaHora & Pick<AtelieParaPreco, "taxas_venda">
): { ganhoPorPeca: number; pecasPorMes: number } {
  return calcularPecasParaMeta({
    metaMensal: metaDoAtelie(atelie),
    custosFixosMensais: atelie.custos_fixos_mensais,
    precoVenda,
    taxasVenda: atelie.taxas_venda,
    custoDiretoPeca: resultado.custoDireto,
  });
}

/** Para onde vai o dinheiro de um preço, em reais (centavos). */
export interface DivisaoDoPreco {
  materiais: number;
  embalagem: number;
  extras: number;
  /** Parte do valor do tempo que é o salário da artesã (meta). */
  salario: number;
  /** Parte do valor do tempo que paga as despesas fixas do mês. */
  despesasFixas: number;
  adicionalComplexidade: number;
  taxas: number;
  /** O que sobra para o ateliê; negativo = prejuízo. */
  lucro: number;
  /** lucro ÷ preço (fração: 0,3 = 30%). */
  lucroPercentual: number;
}

/**
 * Divide um preço nas partes que ele paga. Não muda nenhum cálculo do motor:
 * usa as partes do custo que o motor já devolveu (resultado) e só reparte o
 * valor do tempo em salário e despesas fixas, na proporção
 * salário por hora : despesas por hora (Etapa V). Despesas por hora =
 * despesas fixas ÷ horas do mês; salário por hora = valor do nível (modo
 * "nivel") ou meta ÷ horas do mês (modo "manual", igual à proporção antiga
 * meta : despesas). Lucro = preço − todas as outras partes (pode ser negativo).
 */
export function divisaoDoPreco(entrada: {
  preco: number;
  taxasVenda: number;
  resultado: Pick<ResultadoPrecoProduto, "custo">;
  atelie: AtelieParaHora;
}): DivisaoDoPreco {
  const { preco, taxasVenda, resultado, atelie } = entrada;

  if (!Number.isFinite(preco) || preco <= 0) {
    throw new RangeError("O preço precisa ser maior que zero.");
  }

  const horas = horasPorMes(atelie.dias_trabalhados, atelie.horas_por_dia);
  if (!Number.isFinite(horas) || horas <= 0) {
    throw new ErroPrecificacao("HORAS_INVALIDAS");
  }

  const { custoMateriais, valorTempo, adicionalComplexidade, embalagem, extras } = resultado.custo;

  const salarioPorHora =
    atelie.modo_hora === "manual"
      ? atelie.meta_faturamento / horas
      : valorDoNivel(atelie.nivel_hora);
  const despesasPorHora = atelie.custos_fixos_mensais / horas;
  const somaPorHora = salarioPorHora + despesasPorHora;

  /* A despesa é o resto do tempo: salário + despesas = valor do tempo, sem sobra de centavo. */
  const salario =
    somaPorHora > 0
      ? centavos((valorTempo * salarioPorHora) / somaPorHora)
      : centavos(valorTempo);
  const despesasFixas = centavos(valorTempo - salario);
  const taxas = centavos(preco * taxasVenda);

  const lucro = centavos(
    preco -
      (custoMateriais + embalagem + extras + salario + despesasFixas + adicionalComplexidade + taxas)
  );

  return {
    materiais: centavos(custoMateriais),
    embalagem: centavos(embalagem),
    extras: centavos(extras),
    salario,
    despesasFixas,
    adicionalComplexidade: centavos(adicionalComplexidade),
    taxas,
    lucro,
    lucroPercentual: lucro / preco,
  };
}

/** Uma linha do quadro "Para onde vai o dinheiro" (o lucro fica de fora). */
export interface LinhaDoDinheiro {
  chave: "materiais" | "embalagem" | "extras" | "salario" | "adicional" | "despesas" | "taxas";
  rotulo: string;
  valor: number;
}

/**
 * Linhas do quadro "Para onde vai o dinheiro", na ordem da tela.
 * Peça física: Material (sempre), Embalagem e Outros gastos (só > 0).
 * Aula: sem Material e sem Embalagem; os extras (só > 0) são a apostila.
 * As duas: Seu salário (sempre), Adicional de complexidade (só > 0),
 * Despesas fixas e Taxas (sempre). O lucro não entra (o componente cuida dele).
 */
export function linhasDoDinheiro(partes: DivisaoDoPreco, fisico: boolean): LinhaDoDinheiro[] {
  const linhas: LinhaDoDinheiro[] = [];

  if (fisico) {
    linhas.push({ chave: "materiais", rotulo: "Material", valor: partes.materiais });
    if (partes.embalagem > 0) {
      linhas.push({ chave: "embalagem", rotulo: "Embalagem", valor: partes.embalagem });
    }
  }
  if (partes.extras > 0) {
    linhas.push({
      chave: "extras",
      rotulo: fisico ? "Outros gastos" : "Apostila ou material entregue",
      valor: partes.extras,
    });
  }

  linhas.push({ chave: "salario", rotulo: "Seu salário", valor: partes.salario });
  if (partes.adicionalComplexidade > 0) {
    linhas.push({
      chave: "adicional",
      rotulo: "Adicional de complexidade",
      valor: partes.adicionalComplexidade,
    });
  }
  linhas.push({
    chave: "despesas",
    rotulo: "Despesas fixas (o pedacinho desta peça)",
    valor: partes.despesasFixas,
  });
  linhas.push({ chave: "taxas", rotulo: "Taxas (maquininha, site, imposto)", valor: partes.taxas });

  return linhas;
}

/**
 * Preço de uma peça com um lucro escolhido (barra "Escolha o seu lucro", no painel de preço).
 * Usa a mesma conta do preço justo do motor (calcularPrecos), sem marca e sem
 * exclusividade: custo ÷ (1 − taxas − lucro), em centavos.
 * Frações: 0,15 = 15%. Devolve null quando taxas + lucro chegam a 100% ou mais.
 */
export function precoComLucro(custo: number, taxasVenda: number, lucro: number): number | null {
  for (const valor of [custo, taxasVenda, lucro]) {
    if (!Number.isFinite(valor) || valor < 0) {
      throw new RangeError("Custo, taxas e lucro precisam ser números de zero para cima.");
    }
  }

  if (taxasVenda + lucro >= 1) return null;

  return calcularPrecos({
    custoTotal: custo,
    taxasVenda,
    margemMinima: lucro,
    margemIdeal: lucro,
    fatorMarca: 1,
    fatorExclusividade: 1,
  }).justo;
}

/**
 * O inverso de precoComLucro: o lucro (fração do preço) que um preço deixa,
 * 1 − taxas − custo ÷ preço. Sem arredondar: pode ser negativo (preço abaixo
 * do custo) ou passar de 0,6. Preço ≤ 0 ou que não é número, ou custo e
 * taxas negativos ou que não são número → RangeError.
 */
export function lucroDoPreco(custo: number, taxasVenda: number, preco: number): number {
  for (const valor of [custo, taxasVenda]) {
    if (!Number.isFinite(valor) || valor < 0) {
      throw new RangeError("Custo e taxas precisam ser números de zero para cima.");
    }
  }
  if (!Number.isFinite(preco) || preco <= 0) {
    throw new RangeError("O preço precisa ser maior que zero.");
  }

  return 1 - taxasVenda - custo / preco;
}

/**
 * Lucro de um preço em percentual, com 1 casa (32,6 = 32,6%), para a barra
 * "Escolha o seu lucro". Mesma conta e mesmos erros (RangeError) de
 * lucroDoPreco; pode ser negativo ou passar de 60.
 */
export function percentualDoPreco(custo: number, taxasVenda: number, preco: number): number {
  const percentual = Math.round(lucroDoPreco(custo, taxasVenda, preco) * 1000) / 10;
  /* "|| 0" evita o -0. */
  return percentual || 0;
}

// ---------------------------------------------------------------------
// Barra de lucro (Etapa A2): percentuais na tela (20 = 20%)
// ---------------------------------------------------------------------

/** A barra de lucro vai de 0% a 60%, de 1 em 1. */
export const LUCRO_MAXIMO_BARRA = 60;

/** Proteção: percentual precisa ser um número finito. */
function exigirPercentual(percentual: number): number {
  if (!Number.isFinite(percentual)) {
    throw new RangeError("O lucro precisa ser um número.");
  }
  /* Tira o "ruído" de conta (29,9999999 → 30) antes de comparar. */
  return Math.round(percentual * 1e6) / 1e6;
}

function limitarNaBarra(valor: number): number {
  return Math.min(LUCRO_MAXIMO_BARRA, Math.max(0, valor));
}

/** Posição do polegar: o inteiro mais perto, limitado a 0–60. */
export function posicaoNaBarra(percentual: number): number {
  return limitarNaBarra(Math.round(exigirPercentual(percentual)));
}

/**
 * Botões "− 1%" e "+ 1%": de um inteiro, anda 1; de um valor com casas
 * (ex.: 22,5), vai para o inteiro de baixo ("menos") ou de cima ("mais").
 * Sempre limitado a 0–60.
 */
export function passoDoLucro(percentual: number, direcao: "menos" | "mais"): number {
  const valor = exigirPercentual(percentual);

  if (Number.isInteger(valor)) {
    return limitarNaBarra(direcao === "menos" ? valor - 1 : valor + 1);
  }
  return limitarNaBarra(direcao === "menos" ? Math.floor(valor) : Math.ceil(valor));
}

/** "20%" ou "22,5%": uma casa só quando houver; negativo com o sinal "-". */
export function textoPercentual(percentual: number): string {
  const arredondado = Math.round(exigirPercentual(percentual) * 10) / 10;
  /* "|| 0" evita "-0%" quando o número arredonda para zero. */
  const valor = arredondado || 0;
  const texto = Number.isInteger(valor) ? String(valor) : valor.toFixed(1).replace(".", ",");
  return `${texto}%`;
}

// ---------------------------------------------------------------------
// Opções de complexidade, exclusividade e "Outros gastos" (Etapa A2)
// ---------------------------------------------------------------------

/** Rótulo e frase de cada nível de complexidade (cartões das telas). */
export const TEXTOS_COMPLEXIDADE: Record<Complexidade, { rotulo: string; descricao: string }> = {
  simples: {
    rotulo: ROTULOS_COMPLEXIDADE.simples,
    descricao: "Modelo e pontos que você já faz com facilidade.",
  },
  media: {
    rotulo: ROTULOS_COMPLEXIDADE.media,
    descricao: "Pede atenção em alguns detalhes. Sua hora vale 15% a mais.",
  },
  dificil: {
    rotulo: ROTULOS_COMPLEXIDADE.dificil,
    descricao: "Pontos trabalhosos ou acabamento caprichado. Sua hora vale 30% a mais.",
  },
  autor: {
    rotulo: ROTULOS_COMPLEXIDADE.autor,
    descricao: "Opção antiga (+50%). Você pode manter ou escolher outra.",
  },
};

/** Rótulo e frase de cada nível de exclusividade (cartões das telas). */
export const TEXTOS_EXCLUSIVIDADE: Record<Exclusividade, { rotulo: string; descricao: string }> = {
  regular: {
    rotulo: ROTULOS_EXCLUSIVIDADE.regular,
    descricao: "Você faz sempre igual, quantas pedirem.",
  },
  encomenda: {
    rotulo: ROTULOS_EXCLUSIVIDADE.encomenda,
    descricao: "Feita sob pedido da cliente. Preço 5% maior.",
  },
  limitada: {
    rotulo: ROTULOS_EXCLUSIVIDADE.limitada,
    descricao: "Poucas unidades do modelo. Preço 10% maior.",
  },
  unica: {
    rotulo: ROTULOS_EXCLUSIVIDADE.unica,
    descricao: "Só existe uma. Preço 25% maior.",
  },
};

/**
 * Cartões de complexidade: Simples, Média e Difícil. "Peça de autor" (opção
 * antiga, +50%) só aparece, no fim, para o produto que já está gravado
 * assim; o motor, a validação e o banco continuam aceitando "autor".
 */
export function opcoesComplexidade(
  atualGravada: Complexidade | null | undefined
): { valor: Complexidade; rotulo: string; descricao: string }[] {
  const niveis: Complexidade[] = ["simples", "media", "dificil"];
  if (atualGravada === "autor") niveis.push("autor");
  return niveis.map((valor) => ({ valor, ...TEXTOS_COMPLEXIDADE[valor] }));
}

/** Dicas do campo "Outros gastos" (peça) ou "Apostila ou material entregue" (aula). */
export const DICAS_OUTROS_GASTOS = {
  pecaFormulario:
    "Gastos desta peça que não estão na ficha de materiais, como etiqueta personalizada, frete do material ou brinde. Deixe vazio se não tiver.",
  pecaCalculoRapido:
    "Gastos desta peça que não estão na lista de materiais, como etiqueta personalizada, frete do material ou brinde. Deixe vazio se não tiver.",
  aula: "Quanto custa o que a aluna leva para casa, como apostila impressa, kit de material ou certificado. Deixe vazio se não tiver.",
} as const;

/** O produto ainda não tem tempo informado. */
export function faltaTempo(produto: Pick<Produto, "tempo_producao">): boolean {
  return !(Number(produto.tempo_producao) > 0);
}

/**
 * Custo de UM item da ficha para mostrar na tela: a mesma conta do motor
 * (custoDoMaterial), item por item, em centavos.
 * Material sem custo (custo_por_unidade 0) dá 0.
 */
export function custoDoItem(item: Pick<ItemFicha, "quantidade" | "custo_por_unidade">): number {
  return custoDoMaterial({ quantidade: item.quantidade, custoPorUnidade: item.custo_por_unidade });
}

/** Algum material da ficha está sem custo (o preço pode sair baixo demais). */
export function fichaTemMaterialSemCusto(itens: Pick<ItemFicha, "semCusto">[]): boolean {
  return itens.some((item) => item.semCusto);
}

/**
 * Custo por unidade de um material para o motor. O banco pode devolver
 * numeric como texto; vazio, inválido, zero ou negativo viram 0 e marcam
 * "sem custo" (a tela avisa). Usada pela ficha técnica e pelo Cálculo rápido.
 */
export function custoParaCalculo(valor: number | string | null | undefined): {
  custo: number;
  semCusto: boolean;
} {
  const custo = Number(valor ?? 0);
  const semCusto = !Number.isFinite(custo) || custo <= 0;
  return { custo: semCusto ? 0 : custo, semCusto };
}

// ---------------------------------------------------------------------
// Cálculo rápido (sem salvar)
// ---------------------------------------------------------------------

/** O que o Cálculo rápido precisa de um material (o Material do service serve). */
export interface MaterialParaCalculo {
  /* number | string: o service devolve número; o campo de escolha, texto. */
  id: number | string;
  nome: string;
  custo_por_unidade: number | string | null;
  ativo: boolean | null;
}

/** Um material escolhido na tela, com quanto a peça usa (unidade do material). */
export interface LinhaCalculo {
  materialId: string;
  quantidade: number;
}

/** Arredonda em 3 casas (a casa do campo de quantidade), sem sobra de ponto flutuante. */
function tresCasas(valor: number): number {
  return Math.round(Number((valor * 1000).toPrecision(12))) / 1000;
}

/** Materiais que podem ser escolhidos: só os ativos, por nome. Não muda a lista recebida. */
export function materiaisParaCalculo<T extends MaterialParaCalculo>(materiais: T[]): T[] {
  return materiais
    .filter((m) => m.ativo !== false)
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
}

/**
 * Acrescenta um material. Se ele já está na lista, SOMA a quantidade
 * (somou = true, a tela avisa); senão entra no fim. Não muda a lista recebida.
 * Quantidade inválida lança RangeError (proteção: a tela valida antes).
 */
export function adicionarLinhaCalculo(
  linhas: LinhaCalculo[],
  materialId: string,
  quantidade: number
): { linhas: LinhaCalculo[]; somou: boolean } {
  if (!Number.isFinite(quantidade) || quantidade <= 0) {
    throw new RangeError("A quantidade precisa ser maior que zero.");
  }

  const existe = linhas.some((l) => l.materialId === materialId);

  if (!existe) {
    return { linhas: [...linhas, { materialId, quantidade }], somou: false };
  }

  return {
    linhas: linhas.map((l) =>
      l.materialId === materialId ? { ...l, quantidade: tresCasas(l.quantidade + quantidade) } : l
    ),
    somou: true,
  };
}

/**
 * Itens para o motor a partir das linhas escolhidas. O custo segue a mesma
 * regra da ficha técnica (custoParaCalculo). Linha de material que não está
 * na lista é ignorada.
 */
export function itensDoCalculoRapido(
  linhas: LinhaCalculo[],
  materiais: MaterialParaCalculo[]
): { itens: Pick<ItemFicha, "quantidade" | "custo_por_unidade">[]; temSemCusto: boolean } {
  const porId = new Map(materiais.map((m) => [String(m.id), m]));
  const itens: Pick<ItemFicha, "quantidade" | "custo_por_unidade">[] = [];
  let temSemCusto = false;

  for (const linha of linhas) {
    const material = porId.get(linha.materialId);
    if (!material) continue;

    const { custo, semCusto } = custoParaCalculo(material.custo_por_unidade);
    if (semCusto) temSemCusto = true;
    itens.push({ quantidade: linha.quantidade, custo_por_unidade: custo });
  }

  return { itens, temSemCusto };
}

/** O preço escolhido ficou abaixo do mínimo calculado. */
export function precoAbaixoDoMinimo(preco: number, minimo: number): boolean {
  return preco < minimo;
}

// ---------------------------------------------------------------------
// Escolha do preço de venda
// ---------------------------------------------------------------------

export type OpcaoPreco = "minimo" | "justo" | "sugerido" | "outro";

/** Rótulo e frase de cada preço, usados pelo painel do produto e pelo Cálculo rápido. */
export const TEXTOS_PRECO: Record<OpcaoPreco, { rotulo: string; frase: string }> = {
  minimo: { rotulo: "Mínimo", frase: "Abaixo disso, você perde dinheiro." },
  justo: { rotulo: "Justo", frase: "Paga seu tempo, os custos e o lucro ideal." },
  sugerido: {
    rotulo: "Sugerido",
    frase: "O preço justo com o valor da exclusividade da peça.",
  },
  outro: { rotulo: "Outro valor", frase: "Digite o preço que você quer cobrar." },
};

/** Há um valor em reais utilizável (número finito e maior que zero). */
function temValor(valor: number | null): valor is number {
  return valor !== null && Number.isFinite(valor) && valor > 0;
}

/**
 * Opção marcada ao abrir o painel: compara o preço gravado com os três
 * preços de agora, no mesmo centavo. Empate: sugerido, justo, mínimo.
 * Sem preço gravado → "sugerido"; nenhum igual → "outro" com o valor gravado.
 */
export function escolhaInicialPreco(
  precoGravado: number | null,
  precos: Precos
): { opcao: OpcaoPreco; valorOutro: number | null } {
  if (!temValor(precoGravado)) return { opcao: "sugerido", valorOutro: null };

  const gravado = centavos(precoGravado);
  const ordem: Exclude<OpcaoPreco, "outro">[] = ["sugerido", "justo", "minimo"];
  const igual = ordem.find((opcao) => centavos(precos[opcao]) === gravado);

  return igual ? { opcao: igual, valorOutro: null } : { opcao: "outro", valorOutro: gravado };
}

/** Preço da opção marcada; em "outro", o valor digitado (null se vazio). */
export function precoDaEscolha(
  opcao: OpcaoPreco,
  precos: Precos,
  valorOutro: number | null
): number | null {
  return opcao === "outro" ? valorOutro : precos[opcao];
}

/**
 * Os custos mudaram desde que o preço foi salvo: o sugerido gravado é
 * diferente do sugerido de agora (em centavos). Sem preço gravado ou sem
 * sugerido gravado, não há com o que comparar → false.
 */
export function custosMudaram(
  produto: Pick<Produto, "preco" | "preco_sugerido">,
  sugeridoAtual: number
): boolean {
  if (!temValor(produto.preco) || !temValor(produto.preco_sugerido)) return false;

  return centavos(produto.preco_sugerido) !== centavos(sugeridoAtual);
}

// ---------------------------------------------------------------------
// Filtros da lista
// ---------------------------------------------------------------------

/** Valor do filtro de categoria para produtos sem categoria_id. */
export const SEM_CATEGORIA = "sem-categoria";

export interface FiltrosProdutos {
  /** Texto da busca pelo nome (sem diferenciar maiúscula nem acento). */
  busca: string;
  /** "" = todas; SEM_CATEGORIA = sem categoria; ou o id da categoria. */
  categoria: string;
  /** "" = todos; ou o tipo. */
  tipo: "" | TipoProduto;
  mostrarArquivados: boolean;
}

/** Aplica busca, categoria, tipo e arquivados. Mantém a ordem recebida. */
export function filtrarProdutos<
  T extends Pick<Produto, "nome" | "categoria_id" | "tipo" | "ativo">,
>(produtos: T[], filtros: FiltrosProdutos): T[] {
  const termo = normalizarTexto(filtros.busca.trim());

  return produtos.filter((p) => {
    if (!filtros.mostrarArquivados && !p.ativo) return false;

    if (filtros.categoria === SEM_CATEGORIA) {
      if (p.categoria_id !== null) return false;
    } else if (filtros.categoria && String(p.categoria_id) !== filtros.categoria) {
      return false;
    }

    if (filtros.tipo && p.tipo !== filtros.tipo) return false;
    if (termo && !normalizarTexto(p.nome).includes(termo)) return false;

    return true;
  });
}

// ---------------------------------------------------------------------
// Compatibilidade com as colunas antigas (telas antigas ainda leem)
// ---------------------------------------------------------------------

const COMPLEXIDADE_ANTIGA: Record<Complexidade, number> = {
  simples: 1,
  media: 2,
  dificil: 3,
  autor: 4,
};

const EXCLUSIVIDADE_ANTIGA: Record<Exclusividade, number> = {
  regular: 1,
  encomenda: 2,
  limitada: 3,
  unica: 4,
};

/** nivel_complexidade → coluna antiga complexidade (1 a 4). */
export function complexidadeAntiga(nivel: Complexidade): number {
  return COMPLEXIDADE_ANTIGA[nivel];
}

/** nivel_exclusividade → coluna antiga exclusividade (1 a 4). */
export function exclusividadeAntiga(nivel: Exclusividade): number {
  return EXCLUSIVIDADE_ANTIGA[nivel];
}

/** custo_total gravado na ficha, só por compatibilidade (o preço não usa). */
export function custoTotalItemCompat(quantidade: number, custoPorUnidade: number): number {
  const total = quantidade * custoPorUnidade;
  return Number.isFinite(total) ? total : 0;
}
