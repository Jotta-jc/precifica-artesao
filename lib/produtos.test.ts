import { describe, expect, it } from "vitest";

import { calcularPrecos, centavos, ErroPrecificacao } from "./precificacao";
import {
  adicionarLinhaCalculo,
  calcularMetaProduto,
  calcularPrecoProduto,
  complexidadeAntiga,
  custoDoItem,
  custoParaCalculo,
  custosMudaram,
  custoTotalItemCompat,
  divisaoDoPreco,
  escolhaInicialPreco,
  exclusividadeAntiga,
  faltaTempo,
  fichaTemMaterialSemCusto,
  filtrarProdutos,
  horasPorMes,
  itensDoCalculoRapido,
  DICAS_OUTROS_GASTOS,
  linhasDoDinheiro,
  LUCRO_MAXIMO_BARRA,
  lucroDoPreco,
  materiaisParaCalculo,
  metaDoAtelie,
  opcoesComplexidade,
  passoDoLucro,
  percentualDoPreco,
  posicaoNaBarra,
  precoAbaixoDoMinimo,
  precoComLucro,
  precoDaEscolha,
  SEM_CATEGORIA,
  TEXTOS_EXCLUSIVIDADE,
  textoPercentual,
  validarProduto,
  valorHoraDoAtelie,
  type FiltrosProdutos,
  type AtelieParaPreco,
  type ProdutoParaPreco,
} from "./produtos";

/* Mesmas entradas dos testes do motor (exemplo da metodologia), no modo
   "manual" (fórmula da meta): meta 3700 + fixos 300 em 160 h (20 dias × 8 h)
   → R$ 25/h; materiais 300 × 0,12 + 2 × 3 = 42; 6 h; Difícil (+30%);
   embalagem 5. Desde a Etapa V o fator da marca é sempre 1. */
const atelie: AtelieParaPreco = {
  meta_faturamento: 3700,
  custos_fixos_mensais: 300,
  dias_trabalhados: 20,
  horas_por_dia: 8,
  taxas_venda: 0.15,
  margem_minima: 0.2,
  margem_ideal: 0.3,
  nivel_hora: 1,
  modo_hora: "manual",
};

const itens = [
  { quantidade: 300, custo_por_unidade: 0.12 },
  { quantidade: 2, custo_por_unidade: 3 },
];

const peca: ProdutoParaPreco = {
  tipo: "fisico",
  tempo_producao: 6,
  embalagem: 5,
  custos_extras: 0,
  nivel_complexidade: "dificil",
  nivel_exclusividade: "limitada",
};

describe("calcularPrecoProduto — exemplo da metodologia", () => {
  it("custo 242 → mínimo 372,31 · justo 440 · sugerido 484 (440 × 1,1; marca ×1)", () => {
    const r = calcularPrecoProduto(peca, itens, atelie);

    expect(r.valorHora).toBe(25);
    expect(r.custo).toEqual({
      custoMateriais: 42,
      valorTempo: 150,
      adicionalComplexidade: 45,
      embalagem: 5,
      extras: 0,
      custoTotal: 242,
    });
    expect(r.precos).toEqual({ minimo: 372.31, justo: 440, sugerido: 484 });
  });

  it("custoDireto = materiais + embalagem + extras", () => {
    const r = calcularPrecoProduto({ ...peca, custos_extras: 3.5 }, itens, atelie);
    expect(r.custoDireto).toBe(42 + 5 + 3.5);
  });

  it("meta 3700 + fixos 300, preço 484 → 11 peças", () => {
    const r = calcularPrecoProduto(peca, itens, atelie);
    expect(r.custoDireto).toBe(47);
    expect(calcularMetaProduto(r.precos.sugerido, r, atelie)).toEqual({
      ganhoPorPeca: 364.4,
      pecasPorMes: 11,
    });
  });
});

/* Modo "nivel" (Etapa V): nível 10 (R$ 24,93) + despesas 320 ÷ 160 h (R$ 2,00)
   → R$ 26,93/h; mesma peça do exemplo. */
const atelieNivel: AtelieParaPreco = {
  ...atelie,
  custos_fixos_mensais: 320,
  nivel_hora: 10,
  modo_hora: "nivel",
};

describe("valorHoraDoAtelie e metaDoAtelie", () => {
  it("modo nivel: 24,93 + 320 ÷ 160 = 26,93; meta 24,93 × 160 = 3.988,80", () => {
    expect(valorHoraDoAtelie(atelieNivel)).toBe(26.93);
    expect(metaDoAtelie(atelieNivel)).toBe(3988.8);
  });

  it("modo manual: (3700 + 300) ÷ 160 = 25; meta = a digitada (3700)", () => {
    expect(valorHoraDoAtelie(atelie)).toBe(25);
    expect(metaDoAtelie(atelie)).toBe(3700);
  });

  it("modo nivel ignora a meta digitada", () => {
    const outraMeta = { ...atelieNivel, meta_faturamento: 99999 };
    expect(valorHoraDoAtelie(outraMeta)).toBe(26.93);
    expect(metaDoAtelie(outraMeta)).toBe(3988.8);
  });

  it("modo nivel sem horas → HORAS_INVALIDAS", () => {
    expect.assertions(2);
    try {
      valorHoraDoAtelie({ ...atelieNivel, dias_trabalhados: 0 });
    } catch (erro) {
      expect(erro).toBeInstanceOf(ErroPrecificacao);
      expect((erro as ErroPrecificacao).codigo).toBe("HORAS_INVALIDAS");
    }
  });
});

