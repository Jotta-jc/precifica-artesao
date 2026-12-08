import type { Metadata } from "next";

import { Aviso } from "@/components/produtos/AvisosPreco";
import { CabecalhoPagina } from "@/components/ui/CabecalhoPagina";
import { Cartao } from "@/components/ui/Cartao";
import { LinkBotao } from "@/components/ui/LinkBotao";
import { AVISO_PEDIDOS, SECOES_COMO_USAR, type SecaoComoUsar, type Trecho } from "@/lib/comoUsar";
import { NOME_SISTEMA } from "@/lib/marca";

/* Guia "Como usar" (Etapa C1): página corrida, só de leitura, com índice.
   Os textos ficam em lib/comoUsar.ts. Rota protegida pelo login como as
   outras; o item no menu e o cartão no Início vêm na C2. */

export const metadata: Metadata = {
  title: "Como usar",
};

/** Trechos de um passo: os rótulos de tela vão em negrito. */
function Texto({ trechos }: { trechos: Trecho[] }) {
  return (
    <>
      {trechos.map((t, i) =>
        typeof t === "string" ? (
          <span key={i}>{t}</span>
        ) : (
          <strong key={i}>{t.forte}</strong>
        )
      )}
    </>
  );
}

function tituloDaSecao(s: SecaoComoUsar): string {
  return `${s.numero}. ${s.titulo}${s.opcional ? " (se quiser)" : ""}`;
}

export default function ComoUsarPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
      <CabecalhoPagina
        titulo={`Como usar o ${NOME_SISTEMA}`}
        subtitulo="Siga os passos na ordem na primeira vez. Depois, volte aqui quando tiver dúvida. No computador, onde está escrito toque, clique."
      />

      <div className="flex flex-col gap-6">
        <Cartao titulo="Nesta página">
          <nav aria-label="Seções do guia">
            <ol className="flex flex-col gap-1">
              {SECOES_COMO_USAR.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    className="flex min-h-12 items-center rounded-2xl px-3 text-lg font-bold text-destaque underline hover:bg-destaque-suave focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-destaque"
                  >
                    {tituloDaSecao(s)}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </Cartao>

        {SECOES_COMO_USAR.map((s) => (
          /* O id fica no invólucro (o Cartao não recebe id); a margem do
             scroll deixa o título visível ao chegar pelo índice. */
          <div key={s.id} id={s.id} className="scroll-mt-6">
            <Cartao titulo={tituloDaSecao(s)}>
              <div className="flex flex-col gap-4">
                <p className="text-lg text-texto-suave">
                  <strong>Para que serve:</strong> {s.paraQueServe}
                </p>

                <ol className="flex list-decimal flex-col gap-3 pl-7 text-lg text-texto">
                  {s.passos.map((passo, i) => (
                    <li key={i} className="pl-1">
                      <Texto trechos={passo} />
                    </li>
                  ))}
                </ol>

                {s.observacao && (
                  <p className="text-lg text-texto-suave">
                    <Texto trechos={s.observacao} />
                  </p>
                )}

                {s.link && (
                  <LinkBotao
                    href={s.link.href}
                    variante="secundario"
                    icone="avancar"
                    className="self-start"
                  >
                    Ir para {s.link.rotulo}
                  </LinkBotao>
                )}
              </div>
            </Cartao>
          </div>
        ))}

        <Aviso>{AVISO_PEDIDOS}</Aviso>
      </div>
    </div>
  );
}
