import { formatarMoeda, formatarNumero } from "@/lib/formatar";
import type { DivisaoDoPreco } from "@/lib/produtos";

/* Para onde vai o dinheiro de um preço (Etapa A1). Sem "use client": só
   desenha as partes que divisaoDoPreco (lib/produtos.ts) já calculou.
   A lista é a informação principal; a barra é só um desenho (aria-hidden). */

interface ParaOndeVaiODinheiroProps {
  partes: DivisaoDoPreco;
  preco: number;
  titulo?: string;
}

interface Linha {
  chave: string;
  rotulo: string;
  valor: number;
  /** Classe de fundo (token do kit) da cor da parte na barra e na bolinha. */
  cor: string;
}

/** "30%" (sem casas; partes pequenas mostram "0%"). */
function percentual(valor: number, preco: number): string {
  return `${formatarNumero((valor / preco) * 100, 0)}%`;
}

export function ParaOndeVaiODinheiro({ partes, preco, titulo }: ParaOndeVaiODinheiroProps) {
  const prejuizo = partes.lucro < 0;

  const linhas: Linha[] = [
    { chave: "materiais", rotulo: "Material", valor: partes.materiais, cor: "bg-aviso-texto" },
    ...(partes.embalagem > 0
      ? [{ chave: "embalagem", rotulo: "Embalagem", valor: partes.embalagem, cor: "bg-aviso-fundo" }]
      : []),
    ...(partes.extras > 0
      ? [{ chave: "extras", rotulo: "Outros gastos", valor: partes.extras, cor: "bg-borda-campo" }]
      : []),
    { chave: "salario", rotulo: "Seu salário", valor: partes.salario, cor: "bg-destaque" },
    ...(partes.adicionalComplexidade > 0
      ? [
          {
            chave: "adicional",
            rotulo: "Adicional pela dificuldade",
            valor: partes.adicionalComplexidade,
            cor: "bg-destaque-escuro",
          },
        ]
      : []),
    {
      chave: "despesas",
      rotulo: "Despesas fixas (o pedacinho desta peça)",
      valor: partes.despesasFixas,
      cor: "bg-texto-suave",
    },
    {
      chave: "taxas",
      rotulo: "Taxas (maquininha, site, imposto)",
      valor: partes.taxas,
      cor: "bg-borda",
    },
  ];

  /* A barra mostra só as partes positivas; o prejuízo não cabe nela. */
  const naBarra = [
    ...linhas,
    ...(prejuizo
      ? []
      : [{ chave: "lucro", rotulo: "Lucro do ateliê", valor: partes.lucro, cor: "bg-destaque-suave" }]),
  ].filter((l) => l.valor > 0);
  const totalBarra = naBarra.reduce((soma, l) => soma + l.valor, 0);

  return (
    <div className="flex flex-col gap-4">
      {titulo && <h3 className="text-xl font-bold text-texto">{titulo}</h3>}

      {totalBarra > 0 && (
        <div
          aria-hidden="true"
          className="flex h-6 w-full overflow-hidden rounded-full border border-borda bg-cartao"
        >
          {naBarra.map((l) => (
            <div
              key={l.chave}
              className={`h-full ${l.cor}`}
              style={{ width: `${(l.valor / totalBarra) * 100}%` }}
            />
          ))}
        </div>
      )}

      <ul className="flex flex-col divide-y divide-borda text-lg text-texto">
        {linhas.map((l) => (
          <li key={l.chave} className="flex items-start gap-3 py-2">
            <span
              aria-hidden="true"
              className={`mt-1.5 h-4 w-4 shrink-0 rounded-full border border-borda ${l.cor}`}
            />
            <span className="min-w-0 flex-1">{l.rotulo}</span>
            <span className="shrink-0 text-right">
              <strong>{formatarMoeda(l.valor)}</strong>{" "}
              <span className="text-texto-suave">({percentual(l.valor, preco)})</span>
            </span>
          </li>
        ))}

        {prejuizo ? (
          <li className="flex items-start gap-3 py-2 text-perigo">
            <span
              aria-hidden="true"
              className="mt-1.5 h-4 w-4 shrink-0 rounded-full border border-borda bg-perigo"
            />
            <span className="min-w-0 flex-1 font-bold">Prejuízo</span>
            <span className="shrink-0 text-right font-bold">
              {formatarMoeda(partes.lucro)} ({percentual(partes.lucro, preco)})
            </span>
          </li>
        ) : (
          <li className="flex items-start gap-3 py-2">
            <span
              aria-hidden="true"
              className="mt-1.5 h-4 w-4 shrink-0 rounded-full border border-borda bg-destaque-suave"
            />
            <span className="min-w-0 flex-1 font-bold">Lucro do ateliê</span>
            <span className="shrink-0 text-right">
              <strong>{formatarMoeda(partes.lucro)}</strong>{" "}
              <span className="text-texto-suave">({percentual(partes.lucro, preco)})</span>
            </span>
          </li>
        )}

        <li className="flex items-start gap-3 py-2 text-xl font-bold">
          <span aria-hidden="true" className="mt-1.5 h-4 w-4 shrink-0" />
          <span className="min-w-0 flex-1">Preço</span>
          <span className="shrink-0 text-right">{formatarMoeda(preco)}</span>
        </li>
      </ul>

      {prejuizo && (
        <p role="note" className="rounded-2xl bg-perigo-suave p-4 text-lg font-bold text-perigo">
          Com esse preço você paga para vender.
        </p>
      )}

      <div className="flex flex-col gap-2 text-lg text-texto-suave">
        <p>
          Este preço não é caro: ele paga o material, o seu trabalho e as taxas, e guarda um lucro
          para o ateliê crescer.
        </p>
        <p>
          Se o preço parecer alto, confira primeiro se a sua meta e as suas horas estão realistas.
          Diminuir o lucro deixa o ateliê sem reserva.
        </p>
      </div>
    </div>
  );
}