describe("calcularPrecoProduto — modo nivel", () => {
  it("nível 10, despesas 320, 160 h → valor da hora 26,93 e os três preços", () => {
    const r = calcularPrecoProduto(peca, itens, atelieNivel);

    expect(r.valorHora).toBe(26.93);
    expect(r.custo).toEqual({
      custoMateriais: 42,
      valorTempo: 161.58,
      adicionalComplexidade: 48.47,
      embalagem: 5,
      extras: 0,
      custoTotal: 257.05,
    });
    expect(r.precos).toEqual({ minimo: 395.46, justo: 467.36, sugerido: 514.1 });
  });

  it("meta do nível 3.988,80 + despesas 320, preço 514,10 → 12 peças", () => {
    const r = calcularPrecoProduto(peca, itens, atelieNivel);
    expect(calcularMetaProduto(r.precos.sugerido, r, atelieNivel)).toEqual({
      ganhoPorPeca: 389.99,
      pecasPorMes: 12,
    });
  });

  it("divisaoDoPreco: salário 24,93 : despesas 2,00 por hora", () => {
    const r = calcularPrecoProduto(peca, itens, atelieNivel);
    const d = divisaoDoPreco({
      preco: r.precos.justo,
      taxasVenda: 0.15,
      resultado: r,
      atelie: atelieNivel,
    });
    expect(d.salario).toBe(149.58);
    expect(d.despesasFixas).toBe(12);
    expect(centavos(d.salario + d.despesasFixas)).toBe(r.custo.valorTempo);
  });
});

describe("calcularPrecoProduto — aula", () => {
  it("ignora a ficha, a embalagem e a exclusividade gravada", () => {
    const aula: ProdutoParaPreco = {
      ...peca,
      tipo: "aula",
      embalagem: 99,
      nivel_exclusividade: "unica",
      custos_extras: 10,
    };

    const r = calcularPrecoProduto(aula, itens, atelie);

    expect(r.custo.custoMateriais).toBe(0);
    expect(r.custo.embalagem).toBe(0);
    expect(r.custo.extras).toBe(10);
    // 150 de tempo + 45 de complexidade + 10 de extras
    expect(r.custo.custoTotal).toBe(205);
    expect(r.custoDireto).toBe(10);

    // Exclusividade "regular" (×1) e marca ×1: sugerido = justo
    const regular = calcularPrecoProduto(
      { ...aula, nivel_exclusividade: "regular" },
      [],
      atelie
    );
    expect(r.precos).toEqual(regular.precos);
    expect(r.precos).toEqual(
      calcularPrecos({
        custoTotal: 205,
        taxasVenda: 0.15,
        margemMinima: 0.2,
        margemIdeal: 0.3,
        fatorMarca: 1,
        fatorExclusividade: 1,
      })
    );
  });
});

