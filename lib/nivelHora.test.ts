import { describe, expect, it } from "vitest";

import { ErroPrecificacao } from "./precificacao";
import {
  calcularValorHoraNivel,
  faixaDoNivel,
  metaDoNivel,
  nivelHoraPorPontos,
  nivelHoraValido,
  proximoNivel,
  SALARIO_MINIMO_HORA,
  TABELA_NIVEIS_HORA,
  valorDoNivel,
} from "./nivelHora";

const INVALIDOS = [0, 21, 1.5, Number.NaN, Number.POSITIVE_INFINITY];

describe("valorDoNivel (tabela completa)", () => {
  it.each([
    [1, 7.37],
    [2, 8.44],
    [3, 9.66],
    [4, 11.06],
    [5, 12.67],
    [6, 14.5],
    [7, 16.61],
    [8, 19.02],
    [9, 21.77],
    [10, 24.93],
    [11, 28.54],
    [12, 32.68],
    [13, 37.42],
    [14, 42.85],
    [15, 49.06],
    [16, 56.18],
    [17, 64.32],
    [18, 73.65],
    [19, 84.33],
    [20, 96.55],
  ])("nível %s → R$ %s", (nivel, valor) => {
    expect(valorDoNivel(nivel)).toBe(valor);
  });

  it("nível 1 nunca fica abaixo do salário mínimo por hora", () => {
    expect(valorDoNivel(1)).toBeGreaterThanOrEqual(SALARIO_MINIMO_HORA);
  });

  it.each(INVALIDOS)("nível inválido %s → RangeError", (nivel) => {
    expect(() => valorDoNivel(nivel)).toThrow(RangeError);
  });
});

describe("TABELA_NIVEIS_HORA", () => {
  it("tem os 20 níveis, do 1 ao 20, com o valor de valorDoNivel", () => {
    expect(TABELA_NIVEIS_HORA).toHaveLength(20);
    TABELA_NIVEIS_HORA.forEach((item, i) => {
      expect(item.nivel).toBe(i + 1);
      expect(item.valor).toBe(valorDoNivel(i + 1));
    });
  });

  it("é sempre crescente", () => {
    for (let i = 1; i < TABELA_NIVEIS_HORA.length; i++) {
      expect(TABELA_NIVEIS_HORA[i].valor).toBeGreaterThan(TABELA_NIVEIS_HORA[i - 1].valor);
    }
  });
});

describe("nivelHoraValido", () => {
  it.each([1, 10, 20])("%s é válido", (nivel) => {
    expect(nivelHoraValido(nivel)).toBe(true);
  });

  it.each(INVALIDOS)("%s não é válido", (nivel) => {
    expect(nivelHoraValido(nivel)).toBe(false);
  });
});

describe("faixaDoNivel (bordas)", () => {
  it.each([
    [1, "comecando"],
    [5, "comecando"],
    [6, "regional"],
    [10, "regional"],
    [11, "reconhecida"],
    [15, "reconhecida"],
    [16, "referencia"],
    [20, "referencia"],
  ])("nível %s → %s", (nivel, faixa) => {
    expect(faixaDoNivel(nivel)).toBe(faixa);
  });

  it.each(INVALIDOS)("nível inválido %s → RangeError", (nivel) => {
    expect(() => faixaDoNivel(nivel)).toThrow(RangeError);
  });
});

describe("nivelHoraPorPontos", () => {
  it.each([
    [0, 1],
    [1, 2],
    [8, 11],
    [14, 19],
    [15, 20],
  ])("%s pontos → nível %s", (pontos, nivel) => {
    expect(nivelHoraPorPontos(pontos)).toBe(nivel);
  });

  it("nunca diminui de 0 a 15 pontos", () => {
    for (let p = 1; p <= 15; p++) {
      expect(nivelHoraPorPontos(p)).toBeGreaterThanOrEqual(nivelHoraPorPontos(p - 1));
    }
  });

  it.each([-1, 16, 2.5, Number.NaN])("%s pontos → RangeError", (pontos) => {
    expect(() => nivelHoraPorPontos(pontos)).toThrow(RangeError);
  });
});

/** Confere que a função lança ErroPrecificacao com o código esperado. */
function esperarErroMotor(fn: () => unknown, codigo: string) {
  expect.assertions(2);
  try {
    fn();
  } catch (erro) {
    expect(erro).toBeInstanceOf(ErroPrecificacao);
    expect((erro as ErroPrecificacao).codigo).toBe(codigo);
  }
}

describe("calcularValorHoraNivel", () => {
  it("nível 10, despesas 320, 160 h → 24,93 + 2,00 = 26,93", () => {
    expect(
      calcularValorHoraNivel({ nivel: 10, custosFixosMensais: 320, horasPorMes: 160 })
    ).toBe(26.93);
  });

  it("nível 1, despesas 0 → 7,37 (só o valor do nível)", () => {
    expect(calcularValorHoraNivel({ nivel: 1, custosFixosMensais: 0, horasPorMes: 160 })).toBe(
      7.37
    );
  });

  it("horas 0 → HORAS_INVALIDAS", () => {
    esperarErroMotor(
      () => calcularValorHoraNivel({ nivel: 10, custosFixosMensais: 320, horasPorMes: 0 }),
      "HORAS_INVALIDAS"
    );
  });

  it("despesas −1 → VALOR_NEGATIVO", () => {
    esperarErroMotor(
      () => calcularValorHoraNivel({ nivel: 10, custosFixosMensais: -1, horasPorMes: 160 }),
      "VALOR_NEGATIVO"
    );
  });

  it.each(INVALIDOS)("nível inválido %s → RangeError", (nivel) => {
    expect(() =>
      calcularValorHoraNivel({ nivel, custosFixosMensais: 0, horasPorMes: 160 })
    ).toThrow(RangeError);
  });
});

describe("metaDoNivel", () => {
  it("nível 10, 160 h → 24,93 × 160 = 3.988,80", () => {
    expect(metaDoNivel(10, 160)).toBe(3988.8);
  });

  it("horas 0 → HORAS_INVALIDAS", () => {
    esperarErroMotor(() => metaDoNivel(10, 0), "HORAS_INVALIDAS");
  });

  it.each(INVALIDOS)("nível inválido %s → RangeError", (nivel) => {
    expect(() => metaDoNivel(nivel, 160)).toThrow(RangeError);
  });
});

describe("proximoNivel", () => {
  it("nível 1 → nível 2, R$ 8,44", () => {
    expect(proximoNivel(1)).toEqual({ nivel: 2, valor: 8.44 });
  });

  it("nível 20 → null (não há próximo)", () => {
    expect(proximoNivel(20)).toBeNull();
  });

  it.each(INVALIDOS)("nível inválido %s → RangeError", (nivel) => {
    expect(() => proximoNivel(nivel)).toThrow(RangeError);
  });
});
