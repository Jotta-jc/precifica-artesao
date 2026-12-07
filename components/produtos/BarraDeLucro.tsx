"use client";

import type { KeyboardEvent } from "react";

import { formatarMoeda } from "@/lib/formatar";
import { LUCRO_MAXIMO_BARRA, passoDoLucro, posicaoNaBarra, textoPercentual } from "@/lib/produtos";

/* Barra "Escolha o seu lucro" (Etapa A2e), no painel de preço.
   Controlada e sem estado próprio: só desenha o que o painel calculou e
   avisa o lucro escolhido (inteiro de 0 a 60) por aoMudar. Quem calcula o
   preço e grava é o painel; "Salvar preço" continua o único que salva. */

/** Largura do polegar (28px): as marcas ficam alinhadas ao centro dele. */
const POLEGAR = 28;

interface BarraDeLucroProps {
  /** Lucro do preço escolhido, em % (pode passar de 0–60); null = nenhum preço. */
  percentual: number | null;
  /** Lucro mínimo e ideal do ateliê, em percentual (20 = 20%). */
  lucroMinimo: number;
  lucroIdeal: number;
  /** Preço que vai com esse lucro; null = sem preço. */
  preco: number | null;
  /** Lucro em reais (o mesmo do quadro "Para onde vai o dinheiro"). */
  lucroEmReais: number | null;
  /** Peça física (true) ou aula (false): muda os textos. */
  fisico: boolean;
  /** O último lucro pedido não é possível com essas taxas. */
  impossivel: boolean;
  aoMudar: (lucroInteiro: number) => void;
}

/** Posição de um valor sobre a barra, contando a largura do polegar. */
function posicao(valor: number): string {
  return `calc(${POLEGAR / 2}px + (100% - ${POLEGAR}px) * ${valor / LUCRO_MAXIMO_BARRA})`;
}

export function BarraDeLucro({
  percentual,
  lucroMinimo,
  lucroIdeal,
  preco,
  lucroEmReais,
  fisico,
  impossivel,
  aoMudar,
}: BarraDeLucroProps) {
  /* Sem preço, o polegar fica no lucro ideal e os passos partem dele. */
  const base = percentual ?? lucroIdeal;
  const valorNaBarra = posicaoNaBarra(base);

  const textoValor =
    percentual === null
      ? "Lucro ainda não escolhido"
      : preco === null
        ? `${textoPercentual(percentual)} de lucro`
        : `${textoPercentual(percentual)} de lucro, preço ${formatarMoeda(preco)}`;

  const marcas = [
    { chave: "minimo", texto: "Mínimo", valor: lucroMinimo, emCima: false },
    { chave: "ideal", texto: "Ideal", valor: lucroIdeal, emCima: true },
  ].filter((m) => m.valor >= 0 && m.valor <= LUCRO_MAXIMO_BARRA);

  /* Setas: andam 1 a partir do valor real (ex.: 32,6 → 33 ou 32).
     Home e End ficam com o navegador (0 e 60). */
  function aoTeclar(e: KeyboardEvent<HTMLInputElement>) {
    let direcao: "mais" | "menos" | null = null;
    if (e.key === "ArrowUp" || e.key === "ArrowRight") direcao = "mais";
    if (e.key === "ArrowDown" || e.key === "ArrowLeft") direcao = "menos";
    if (direcao === null) return;

    e.preventDefault();
    aoMudar(passoDoLucro(base, direcao));
  }

  const classeBotaoPasso =
    "inline-flex min-h-12 min-w-16 shrink-0 items-center justify-center rounded-2xl border-2 border-destaque bg-cartao px-3 text-lg font-bold text-destaque hover:bg-destaque-suave focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-destaque focus-visible:ring-offset-2 focus-visible:ring-offset-fundo disabled:cursor-not-allowed disabled:opacity-60";

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-borda bg-cartao p-4">
      <div className="flex flex-col gap-1">
        <label htmlFor="preco-lucro" className="text-xl font-bold text-texto">
          Escolha o seu lucro
        </label>
        <p id="preco-lucro-dica" className="text-lg text-texto-suave">
          Ao mexer na barra, o preço passa para Outro valor.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          className={classeBotaoPasso}
          onClick={() => aoMudar(passoDoLucro(base, "menos"))}
          disabled={base <= 0}
          aria-label="Diminuir o lucro em 1%"
        >
          − 1%
        </button>

        {/* Espaço em cima (Ideal) e embaixo (Mínimo) para as marcas não se cobrirem. */}
        <div className="relative min-w-0 flex-1 py-8">
          <input
            id="preco-lucro"
            type="range"
            min={0}
            max={LUCRO_MAXIMO_BARRA}
            step={1}
            value={valorNaBarra}
            onChange={(e) => aoMudar(posicaoNaBarra(Number(e.target.value)))}
            onKeyDown={aoTeclar}
            aria-valuetext={textoValor}
            aria-describedby="preco-lucro-dica"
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
          onClick={() => aoMudar(passoDoLucro(base, "mais"))}
          disabled={base >= LUCRO_MAXIMO_BARRA}
          aria-label="Aumentar o lucro em 1%"
        >
          + 1%
        </button>
      </div>

      {percentual === null ? (
        <p className="text-lg text-texto">Arraste ou use os botões para escolher o lucro.</p>
      ) : (
        <div className="flex flex-col gap-1 text-lg text-texto">
          <p>
            {fisico ? "Seu lucro nesta peça: " : "Seu lucro nesta aula: "}
            <strong>
              {textoPercentual(percentual)}
              {lucroEmReais !== null && ` (${formatarMoeda(lucroEmReais)})`}
            </strong>
          </p>
          {preco !== null && (
            <p>
              {fisico ? "Preço da peça: " : "Preço da aula: "}
              <strong className="text-destaque-escuro">{formatarMoeda(preco)}</strong>
            </p>
          )}
        </div>
      )}

      {impossivel && (
        <p
          role="alert"
          className="rounded-2xl bg-aviso-fundo p-4 text-lg font-bold text-aviso-texto"
        >
          Esse lucro não é possível com essas taxas.
        </p>
      )}
    </div>
  );
}