describe("divisaoDoPreco", () => {
  /* Exemplo do Juarez: meta 3000 + fixos 300 em 132 h (22 × 6) → R$ 25/h. */
  const atelieExemplo: AtelieParaPreco = {
    ...atelie,
    meta_faturamento: 3000,
    custos_fixos_mensais: 300,
    dias_trabalhados: 22,
    horas_por_dia: 6,
  };
  const r = calcularPrecoProduto(peca, itens, atelieExemplo);
  const dividir = (preco: number) =>
    divisaoDoPreco({
      preco,
      taxasVenda: 0.15,
      resultado: r,
      atelie: atelieExemplo,
    });

  it("o exemplo dá custo 242 e os três preços da metodologia", () => {
    expect(r.valorHora).toBe(25);
    expect(r.custo.custoTotal).toBe(242);
    expect(r.precos).toEqual({ minimo: 372.31, justo: 440, sugerido: 484 });
  });

  it("preço justo 440: salário, despesas, adicional, taxas e lucro de 30%", () => {
    const d = dividir(r.precos.justo);
    expect(d).toEqual({
      materiais: 42,
      embalagem: 5,
      extras: 0,
      salario: 136.36,
      despesasFixas: 13.64,
      adicionalComplexidade: 45,
      taxas: 66,
      lucro: 132,
      lucroPercentual: 0.3,
    });
  });

  it("salário + despesas fixas = valor do tempo (sem sobra de centavo)", () => {
    const d = dividir(r.precos.justo);
    expect(centavos(d.salario + d.despesasFixas)).toBe(r.custo.valorTempo);
  });

  it("as partes somam o preço", () => {
    const d = dividir(r.precos.sugerido);
    const soma =
      d.materiais + d.embalagem + d.extras + d.salario + d.despesasFixas +
      d.adicionalComplexidade + d.taxas + d.lucro;
    expect(centavos(soma)).toBe(r.precos.sugerido);
  });

  it("preço mínimo 372,31 → lucro 74,46", () => {
    expect(dividir(r.precos.minimo).lucro).toBe(74.46);
  });

  it("preço sugerido 484 → lucro 169,40", () => {
    expect(dividir(r.precos.sugerido).lucro).toBe(169.4);
  });

  it("preço abaixo do custo → lucro negativo (prejuízo)", () => {
    const d = dividir(200);
    expect(d.taxas).toBe(30);
    expect(d.lucro).toBe(-72);
    expect(d.lucroPercentual).toBeLessThan(0);
  });

  it("abaixo do mínimo mas acima do custo: 300 − 242 − 45 de taxas → lucro 13", () => {
    expect(precoAbaixoDoMinimo(300, r.precos.minimo)).toBe(true);
    const d = dividir(300);
    expect(d.taxas).toBe(45);
    expect(d.lucro).toBe(13);
    expect(d.lucroPercentual).toBeGreaterThan(0);
    expect(d.lucroPercentual).toBeLessThan(0.2);
  });

  it("aula: materiais e embalagem 0 e as partes somam o preço", () => {
    const aula: ProdutoParaPreco = { ...peca, tipo: "aula", embalagem: 99, custos_extras: 10 };
    const ra = calcularPrecoProduto(aula, itens, atelieExemplo);
    const d = divisaoDoPreco({
      preco: ra.precos.justo,
      taxasVenda: 0.15,
      resultado: ra,
      atelie: atelieExemplo,
    });
    expect(d.materiais).toBe(0);
    expect(d.embalagem).toBe(0);
    expect(d.extras).toBe(10);
    const soma =
      d.materiais + d.embalagem + d.extras + d.salario + d.despesasFixas +
      d.adicionalComplexidade + d.taxas + d.lucro;
    expect(centavos(soma)).toBe(ra.precos.justo);
  });

  it("meta + despesas fixas = 0 → todo o tempo é salário", () => {
    const d = divisaoDoPreco({
      preco: 440,
      taxasVenda: 0.15,
      resultado: r,
      atelie: { ...atelieExemplo, meta_faturamento: 0, custos_fixos_mensais: 0 },
    });
    expect(d.salario).toBe(150);
    expect(d.despesasFixas).toBe(0);
  });

  it.each([0, -1, NaN, Infinity])("preço inválido (%s) → RangeError", (preco) => {
    expect(() => dividir(preco)).toThrow(RangeError);
  });
});

describe("linhasDoDinheiro", () => {
  const partes = {
    materiais: 42,
    embalagem: 5,
    extras: 3,
    salario: 136.36,
    despesasFixas: 13.64,
    adicionalComplexidade: 45,
    taxas: 66,
    lucro: 129,
    lucroPercentual: 0.29,
  };

  it("peça física com tudo maior que zero: as 7 linhas, na ordem", () => {
    expect(linhasDoDinheiro(partes, true)).toEqual([
      { chave: "materiais", rotulo: "Material", valor: 42 },
      { chave: "embalagem", rotulo: "Embalagem", valor: 5 },
      { chave: "extras", rotulo: "Outros gastos", valor: 3 },
      { chave: "salario", rotulo: "Seu salário", valor: 136.36 },
      { chave: "adicional", rotulo: "Adicional de complexidade", valor: 45 },
      { chave: "despesas", rotulo: "Despesas fixas (o pedacinho desta peça)", valor: 13.64 },
      { chave: "taxas", rotulo: "Taxas (maquininha, site, imposto)", valor: 66 },
    ]);
  });

  it("peça física: embalagem, extras e adicional em 0 somem; Material fica", () => {
    const linhas = linhasDoDinheiro(
      { ...partes, materiais: 0, embalagem: 0, extras: 0, adicionalComplexidade: 0 },
      true
    );
    expect(linhas.map((l) => l.chave)).toEqual(["materiais", "salario", "despesas", "taxas"]);
    expect(linhas[0].valor).toBe(0);
  });

  it("aula: sem Material e sem Embalagem; extras com o rótulo da apostila", () => {
    const linhas = linhasDoDinheiro(partes, false);
    expect(linhas.map((l) => l.chave)).toEqual([
      "extras",
      "salario",
      "adicional",
      "despesas",
      "taxas",
    ]);
    expect(linhas[0]).toEqual({
      chave: "extras",
      rotulo: "Apostila ou material entregue",
      valor: 3,
    });
  });

  it("aula com extras 0: a linha da apostila some", () => {
    expect(linhasDoDinheiro({ ...partes, extras: 0 }, false).map((l) => l.chave)).toEqual([
      "salario",
      "adicional",
      "despesas",
      "taxas",
    ]);
  });
});

