/* Níveis do valor da hora (Etapa V). Funções puras: sem banco e sem React.
   O valor da hora de cada nível parte do salário mínimo por hora e sobe
   14,5% a cada nível, do 1 ao 20. */

/* Caminho relativo de propósito: o Vitest roda sem o atalho "@/". */
import { centavos, ErroPrecificacao, type NivelMarca } from "./precificacao";

// ---------------------------------------------------------------------
// Constantes
// ---------------------------------------------------------------------

/** Salário mínimo 2026 (R$ 1.621) ÷ 220 h. Trocar todo ano. */
export const SALARIO_MINIMO_HORA = 7.37;

/** Quanto o valor da hora sobe de um nível para o seguinte (0,145 = 14,5%). */
export const AUMENTO_POR_NIVEL = 0.145;

export const NIVEL_HORA_MINIMO = 1;
export const NIVEL_HORA_MAXIMO = 20;

// ---------------------------------------------------------------------
// Validação
// ---------------------------------------------------------------------

/** Nível válido: número inteiro de 1 a 20. */
export function nivelHoraValido(nivel: number): boolean {
  return Number.isInteger(nivel) && nivel >= NIVEL_HORA_MINIMO && nivel <= NIVEL_HORA_MAXIMO;
}

/** Proteção: nível fora de 1 a 20 (ou não inteiro) → RangeError. */
function exigirNivel(nivel: number): void {
  if (!nivelHoraValido(nivel)) {
    throw new RangeError("O nível vai de 1 a 20.");
  }
}

// ---------------------------------------------------------------------
// Valor da hora de cada nível
// ---------------------------------------------------------------------

/**
 * Valor da hora do nível, em reais: salário mínimo por hora × 1,145 elevado
 * a (nível − 1). Arredonda só o resultado final (não acumula arredondamentos
 * de um nível para o outro).
 */
export function valorDoNivel(nivel: number): number {
  exigirNivel(nivel);
  return centavos(SALARIO_MINIMO_HORA * (1 + AUMENTO_POR_NIVEL) ** (nivel - 1));
}

/** Como o valor da hora é calculado: pelo nível (padrão) ou pela meta (manual). */
export type ModoHora = "nivel" | "manual";

/** Horas do mês precisam ser mais que zero (mesmo erro do motor). */
function exigirHoras(horasPorMes: number): void {
  if (!Number.isFinite(horasPorMes) || horasPorMes <= 0) {
    throw new ErroPrecificacao("HORAS_INVALIDAS");
  }
}

/**
 * Valor da hora no modo "nivel": valor do nível + despesas fixas ÷ horas do
 * mês, em centavos. Horas ≤ 0 → HORAS_INVALIDAS; despesas negativas →
 * VALOR_NEGATIVO (ErroPrecificacao, mesmas mensagens do motor); nível
 * inválido → RangeError.
 */
export function calcularValorHoraNivel(entrada: {
  nivel: number;
  custosFixosMensais: number;
  horasPorMes: number;
}): number {
  const { nivel, custosFixosMensais, horasPorMes } = entrada;

  exigirHoras(horasPorMes);
  if (!Number.isFinite(custosFixosMensais) || custosFixosMensais < 0) {
    throw new ErroPrecificacao("VALOR_NEGATIVO");
  }

  return centavos(valorDoNivel(nivel) + custosFixosMensais / horasPorMes);
}

/**
 * Meta do mês no modo "nivel" (o salário do mês): valor do nível × horas do
 * mês, em centavos. Horas ≤ 0 → HORAS_INVALIDAS; nível inválido → RangeError.
 */
export function metaDoNivel(nivel: number, horasPorMes: number): number {
  exigirHoras(horasPorMes);
  return centavos(valorDoNivel(nivel) * horasPorMes);
}

/** Os 20 níveis com o valor da hora de cada um, do 1 ao 20. */
export const TABELA_NIVEIS_HORA: readonly { readonly nivel: number; readonly valor: number }[] =
  Object.freeze(
    Array.from({ length: NIVEL_HORA_MAXIMO }, (_, i) => {
      const nivel = i + 1;
      return Object.freeze({ nivel, valor: valorDoNivel(nivel) });
    })
  );

// ---------------------------------------------------------------------
// Faixas, pontos e próximo nível
// ---------------------------------------------------------------------

/**
 * Faixa do nível, com os nomes de marca de sempre (rótulos em ROTULOS_MARCA):
 * 1–5 Começando; 6–10 Conhecida na região; 11–15 Reconhecida; 16–20 Referência.
 */
export function faixaDoNivel(nivel: number): NivelMarca {
  exigirNivel(nivel);
  if (nivel <= 5) return "comecando";
  if (nivel <= 10) return "regional";
  if (nivel <= 15) return "reconhecida";
  return "referencia";
}

/** Pontos do termômetro (0 a 15) → nível de 1 a 20: 1 + arredondar(pontos × 19 ÷ 15). */
export function nivelHoraPorPontos(pontos: number): number {
  if (!Number.isInteger(pontos) || pontos < 0 || pontos > 15) {
    throw new RangeError("Os pontos vão de 0 a 15 (número inteiro).");
  }
  return 1 + Math.round((pontos * 19) / 15);
}

/** O nível seguinte e o valor da hora dele; no nível 20, null (não há próximo). */
export function proximoNivel(nivel: number): { nivel: number; valor: number } | null {
  exigirNivel(nivel);
  if (nivel === NIVEL_HORA_MAXIMO) return null;
  return { nivel: nivel + 1, valor: valorDoNivel(nivel + 1) };
}
