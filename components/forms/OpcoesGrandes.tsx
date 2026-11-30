"use client";

import { useId } from "react";

/* Botões de opção grandes (radio dentro de um cartão), com as mesmas classes
   do Tipo em FormularioProduto. Usado no Cálculo rápido, no termômetro e no
   cartão "Na vitrine" do produto; o Tipo e o painel de preço ainda têm a
   cópia própria (pendência).
   - valor null: nenhum cartão marcado;
   - erro: aparece abaixo dos cartões;
   - dica e erro ficam ligados aos radios por aria-describedby;
   - colunas: 2 (padrão) ou 3 (1 no celular, 2 a partir de sm, 3 a partir de lg). */

export interface OpcaoGrande<T extends string> {
  valor: T;
  rotulo: string;
  descricao?: string;
}

interface OpcoesGrandesProps<T extends string> {
  legenda: string;
  /** Frase curta abaixo da legenda (opcional). */
  dica?: string;
  /** Nome do grupo de radios (um por tela). */
  name: string;
  opcoes: OpcaoGrande<T>[];
  /** null = nenhum cartão marcado. */
  valor: T | null;
  aoMudar: (valor: T) => void;
  /** id do primeiro radio (para levar o foco até o grupo). */
  id?: string;
  /** Mensagem de erro abaixo dos cartões (opcional). */
  erro?: string;
  /** Quantas colunas a partir de telas maiores: 2 (padrão) ou 3. */
  colunas?: 2 | 3;
}

export function OpcoesGrandes<T extends string>({
  legenda,
  dica,
  name,
  opcoes,
  valor,
  aoMudar,
  id,
  erro,
  colunas = 2,
}: OpcoesGrandesProps<T>) {
  const gerado = useId();
  const base = id ?? gerado;
  const idDica = `${base}-dica`;
  const idErro = `${base}-erro`;
  const descritoPor =
    [dica ? idDica : null, erro ? idErro : null].filter(Boolean).join(" ") || undefined;

  const classeGrade =
    colunas === 3 ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-3" : "grid gap-3 sm:grid-cols-2";

  return (
    <fieldset>
      <legend className="mb-2 text-lg font-bold text-texto">{legenda}</legend>
      {dica && (
        <p id={idDica} className="mb-3 text-base text-texto-suave">
          {dica}
        </p>
      )}
      <div className={classeGrade}>
        {opcoes.map((opcao, indice) => {
          const escolhido = valor !== null && valor === opcao.valor;

          return (
            <label
              key={opcao.valor}
              className={`flex min-h-[88px] cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 focus-within:ring-[3px] focus-within:ring-destaque ${
                escolhido
                  ? "border-destaque bg-destaque-suave"
                  : "border-borda-campo bg-cartao hover:bg-fundo"
              }`}
            >
              <input
                id={indice === 0 ? id : undefined}
                type="radio"
                name={name}
                value={opcao.valor}
                checked={escolhido}
                onChange={() => aoMudar(opcao.valor)}
                /* Sem aria-invalid: o ARIA não o aceita em radio. O erro chega
                   ao leitor de tela pelo aria-describedby. */
                aria-describedby={descritoPor}
                className="mt-1 h-6 w-6 shrink-0 accent-destaque focus:outline-none"
              />
              <span className="flex flex-col gap-1">
                <span className="text-lg font-bold text-texto">{opcao.rotulo}</span>
                {opcao.descricao && (
                  <span className="text-base text-texto-suave">{opcao.descricao}</span>
                )}
              </span>
            </label>
          );
        })}
      </div>
      {erro && (
        <p id={idErro} className="mt-2 text-base font-bold text-perigo">
          {erro}
        </p>
      )}
    </fieldset>
  );
}