describe("precoComLucro", () => {
  it("custo 125, taxas 15%, lucro 20% → 192,31", () => {
    expect(precoComLucro(125, 0.15, 0.2)).toBe(192.31);
  });

  it("custo 125, taxas 15%, lucro 30% → 227,27", () => {
    expect(precoComLucro(125, 0.15, 0.3)).toBe(227.27);
  });

  it("custo 125, taxas 15%, lucro 0 → 147,06", () => {
    expect(precoComLucro(125, 0.15, 0)).toBe(147.06);
  });

  it("dá o mesmo preço justo do motor", () => {
    const r = calcularPrecoProduto(peca, itens, atelie);
    expect(precoComLucro(r.custo.custoTotal, 0.15, 0.3)).toBe(r.precos.justo);
  });

  it.each([
    [0.15, 0.85],
    [0.4, 0.6],
    [0.5, 0.6],
  ])("taxas %s + lucro %s chegam a 100% ou mais → null", (taxas, lucro) => {
    expect(precoComLucro(125, taxas, lucro)).toBeNull();
  });

  it.each([
    [-1, 0.15, 0.2],
    [125, -0.1, 0.2],
    [125, 0.15, -0.2],
    [NaN, 0.15, 0.2],
    [125, Infinity, 0.2],
  ])("entrada inválida (%s, %s, %s) → RangeError", (custo, taxas, lucro) => {
    expect(() => precoComLucro(custo, taxas, lucro)).toThrow(RangeError);
  });
});

describe("lucroDoPreco (o inverso de precoComLucro)", () => {
  it.each([0, 0.2, 0.3, 0.45])("ida e volta: lucro %s → preço → lucro", (lucro) => {
    const preco = precoComLucro(125, 0.15, lucro);
    expect(preco).not.toBeNull();
    /* O preço sai em centavos, então o lucro volta quase igual. */
    expect(lucroDoPreco(125, 0.15, preco as number)).toBeCloseTo(lucro, 3);
  });

  it("preço 192,31 com custo 125 e taxas 15% → quase 20%", () => {
    expect(lucroDoPreco(125, 0.15, 192.31)).toBeCloseTo(0.2, 4);
  });

  it("preço menor que o custo → lucro negativo (125 em 100 com 15% de taxas → −40%)", () => {
    expect(lucroDoPreco(125, 0.15, 100)).toBeCloseTo(-0.4, 10);
  });

  it("acima de 60% não é cortado (custo 10, preço 100, taxas 15% → 75%)", () => {
    expect(lucroDoPreco(10, 0.15, 100)).toBeCloseTo(0.75, 10);
  });

  it.each([
    [125, 0.15, 0],
    [125, 0.15, -1],
    [125, 0.15, NaN],
    [125, 0.15, Infinity],
    [-1, 0.15, 100],
    [125, -0.1, 100],
    [NaN, 0.15, 100],
    [125, Infinity, 100],
  ])("entrada inválida (custo %s, taxas %s, preço %s) → RangeError", (custo, taxas, preco) => {
    expect(() => lucroDoPreco(custo, taxas, preco)).toThrow(RangeError);
  });
});

describe("barra de lucro: posicaoNaBarra, passoDoLucro, textoPercentual", () => {
  it("LUCRO_MAXIMO_BARRA é 60", () => {
    expect(LUCRO_MAXIMO_BARRA).toBe(60);
  });

  it.each([
    [20, 20],
    [22.5, 23],
    [22.4, 22],
    [0, 0],
    [60, 60],
    [-3, 0],
    [75, 60],
    [29.9999999, 30],
  ])("posicaoNaBarra(%s) → %s", (percentual, posicao) => {
    expect(posicaoNaBarra(percentual)).toBe(posicao);
  });

  it.each([
    [20, "menos", 19],
    [20, "mais", 21],
    [22.5, "menos", 22],
    [22.5, "mais", 23],
    [0, "menos", 0],
    [0, "mais", 1],
    [60, "mais", 60],
    [60, "menos", 59],
    [-3, "mais", 0],
    [-3, "menos", 0],
    [75, "menos", 60],
    [75, "mais", 60],
    [29.9999999, "mais", 31],
  ] as const)("passoDoLucro(%s, %s) → %s", (percentual, direcao, resultado) => {
    expect(passoDoLucro(percentual, direcao)).toBe(resultado);
  });

  it.each([
    [20, "20%"],
    [22.5, "22,5%"],
    [22.45, "22,5%"],
    [-3, "-3%"],
    [75, "75%"],
    [0, "0%"],
    [60, "60%"],
    [-0.01, "0%"],
  ])("textoPercentual(%s) → %s", (percentual, texto) => {
    expect(textoPercentual(percentual)).toBe(texto);
  });

  it.each([NaN, Infinity])("percentual inválido (%s) → RangeError", (percentual) => {
    expect(() => posicaoNaBarra(percentual)).toThrow(RangeError);
    expect(() => passoDoLucro(percentual, "mais")).toThrow(RangeError);
    expect(() => textoPercentual(percentual)).toThrow(RangeError);
  });
});

