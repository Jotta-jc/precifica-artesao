import { existsSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { AVISO_PEDIDOS, SECOES_COMO_USAR, type Trecho } from "./comoUsar";
import { TEXTOS_PRECO } from "./produtos";
import { normalizarTexto } from "./texto";

/* Rotas que o guia pode abrir (todas existem em app/). */
const ROTAS_DO_GUIA = [
  "/empresa",
  "/empresa/termometro",
  "/materiais",
  "/estoque",
  "/produtos",
  "/empresa/vitrine",
  "/calculadora-rapida",
];

function textoDoTrecho(t: Trecho): string {
  return typeof t === "string" ? t : t.forte;
}

/** Todos os textos do guia, para as conferências de palavras. */
function todosOsTextos(): string[] {
  return [
    AVISO_PEDIDOS,
    ...SECOES_COMO_USAR.flatMap((s) => [
      s.titulo,
      s.paraQueServe,
      ...s.passos.flat().map(textoDoTrecho),
      ...(s.observacao ?? []).map(textoDoTrecho),
      ...(s.link ? [s.link.rotulo] : []),
    ]),
  ];
}

describe("guia Como usar (SECOES_COMO_USAR)", () => {
  it("tem 10 seções, numeradas de 1 a 10 em ordem", () => {
    expect(SECOES_COMO_USAR.map((s) => s.numero)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it("ids únicos", () => {
    const ids = SECOES_COMO_USAR.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("nenhum título, frase, passo ou trecho vazio", () => {
    for (const s of SECOES_COMO_USAR) {
      expect(s.titulo.trim()).not.toBe("");
      expect(s.paraQueServe.trim()).not.toBe("");
      expect(s.passos.length).toBeGreaterThan(0);
      for (const passo of s.passos) {
        expect(passo.length).toBeGreaterThan(0);
        for (const t of passo) expect(textoDoTrecho(t).trim()).not.toBe("");
      }
      for (const t of s.observacao ?? []) expect(textoDoTrecho(t).trim()).not.toBe("");
    }
    expect(AVISO_PEDIDOS.trim()).not.toBe("");
  });

  it("todo link vai para uma rota do guia que existe em app/", () => {
    for (const s of SECOES_COMO_USAR) {
      if (!s.link) continue;
      expect(ROTAS_DO_GUIA).toContain(s.link.href);
      expect(s.link.rotulo.trim()).not.toBe("");
      expect(existsSync(join(process.cwd(), "app", s.link.href, "page.tsx"))).toBe(true);
    }
  });

  it("as seções da página do produto (6, 7 e 8) não têm link", () => {
    for (const numero of [6, 7, 8]) {
      expect(SECOES_COMO_USAR.find((s) => s.numero === numero)?.link).toBeUndefined();
    }
  });

  it('nenhum texto fala em "margem" ou "markup"', () => {
    for (const texto of todosOsTextos()) {
      const normal = normalizarTexto(texto);
      expect(normal).not.toContain("margem");
      expect(normal).not.toContain("markup");
    }
  });

  it("os rótulos e as frases de preço são os de TEXTOS_PRECO", () => {
    const preco = SECOES_COMO_USAR.find((s) => s.id === "preco");
    expect(preco).toBeDefined();
    const fortes = (preco?.passos ?? [])
      .flat()
      .filter((t): t is { forte: string } => typeof t !== "string")
      .map((t) => t.forte);
    const textoCorrido = (preco?.passos ?? []).flat().map(textoDoTrecho).join("");

    for (const { rotulo, frase } of Object.values(TEXTOS_PRECO)) {
      expect(fortes).toContain(rotulo);
      expect(textoCorrido).toContain(frase);
    }
  });
});
