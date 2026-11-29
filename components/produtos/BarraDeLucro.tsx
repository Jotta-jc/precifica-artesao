"use client";

import { useState } from "react";

import { formatarMoeda } from "@/lib/formatar";
import { centavos } from "@/lib/precificacao";
import { precoComLucro } from "@/lib/produtos";

/* Barra "Arraste e veja: lucro x preço" (feita na A1; reservada para a página do produto, A2).
   Só simula: não salva nada e não entra no formulário. O preço vem de
   precoComLucro (a mesma conta do preço justo do motor). */

const LUCRO_MAXIMO = 60;
const LUCRO_PADRAO = 20;
/** Largura do polegar (28px): as marcas ficam alinhadas ao centro dele. */
const POLEGAR = 28;

interface BarraDeLucroProps {
  /** Custo da peça do exemplo, em reais. */
  custo: number;
  /** Taxas de venda em fração (0,15 = 15%). */
  taxasVenda: number;
  /** Lucro mínimo e ideal DIGITADOS, em percentual (20 = 20%); null = vazio. */
  lucroMinimo: number | null;
  lucroIdeal: number | null;
}

/** Inteiro de 0 a 60 (a barra anda de 1 em 1). */
function naBarra(valor: number): number {
  return Math.min(LUCRO_MAXIMO, Math.max(0, Math.round(valor)));
}

/** Posição de um valor sobre a barra, contando a largura do polegar. */
function posicao(valor: number): string {
  return `calc(${POLEGAR / 2}px + (100% - ${POLEGAR}px) * ${valor / LUCRO_MAXIMO})`;
}

export function BarraDeLucro({ custo, taxasVenda, lucroMinimo, lucroIdeal }: BarraDeLucroProps) {
  /* null = a pessoa ainda não mexeu: a barra acompanha o lucro mínimo digitado. */
  const [escolhido, setEscolhido] = useState<number | null>(null);
  const lucro = escolhido ?? naBarra(lucroMinimo ?? LUCRO_PADRAO);

  const preco = precoComLucro(custo, taxasVenda, lucro / 100);
  const lucroEmReais = preco === null ? null : centavos((preco * lucro) / 100);

  const textoValor =
    preco === null
      ? `${lucro}% de lucro, não é possível com essas taxas`
      : `${lucro}% de lucro, preço ${formatarMoeda(preco)}`;

  const marcas = [
    { chave: "minimo", texto: "Mínimo", valor: lucroMinimo, emCima: false },
    { chave: "ideal", texto: "Ideal", valor: lucroIdeal, emCima: true },
  ].filter(
    (m): m is { chave: string; texto: string; valor: number; emCima: boolean } =>
      m.valor !== null && m.valor >= 0 && m.valor <= LUCRO_MAXIMO
  );

  const classeBotaoPasso =
    "inline-flex min-h-12 min-w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-destaque bg-cartao px-3 text-lg font-bold text-destaque hover:bg-destaque-suave focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-destaque focus-visible:ring-offset-2 focus-visible:ring-offset-fundo disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-borda bg-cartao p-4">
      <label htmlFor="simular-lucro" className="text-xl font-bold text-texto">
        Arraste e veja: lucro x preço
      </label>

      <div className="flex items-center gap-3">
        <button
          type="button"
          className={classeBotaoPasso}
          onClick={() => setEscolhido(naBarra(lucro - 1))}
          disabled={lucro <= 0}
          aria-label="Diminuir o lucro em 1%"
        >
          − 1%
        </button>

        {/* Espaço em cima (Ideal) e embaixo (Mínimo) para as marcas não se cobrirem. */}
        <div className="relative min-w-0 flex-1 py-8">
          <input
            id="simular-lucro"
            type="range"
            min={0}
            max={LUCRO_MAXIMO}
            step={1}
            value={lucro}
            onChange={(e) => setEscolhido(naBarra(Number(e.target.value)))}
            aria-valuetext={textoValor}
            className="block h-3 w-full cursor-pointer appearance-none rounded-full bg-borda focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-destaque focus-visible:ring-offset-4 focus-visible:ring-offset-cartao [&::-moz-range-thumb]:h-7 [&::-moz-range-thumb]:w-7 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-destaque [&::-moz-range-thumb]:shadow [&::-moz-range-track]:h-3 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-borda [&::-webkit-slider-thumb]:h-7 [&::-webkit-slider-thumb]:w-7 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-destaque [&::-webkit-slider-thumb]:shadow"
          />

          {marcas.map((m) => (
            <span
              key={m.chave}
              aria-hidden="true"
              className={`pointer-events-none absolute flex -translate-x-1/2 items-center text-base font-bold whitespace-nowrap text-destaque-escuro ${
                m.emCima ? "top-0 flex-col" : "bottom-0 flex-col-reverse"
              }`}
              style={{ left: posicao(m.valor) }}
            >
              <span>{m.texto}</span>
              <span className="h-2 w-0.5 bg-destaque-escuro" />
            </span>
          ))}
        </div>

        <button
          type="button"
          className={classeBotaoPasso}
          onClick={() => setEscolhido(naBarra(lucro + 1))}
          disabled={lucro >= LUCRO_MAXIMO}
          aria-label="Aumentar o lucro em 1%"
        >
          + 1%
        </button>
      </div>

      {preco === null || lucroEmReais === null ? (
        <p className="rounded-2xl bg-aviso-fundo p-4 text-lg font-bold text-aviso-texto">
          Lucro: {lucro}%. Esse lucro não é possível com essas taxas.
        </p>
      ) : (
        <dl className="grid gap-3 text-lg sm:grid-cols-3">
          <div className="flex flex-col">
            <dt className="text-texto-suave">Lucro:</dt>
            <dd className="text-2xl font-bold text-texto">{lucro}%</dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-texto-suave">Preço da peça:</dt>
            <dd className="text-2xl font-bold text-destaque-escuro">{formatarMoeda(preco)}</dd>
          </div>
          <div className="flex flex-col">
            <dt className="text-texto-suave">Seu lucro nesta peça:</dt>
            <dd className="text-2xl font-bold text-texto">{formatarMoeda(lucroEmReais)}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}