describe("percentualDoPreco (barra Escolha o seu lucro)", () => {
  it.each([
    [125, 0.15, 192.31, 20],
    [125, 0.15, 227.27, 30],
    [125, 0.15, 238.63, 32.6],
    [125, 0.15, 100, -40],
    [10, 0.15, 100, 75],
  ])("custo %s, taxas %s, preço %s → %s%", (custo, taxas, preco, percentual) => {
    expect(percentualDoPreco(custo, taxas, preco)).toBe(percentual);
  });

  it("nunca devolve -0", () => {
    expect(Object.is(percentualDoPreco(85, 0.15, 100), 0)).toBe(true);
  });

  it.each([
    [125, 0.15, 0],
    [125, 0.15, NaN],
    [-1, 0.15, 100],
    [125, -0.1, 100],
  ])("entrada inválida (custo %s, taxas %s, preço %s) → RangeError", (custo, taxas, preco) => {
    expect(() => percentualDoPreco(custo, taxas, preco)).toThrow(RangeError);
  });

  /* Ida e volta: lucro inteiro → preço → percentual = o mesmo inteiro; os
     botões andam 1 a partir dele (presos em 0–60). */
  it.each([10, 17.3, 47, 125, 242, 257.05, 500, 980, 1000])(
    "custo %s, taxas 15%: lucros 0 a 60 voltam iguais e os botões andam 1",
    (custo) => {
      for (let n = 0; n <= LUCRO_MAXIMO_BARRA; n++) {
        const preco = precoComLucro(custo, 0.15, n / 100);
        expect(preco).not.toBeNull();
        const percentual = percentualDoPreco(custo, 0.15, preco as number);
        expect(percentual).toBe(n);
        expect(posicaoNaBarra(percentual)).toBe(n);
        expect(passoDoLucro(percentual, "mais")).toBe(Math.min(LUCRO_MAXIMO_BARRA, n + 1));
        expect(passoDoLucro(percentual, "menos")).toBe(Math.max(0, n - 1));
      }
    }
  );

  describe("os 4 cartões na barra (custo 125, taxas 15%, mínimo 20%, ideal 30%)", () => {
    const precosCom = (fatorExclusividade: number) =>
      calcularPrecos({
        custoTotal: 125,
        taxasVenda: 0.15,
        margemMinima: 0.2,
        margemIdeal: 0.3,
        fatorMarca: 1,
        fatorExclusividade,
      });

    it("Mínimo ≈ 20% e Justo ≈ 30%", () => {
      const precos = precosCom(1);
      expect(percentualDoPreco(125, 0.15, precos.minimo)).toBe(20);
      expect(percentualDoPreco(125, 0.15, precos.justo)).toBe(30);
    });

    it.each([
      [1, 30],
      [1.05, 32.6],
      [1.1, 35],
      [1.25, 41],
    ])("Sugerido com exclusividade ×%s → %s%", (fator, percentual) => {
      expect(percentualDoPreco(125, 0.15, precosCom(fator).sugerido)).toBe(percentual);
    });
  });

  it("pontas: 75% → menos dá 60; −3% → mais dá 0", () => {
    expect(passoDoLucro(75, "menos")).toBe(60);
    expect(passoDoLucro(-3, "mais")).toBe(0);
  });

  it("lucro impossível: taxas + lucro ≥ 100% → precoComLucro devolve null", () => {
    expect(precoComLucro(125, 0.45, 0.55)).toBeNull();
    expect(precoComLucro(125, 0.5, 0.6)).toBeNull();
  });
});

describe("opções de complexidade e exclusividade (cartões)", () => {
  it("sem 'autor' gravado: Simples, Média e Difícil", () => {
    expect(opcoesComplexidade("dificil").map((o) => o.valor)).toEqual([
      "simples",
      "media",
      "dificil",
    ]);
    expect(opcoesComplexidade(null).map((o) => o.valor)).toEqual(["simples", "media", "dificil"]);
    expect(opcoesComplexidade(undefined)).toHaveLength(3);
  });

  it("produto gravado como 'autor': a opção antiga aparece no fim", () => {
    const opcoes = opcoesComplexidade("autor");
    expect(opcoes.map((o) => o.valor)).toEqual(["simples", "media", "dificil", "autor"]);
    expect(opcoes[3]).toEqual({
      valor: "autor",
      rotulo: "Peça de autor",
      descricao: "Opção antiga (+50%). Você pode manter ou escolher outra.",
    });
  });

  it("cada opção traz rótulo e frase", () => {
    expect(opcoesComplexidade("simples")[1]).toEqual({
      valor: "media",
      rotulo: "Média",
      descricao: "Pede atenção em alguns detalhes. Sua hora vale 15% a mais.",
    });
  });

  it("exclusividade: os 4 níveis com os rótulos de sempre", () => {
    expect(Object.keys(TEXTOS_EXCLUSIVIDADE)).toEqual(["regular", "encomenda", "limitada", "unica"]);
    expect(TEXTOS_EXCLUSIVIDADE.unica).toEqual({
      rotulo: "Peça única",
      descricao: "Só existe uma. Preço 25% maior.",
    });
  });

  it("dicas de Outros gastos: formulário cita a ficha; Cálculo rápido, a lista", () => {
    expect(DICAS_OUTROS_GASTOS.pecaFormulario).toContain("ficha de materiais");
    expect(DICAS_OUTROS_GASTOS.pecaCalculoRapido).toContain("lista de materiais");
    expect(DICAS_OUTROS_GASTOS.pecaCalculoRapido).toBe(
      DICAS_OUTROS_GASTOS.pecaFormulario.replace("ficha de materiais", "lista de materiais")
    );
  });
});

describe("calcularPrecoProduto — erros do motor", () => {
  it("ateliê sem horas → ErroPrecificacao (HORAS_INVALIDAS)", () => {
    expect.assertions(2);
    try {
      calcularPrecoProduto(peca, itens, { ...atelie, horas_por_dia: 0 });
    } catch (erro) {
      expect(erro).toBeInstanceOf(ErroPrecificacao);
      expect((erro as ErroPrecificacao).codigo).toBe("HORAS_INVALIDAS");
    }
  });
});

describe("horasPorMes", () => {
  it("20 dias × 8 h = 160 h", () => {
    expect(horasPorMes(20, 8)).toBe(160);
  });
});

describe("validarProduto", () => {
  const valido = {
    nome: "Bolsa",
    tipo: "fisico" as const,
    categoria_id: null,
    nivel_complexidade: "media" as const,
    nivel_exclusividade: "regular" as const,
    tempo_producao: 2,
    embalagem: 0,
    custos_extras: 0,
  };

  it("produto válido → sem erros", () => {
    expect(validarProduto(valido)).toEqual({});
  });

  it("nome só com espaços → erro no nome", () => {
    expect(validarProduto({ ...valido, nome: "   " }).nome).toBeTruthy();
  });

  it("valores negativos → erro em cada campo", () => {
    const erros = validarProduto({
      ...valido,
      tempo_producao: -1,
      embalagem: -0.5,
      custos_extras: -2,
    });
    expect(Object.keys(erros).sort()).toEqual(["custos_extras", "embalagem", "tempo_producao"]);
  });

  it("tipo e níveis inválidos → erro", () => {
    const erros = validarProduto({
      ...valido,
      tipo: "outro" as never,
      nivel_complexidade: "x" as never,
      nivel_exclusividade: "y" as never,
    });
    expect(erros.tipo).toBeTruthy();
    expect(erros.nivel_complexidade).toBeTruthy();
    expect(erros.nivel_exclusividade).toBeTruthy();
  });
});

describe("faltaTempo e precoAbaixoDoMinimo", () => {
  it("faltaTempo", () => {
    expect(faltaTempo({ tempo_producao: 0 })).toBe(true);
    expect(faltaTempo({ tempo_producao: -1 })).toBe(true);
    expect(faltaTempo({ tempo_producao: 0.5 })).toBe(false);
  });

  it("precoAbaixoDoMinimo", () => {
    expect(precoAbaixoDoMinimo(300, 372.31)).toBe(true);
    expect(precoAbaixoDoMinimo(372.31, 372.31)).toBe(false);
    expect(precoAbaixoDoMinimo(400, 372.31)).toBe(false);
  });
});

/* Base da escolha do preço: os três preços do exemplo da metodologia. */
const precosBase = { minimo: 372.31, justo: 440, sugerido: 580.8 };

describe("escolhaInicialPreco", () => {
  it.each([
    [580.8, "sugerido"],
    [440, "justo"],
    [372.31, "minimo"],
  ] as const)("preço gravado %s → %s", (gravado, opcao) => {
    expect(escolhaInicialPreco(gravado, precosBase)).toEqual({ opcao, valorOutro: null });
  });

  it("500 → outro com 500", () => {
    expect(escolhaInicialPreco(500, precosBase)).toEqual({ opcao: "outro", valorOutro: 500 });
  });

  it.each([null, 0])("preço gravado %s → sugerido", (gravado) => {
    expect(escolhaInicialPreco(gravado, precosBase)).toEqual({
      opcao: "sugerido",
      valorOutro: null,
    });
  });

  it("580,8000001 (sobra de ponto flutuante) → sugerido", () => {
    expect(escolhaInicialPreco(580.8000001, precosBase).opcao).toBe("sugerido");
  });

  it("580,81 (um centavo a mais) → outro", () => {
    expect(escolhaInicialPreco(580.81, precosBase)).toEqual({
      opcao: "outro",
      valorOutro: 580.81,
    });
  });

  it("empate justo = sugerido → sugerido", () => {
    const precos = { minimo: 372.31, justo: 440, sugerido: 440 };
    expect(escolhaInicialPreco(440, precos).opcao).toBe("sugerido");
  });

  it("empate mínimo = justo → justo", () => {
    const precos = { minimo: 440, justo: 440, sugerido: 580.8 };
    expect(escolhaInicialPreco(440, precos).opcao).toBe("justo");
  });
});

describe("precoDaEscolha", () => {
  it.each([
    ["minimo", 372.31],
    ["justo", 440],
    ["sugerido", 580.8],
  ] as const)("%s → %s", (opcao, preco) => {
    expect(precoDaEscolha(opcao, precosBase, null)).toBe(preco);
  });

  it("outro com 123,45 → 123,45", () => {
    expect(precoDaEscolha("outro", precosBase, 123.45)).toBe(123.45);
  });

  it("outro vazio → null", () => {
    expect(precoDaEscolha("outro", precosBase, null)).toBeNull();
  });
});

describe("custosMudaram", () => {
  it("sugerido gravado igual ao atual → false", () => {
    expect(custosMudaram({ preco: 440, preco_sugerido: 580.8 }, 580.8)).toBe(false);
  });

  it("sugerido gravado diferente → true", () => {
    expect(custosMudaram({ preco: 440, preco_sugerido: 580.8 }, 600)).toBe(true);
  });

  it("diferença menor que meio centavo → false", () => {
    expect(custosMudaram({ preco: 440, preco_sugerido: 580.8 }, 580.804)).toBe(false);
  });

  it.each([null, 0])("preço gravado %s → false", (preco) => {
    expect(custosMudaram({ preco, preco_sugerido: 580.8 }, 600)).toBe(false);
  });

  it.each([null, 0])("sugerido gravado %s → false", (preco_sugerido) => {
    expect(custosMudaram({ preco: 440, preco_sugerido }, 600)).toBe(false);
  });
});

describe("custoDoItem", () => {
  it("2,5 × 3,20 = 8", () => {
    expect(custoDoItem({ quantidade: 2.5, custo_por_unidade: 3.2 })).toBe(8);
  });

  it("material sem custo (0) dá 0", () => {
    expect(custoDoItem({ quantidade: 300, custo_por_unidade: 0 })).toBe(0);
  });

  it("a soma dos itens é igual ao custo de materiais do motor", () => {
    const fichas = [
      itens,
      [
        { quantidade: 2.5, custo_por_unidade: 3.2 },
        { quantidade: 150, custo_por_unidade: 0.08 },
        { quantidade: 1, custo_por_unidade: 12.9 },
      ],
      [{ quantidade: 230, custo_por_unidade: 0.543478 }],
    ];

    for (const ficha of fichas) {
      const soma = ficha.reduce((total, item) => total + custoDoItem(item), 0);
      const motor = calcularPrecoProduto(peca, ficha, atelie).custo.custoMateriais;
      expect(centavos(soma)).toBe(motor);
    }
  });
});

describe("fichaTemMaterialSemCusto", () => {
  it("true quando algum item está sem custo", () => {
    expect(fichaTemMaterialSemCusto([{ semCusto: false }, { semCusto: true }])).toBe(true);
  });

  it("false quando todos têm custo ou a ficha está vazia", () => {
    expect(fichaTemMaterialSemCusto([{ semCusto: false }, { semCusto: false }])).toBe(false);
    expect(fichaTemMaterialSemCusto([])).toBe(false);
  });
});

describe("custoParaCalculo (mesma regra da ficha técnica)", () => {
  it.each([
    [2.5, 2.5, false],
    ["2.50", 2.5, false],
    [0.001, 0.001, false],
    [null, 0, true],
    [undefined, 0, true],
    [0, 0, true],
    [-1, 0, true],
    ["abc", 0, true],
  ] as const)("%s → custo %s, sem custo %s", (valor, custo, semCusto) => {
    expect(custoParaCalculo(valor)).toEqual({ custo, semCusto });
  });
});

describe("Cálculo rápido", () => {
  const materiais = [
    { id: 3, nome: "Zíper", custo_por_unidade: 3, ativo: true },
    { id: 1, nome: "alça de couro", custo_por_unidade: "12.90", ativo: null },
    { id: 2, nome: "Barbante", custo_por_unidade: 0.12, ativo: false },
    { id: 4, nome: "Botão", custo_por_unidade: null, ativo: true },
  ];

  it("materiaisParaCalculo: só os ativos, por nome, sem mudar a lista recebida", () => {
    const antes = materiais.map((m) => m.nome);
    const lista = materiaisParaCalculo(materiais);

    expect(lista.map((m) => m.nome)).toEqual(["alça de couro", "Botão", "Zíper"]);
    expect(materiais.map((m) => m.nome)).toEqual(antes);
  });

  it("adicionarLinhaCalculo: material novo entra no fim", () => {
    const linhas = [{ materialId: "3", quantidade: 1 }];
    const r = adicionarLinhaCalculo(linhas, "1", 2);

    expect(r).toEqual({
      linhas: [
        { materialId: "3", quantidade: 1 },
        { materialId: "1", quantidade: 2 },
      ],
      somou: false,
    });
    expect(linhas).toEqual([{ materialId: "3", quantidade: 1 }]);
  });

  it("adicionarLinhaCalculo: material repetido soma a quantidade (0,1 + 0,2 = 0,3)", () => {
    const linhas = [
      { materialId: "1", quantidade: 0.1 },
      { materialId: "3", quantidade: 1 },
    ];
    const r = adicionarLinhaCalculo(linhas, "1", 0.2);

    expect(r.somou).toBe(true);
    expect(r.linhas).toEqual([
      { materialId: "1", quantidade: 0.3 },
      { materialId: "3", quantidade: 1 },
    ]);
    expect(linhas[0].quantidade).toBe(0.1);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    "adicionarLinhaCalculo: quantidade %s → erro",
    (quantidade) => {
      expect(() => adicionarLinhaCalculo([], "1", quantidade)).toThrow(RangeError);
    }
  );

  it("itensDoCalculoRapido: custo como texto, sem custo e material inexistente", () => {
    const r = itensDoCalculoRapido(
      [
        { materialId: "1", quantidade: 2 },
        { materialId: "4", quantidade: 5 },
        { materialId: "99", quantidade: 1 },
      ],
      materiais
    );

    expect(r).toEqual({
      itens: [
        { quantidade: 2, custo_por_unidade: 12.9 },
        { quantidade: 5, custo_por_unidade: 0 },
      ],
      temSemCusto: true,
    });
  });

  it("itensDoCalculoRapido: todos com custo → temSemCusto false", () => {
    const r = itensDoCalculoRapido([{ materialId: "3", quantidade: 2 }], materiais);
    expect(r.temSemCusto).toBe(false);
  });

  it("ponta a ponta: mesmo resultado da ficha técnica equivalente (custo 242)", () => {
    const cadastro = [
      { id: 10, nome: "Fio", custo_por_unidade: "0.12", ativo: true },
      { id: 11, nome: "Argola", custo_por_unidade: 3, ativo: true },
    ];
    const { itens: doRapido } = itensDoCalculoRapido(
      [
        { materialId: "10", quantidade: 300 },
        { materialId: "11", quantidade: 2 },
      ],
      cadastro
    );

    /* Produto montado na tela, sem id. */
    const montado: ProdutoParaPreco = { ...peca };
    const rapido = calcularPrecoProduto(montado, doRapido, atelie);
    const ficha = calcularPrecoProduto(peca, itens, atelie);

    expect(rapido).toEqual(ficha);
    expect(rapido.custo.custoTotal).toBe(242);
  });
});

describe("filtrarProdutos", () => {
  const lista = [
    { nome: "Bolsa Náutica", categoria_id: 1, tipo: "fisico" as const, ativo: true },
    { nome: "Carteira", categoria_id: 2, tipo: "fisico" as const, ativo: true },
    { nome: "Aula de crochê", categoria_id: null, tipo: "aula" as const, ativo: true },
    { nome: "Bolsa antiga", categoria_id: 1, tipo: "fisico" as const, ativo: false },
  ];

  const semFiltro: FiltrosProdutos = {
    busca: "",
    categoria: "",
    tipo: "",
    mostrarArquivados: false,
  };

  const nomes = (filtros: Partial<FiltrosProdutos>) =>
    filtrarProdutos(lista, { ...semFiltro, ...filtros }).map((p) => p.nome);

  it("sem filtro: só os ativos, na ordem recebida", () => {
    expect(nomes({})).toEqual(["Bolsa Náutica", "Carteira", "Aula de crochê"]);
  });

  it("mostra os arquivados quando pedido", () => {
    expect(nomes({ mostrarArquivados: true })).toContain("Bolsa antiga");
  });

  it("busca ignora acento e maiúscula", () => {
    expect(nomes({ busca: "NAUTICA" })).toEqual(["Bolsa Náutica"]);
    expect(nomes({ busca: "croche" })).toEqual(["Aula de crochê"]);
  });

  it("filtro 'Sem categoria'", () => {
    expect(nomes({ categoria: SEM_CATEGORIA })).toEqual(["Aula de crochê"]);
  });

  it("filtro por categoria (id)", () => {
    expect(nomes({ categoria: "2" })).toEqual(["Carteira"]);
  });

  it("filtro por tipo", () => {
    expect(nomes({ tipo: "aula" })).toEqual(["Aula de crochê"]);
    expect(nomes({ tipo: "fisico" })).toEqual(["Bolsa Náutica", "Carteira"]);
  });

  it("filtros combinados", () => {
    expect(nomes({ busca: "bolsa", categoria: "1", tipo: "fisico" })).toEqual(["Bolsa Náutica"]);
    expect(
      nomes({ busca: "bolsa", categoria: "1", tipo: "fisico", mostrarArquivados: true })
    ).toEqual(["Bolsa Náutica", "Bolsa antiga"]);
    expect(nomes({ busca: "bolsa", tipo: "aula" })).toEqual([]);
  });
});

describe("compatibilidade com as colunas antigas", () => {
  it.each([
    ["simples", 1],
    ["media", 2],
    ["dificil", 3],
    ["autor", 4],
  ] as const)("complexidade %s → %s", (nivel, antigo) => {
    expect(complexidadeAntiga(nivel)).toBe(antigo);
  });

  it.each([
    ["regular", 1],
    ["encomenda", 2],
    ["limitada", 3],
    ["unica", 4],
  ] as const)("exclusividade %s → %s", (nivel, antigo) => {
    expect(exclusividadeAntiga(nivel)).toBe(antigo);
  });

  it("custoTotalItemCompat = quantidade × custo por unidade", () => {
    expect(custoTotalItemCompat(300, 0.12)).toBeCloseTo(36);
    expect(custoTotalItemCompat(2, 3)).toBe(6);
    expect(custoTotalItemCompat(1, Number.POSITIVE_INFINITY)).toBe(0);
  });
});
