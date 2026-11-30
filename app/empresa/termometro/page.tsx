"use client";

import { useEffect, useState } from "react";

import { CheckboxField } from "@/components/forms/CheckboxField";
import { OpcoesGrandes } from "@/components/forms/OpcoesGrandes";
import { QuantityField } from "@/components/forms/QuantityField";
import { Aviso } from "@/components/produtos/AvisosPreco";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CabecalhoPagina } from "@/components/ui/CabecalhoPagina";
import { Cartao } from "@/components/ui/Cartao";
import { ErrorState } from "@/components/ui/ErrorState";
import { LinkBotao } from "@/components/ui/LinkBotao";
import { Loading } from "@/components/ui/Loading";
import { formatarMoeda } from "@/lib/formatar";
import { faixaDoNivel, NIVEL_HORA_MAXIMO, NIVEL_HORA_MINIMO, valorDoNivel } from "@/lib/nivelHora";
import { centavos, ErroPrecificacao, ROTULOS_MARCA } from "@/lib/precificacao";
import { valorHoraDoAtelie } from "@/lib/produtos";
import {
  calcularTermometro,
  mesAtual,
  OPCOES_CLIENTES,
  OPCOES_ESPERA,
  rotuloMes,
  TEXTOS_CLIENTES,
  TEXTOS_ESPERA,
  validarRespostas,
  type ErrosTermometro,
  type FaixaClientes,
  type FaixaEspera,
  type RascunhoTermometro,
  type RespostasTermometro,
} from "@/lib/termometro";
import {
  buscarConfiguracoesAtelie,
  salvarNivelHora,
  type ConfiguracoesAtelie,
} from "@/services/atelie.service";
import {
  buscarTermometroDoMes,
  listarHistorico,
  salvarTermometro,
  salvarTermometroIniciando,
  type RegistroTermometro,
} from "@/services/termometro.service";

type Estado = "carregando" | "erro" | "pronto";
type Mensagem = { tipo: "sucesso" | "erro"; texto: string } | null;
type RespostaIniciando = "sim" | "nao";

const ID_INICIANDO = "termometro-iniciando";
const ERRO_INICIANDO = "Responda se você está começando a vender agora.";

const OPCOES_INICIANDO: { valor: RespostaIniciando; rotulo: string }[] = [
  { valor: "sim", rotulo: "Sim" },
  { valor: "nao", rotulo: "Não" },
];

const RASCUNHO_VAZIO: RascunhoTermometro = {
  seguidores: null,
  vendasMes: null,
  espera: null,
  clientesVoltam: null,
  midia: false,
  feiras: false,
  premios: false,
  aulas: false,
};

/* Ordem dos campos na tela, para levar o foco ao primeiro erro. */
const ORDEM_ERROS: (keyof ErrosTermometro)[] = ["seguidores", "vendasMes", "espera", "clientesVoltam"];
const ID_CAMPO: Record<keyof ErrosTermometro, string> = {
  seguidores: "termometro-seguidores",
  vendasMes: "termometro-vendas",
  espera: "termometro-espera",
  clientesVoltam: "termometro-clientes",
};

const OPCOES_ESPERA_TELA = OPCOES_ESPERA.map((valor) => ({ valor, rotulo: TEXTOS_ESPERA[valor] }));
const OPCOES_CLIENTES_TELA = OPCOES_CLIENTES.map((valor) => ({
  valor,
  rotulo: TEXTOS_CLIENTES[valor],
}));

/**
 * Valor da hora com o nível dado, no modo "nivel" (nível + despesas fixas ÷
 * horas): o mesmo número que o produto usa. Erro do motor (ex.: horas não
 * informadas em Dados do ateliê) → só o valor do nível, sem quebrar a tela.
 */
function valorHoraComNivel(config: ConfiguracoesAtelie, nivel: number): number {
  try {
    return valorHoraDoAtelie({ ...config, modo_hora: "nivel", nivel_hora: nivel });
  } catch (erro) {
    if (erro instanceof ErroPrecificacao) return valorDoNivel(nivel);
    throw erro;
  }
}

function rascunhoDoRegistro(r: RegistroTermometro): RascunhoTermometro {
  return {
    seguidores: r.seguidores,
    vendasMes: r.vendas_mes,
    espera: r.espera,
    clientesVoltam: r.clientes_voltam,
    midia: r.midia ?? false,
    feiras: r.feiras ?? false,
    premios: r.premios ?? false,
    aulas: r.aulas ?? false,
  };
}

/** Aviso curto abaixo dos botões. */
function TextoAviso({ mensagem }: { mensagem: Mensagem }) {
  if (!mensagem) return null;
  return (
    <p
      role="status"
      className={`text-lg font-bold ${
        mensagem.tipo === "sucesso" ? "text-destaque-escuro" : "text-perigo"
      }`}
    >
      {mensagem.texto}
    </p>
  );
}

/**
 * Termômetro da marca (Etapa 11; Etapa V): sugere o nível do valor da hora
 * (1 a 20); a artesã decide se muda.
 */
export default function TermometroPage() {
  const [estado, setEstado] = useState<Estado>("carregando");
  const [tentativa, setTentativa] = useState(0);
  const [config, setConfig] = useState<ConfiguracoesAtelie | null>(null);
  const [registro, setRegistro] = useState<RegistroTermometro | null>(null);
  const [historico, setHistorico] = useState<RegistroTermometro[]>([]);

  /* "Você está começando a vender agora?": null = ainda sem resposta. */
  const [iniciando, setIniciando] = useState<boolean | null>(null);
  const [erroIniciando, setErroIniciando] = useState<string | undefined>(undefined);
  /* O rascunho das 5 perguntas fica guardado mesmo com "Sim". */
  const [rascunho, setRascunho] = useState<RascunhoTermometro>(RASCUNHO_VAZIO);
  const [erros, setErros] = useState<ErrosTermometro>({});
  /* Qual botão está salvando (para o "carregando" ficar só nele). */
  const [salvando, setSalvando] = useState<"respostas" | "mudar" | null>(null);
  const [mensagem, setMensagem] = useState<Mensagem>(null);

  useEffect(() => {
    let ativo = true;

    Promise.all([
      buscarConfiguracoesAtelie(),
      buscarTermometroDoMes(mesAtual()),
      listarHistorico(7),
    ])
      .then(([c, doMes, lista]) => {
        if (!ativo) return;
        setConfig(c);
        setRegistro(doMes);
        setHistorico(lista);
        setIniciando(doMes ? doMes.iniciando : null);
        setRascunho(doMes ? rascunhoDoRegistro(doMes) : RASCUNHO_VAZIO);
        setEstado("pronto");
      })
      .catch(() => {
        if (ativo) setEstado("erro");
      });

    return () => {
      ativo = false;
    };
  }, [tentativa]);

  /** Muda um campo do rascunho e limpa o erro e os avisos ligados a ele. */
  function mudar<K extends keyof RascunhoTermometro>(campo: K, valor: RascunhoTermometro[K]) {
    setRascunho((atual) => ({ ...atual, [campo]: valor }));
    if (campo in ID_CAMPO) {
      setErros((e) => ({ ...e, [campo as keyof ErrosTermometro]: undefined }));
    }
    setMensagem(null);
  }

  function mudarIniciando(valor: RespostaIniciando) {
    setIniciando(valor === "sim");
    setErroIniciando(undefined);
    setMensagem(null);
  }

  const validacao = validarRespostas(rascunho);
  const resultado = validacao.ok ? calcularTermometro(validacao.respostas) : null;

  /* Nível do valor da hora sugerido (ao vivo): "Sim" → nível 1; "Não" e
     completo → pelos pontos; sem resposta ou incompleto → nenhum. */
  const nivelSugerido: number | null =
    iniciando === true
      ? NIVEL_HORA_MINIMO
      : iniciando === false && resultado
        ? resultado.nivelHora
        : null;

  /* Valor da hora do nível sugerido (com as despesas fixas) e a divisão
     "nível + despesas"; e o valor da hora do nível que ela usa hoje. */
  const valorSugerido =
    nivelSugerido !== null && config !== null ? valorHoraComNivel(config, nivelSugerido) : null;
  const valorNivelSugerido = nivelSugerido !== null ? valorDoNivel(nivelSugerido) : 0;
  const despesasPorHora =
    valorSugerido !== null ? centavos(valorSugerido - valorNivelSugerido) : 0;
  const valorAtual = config !== null ? valorHoraComNivel(config, config.nivel_hora) : null;

  const mesDaTela = registro?.mes ?? mesAtual();
  const anteriores = historico.filter((r) => r.mes !== mesAtual()).slice(0, 6);

  /* V14 (mesmo esquema do K13): o nível sugerido é diferente do atual? */
  const sugeridoDiferente =
    nivelSugerido !== null && config !== null && nivelSugerido !== config.nivel_hora;

  /**
   * Salva a resposta do mês ("começando agora" ou as 5 perguntas) e, se
   * pedido, muda o nível do valor da hora para o sugerido. Se as respostas
   * falharem, não tenta mudar o nível.
   */
  async function salvar(mudarNivel: boolean) {
    if (salvando) return;

    if (iniciando === null) {
      setErroIniciando(ERRO_INICIANDO);
      document.getElementById(ID_INICIANDO)?.focus();
      return;
    }

    /* "Não": as 5 perguntas precisam estar completas. "Sim": não são gravadas. */
    let respostas: RespostasTermometro | null = null;
    if (!iniciando) {
      const v = validarRespostas(rascunho);
      if (!v.ok) {
        setErros(v.erros);
        const primeiro = ORDEM_ERROS.find((campo) => v.erros[campo]);
        if (primeiro) document.getElementById(ID_CAMPO[primeiro])?.focus();
        return;
      }
      respostas = v.respostas;
    }

    setErros({});
    setErroIniciando(undefined);
    setSalvando(mudarNivel ? "mudar" : "respostas");
    setMensagem(null);

    try {
      let salvo: RegistroTermometro;
      try {
        salvo = respostas
          ? await salvarTermometro(respostas)
          : await salvarTermometroIniciando();
        setRegistro(salvo);
      } catch {
        setMensagem({ tipo: "erro", texto: "Não foi possível salvar as respostas. Tente de novo." });
        return;
      }

      if (!mudarNivel) {
        setMensagem({ tipo: "sucesso", texto: "Respostas salvas." });
        return;
      }

      const nivel = salvo.nivel_sugerido;
      try {
        const atualizado = await salvarNivelHora(nivel);
        setConfig(atualizado);
        setMensagem({
          tipo: "sucesso",
          /* No modo manual, o nível fica guardado mas não muda o preço. */
          texto:
            atualizado.modo_hora === "manual"
              ? `Respostas salvas e nível mudado para ${nivel}. Seus preços não mudam enquanto você calcular o valor da hora do seu jeito.`
              : `Respostas salvas e nível mudado para ${nivel}. Os preços sugeridos dos seus produtos mudaram: confira cada produto.`,
        });
      } catch {
        setMensagem({
          tipo: "erro",
          texto: "Suas respostas foram salvas, mas o nível não mudou. Tente de novo.",
        });
      }
    } finally {
      setSalvando(null);
    }
  }

  const ocupado = salvando !== null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 md:px-8 md:py-10">
      <LinkBotao href="/empresa" variante="discreto" icone="voltar" className="mb-4 -ml-3">
        Voltar para Dados do ateliê
      </LinkBotao>

      <CabecalhoPagina
        titulo="Termômetro da marca"
        subtitulo="Responda as perguntas para descobrir o nível da sua marca e o valor da sua hora. Leva uns 2 minutos."
      />

      {estado === "carregando" && <Loading texto="Carregando..." />}

      {estado === "erro" && (
        <ErrorState
          aoTentarDeNovo={() => {
            setEstado("carregando");
            setTentativa((n) => n + 1);
          }}
        />
      )}

      {estado === "pronto" && config && (
        <div className="flex flex-col gap-6">
          <p className="text-lg font-bold text-texto">Respostas de {rotuloMes(mesDaTela)}</p>

          <Cartao titulo="Para começar">
            <OpcoesGrandes<RespostaIniciando>
              id={ID_INICIANDO}
              legenda="Você está começando a vender agora?"
              dica="Ainda não vende ou vende há pouco tempo."
              name="termometro-iniciando"
              opcoes={OPCOES_INICIANDO}
              /* "" = nenhuma escolhida ainda (nenhum cartão marcado). */
              valor={(iniciando === null ? "" : iniciando ? "sim" : "nao") as RespostaIniciando}
              aoMudar={mudarIniciando}
            />
            {erroIniciando && (
              <p className="mt-2 text-base font-bold text-perigo">{erroIniciando}</p>
            )}
          </Cartao>

          {/* "Sim" esconde as 5 perguntas; o rascunho delas fica guardado. */}
          {iniciando !== true && (
            <>
              <Cartao titulo="1. Seguidores">
                <QuantityField
                  id="termometro-seguidores"
                  rotulo="Quantas pessoas seguem o seu trabalho nas redes sociais? Some todas: Instagram, Facebook, TikTok e outras."
                  valor={rascunho.seguidores}
                  aoMudar={(v) => mudar("seguidores", v)}
                  casas={0}
                  erro={erros.seguidores}
                />
              </Cartao>

              <Cartao titulo="2. Vendas">
                <div className="mb-3">
                  <Badge variante="neutro">Você informou</Badge>
                </div>
                <QuantityField
                  id="termometro-vendas"
                  rotulo="Quantas peças você vende por mês, em média?"
                  valor={rascunho.vendasMes}
                  aoMudar={(v) => mudar("vendasMes", v)}
                  casas={0}
                  erro={erros.vendasMes}
                />
              </Cartao>

              <Cartao titulo="3. Encomendas">
                <OpcoesGrandes<FaixaEspera>
                  id="termometro-espera"
                  legenda="Quanto tempo as clientes esperam pelas suas encomendas?"
                  name="termometro-espera"
                  opcoes={OPCOES_ESPERA_TELA}
                  /* "" = nenhuma escolhida ainda (nenhum cartão marcado). */
                  valor={(rascunho.espera ?? "") as FaixaEspera}
                  aoMudar={(v) => mudar("espera", v)}
                />
                {erros.espera && (
                  <p className="mt-2 text-base font-bold text-perigo">{erros.espera}</p>
                )}
              </Cartao>

              <Cartao titulo="4. Clientes que voltam">
                <OpcoesGrandes<FaixaClientes>
                  id="termometro-clientes"
                  legenda="Quantas clientes voltam a comprar com você?"
                  name="termometro-clientes"
                  opcoes={OPCOES_CLIENTES_TELA}
                  valor={(rascunho.clientesVoltam ?? "") as FaixaClientes}
                  aoMudar={(v) => mudar("clientesVoltam", v)}
                />
                {erros.clientesVoltam && (
                  <p className="mt-2 text-base font-bold text-perigo">{erros.clientesVoltam}</p>
                )}
              </Cartao>

              <Cartao titulo="5. Marque o que já aconteceu com o seu trabalho">
                <div className="flex flex-col gap-2">
                  <CheckboxField
                    id="termometro-midia"
                    rotulo="Meu trabalho já apareceu em jornal, TV, revista ou site"
                    marcado={rascunho.midia}
                    aoMudar={(v) => mudar("midia", v)}
                  />
                  <CheckboxField
                    id="termometro-feiras"
                    rotulo="Participo de feiras ou exposições"
                    marcado={rascunho.feiras}
                    aoMudar={(v) => mudar("feiras", v)}
                  />
                  <CheckboxField
                    id="termometro-premios"
                    rotulo="Já ganhei prêmio ou concurso"
                    marcado={rascunho.premios}
                    aoMudar={(v) => mudar("premios", v)}
                  />
                  <CheckboxField
                    id="termometro-aulas"
                    rotulo="Dou aulas ou oficinas"
                    marcado={rascunho.aulas}
                    aoMudar={(v) => mudar("aulas", v)}
                  />
                </div>
              </Cartao>
            </>
          )}

          <Cartao titulo="Resultado">
            <div className="flex flex-col gap-4 text-lg text-texto">
              {nivelSugerido !== null && valorSugerido !== null ? (
                <div className="rounded-2xl bg-destaque-suave px-4 py-4 text-destaque-escuro">
                  <p className="text-xl">
                    O valor da sua hora é{" "}
                    <strong className="text-[28px] leading-tight">
                      {formatarMoeda(valorSugerido)}
                    </strong>
                  </p>
                  {despesasPorHora > 0 && (
                    <p className="mt-1 text-base">
                      {formatarMoeda(valorNivelSugerido)} do seu nível +{" "}
                      {formatarMoeda(despesasPorHora)} das suas despesas fixas.
                    </p>
                  )}
                  <p className="mt-2 text-lg font-bold">
                    Nível {nivelSugerido} de {NIVEL_HORA_MAXIMO} ·{" "}
                    {ROTULOS_MARCA[faixaDoNivel(nivelSugerido)]}
                  </p>
                </div>
              ) : (
                <p className="text-texto-suave">
                  Responda todas as perguntas para ver o valor da sua hora.
                </p>
              )}

              {nivelSugerido !== null && sugeridoDiferente && valorAtual !== null && (
                <p>
                  Hoje você usa o nível {config.nivel_hora} ({formatarMoeda(valorAtual)} por
                  hora).
                </p>
              )}

              {config.modo_hora === "manual" && (
                <Aviso>
                  Hoje você calcula o valor da sua hora do seu jeito, em Dados do ateliê. O nível
                  fica guardado e passa a valer quando você voltar a usar o nível.
                </Aviso>
              )}

              {nivelSugerido !== null && !sugeridoDiferente && (
                <p>É o mesmo nível que você já usa.</p>
              )}

              <div className="flex flex-col items-start gap-3">
                {nivelSugerido !== null && valorSugerido !== null && sugeridoDiferente ? (
                  <>
                    <Button
                      icone="sucesso"
                      carregando={salvando === "mudar"}
                      disabled={ocupado}
                      onClick={() => salvar(true)}
                      className="w-full sm:w-auto"
                    >
                      Salvar e mudar meu nível para {nivelSugerido} (
                      {formatarMoeda(valorSugerido)} por hora)
                    </Button>
                    <Button
                      variante="secundario"
                      carregando={salvando === "respostas"}
                      disabled={ocupado}
                      onClick={() => salvar(false)}
                      className="w-full sm:w-auto"
                    >
                      Só salvar as respostas
                    </Button>
                  </>
                ) : (
                  <Button
                    icone="sucesso"
                    carregando={salvando === "respostas"}
                    disabled={ocupado}
                    onClick={() => salvar(false)}
                    className="w-full sm:w-auto"
                  >
                    Salvar respostas
                  </Button>
                )}
                <TextoAviso mensagem={mensagem} />
              </div>
            </div>
          </Cartao>

          <Cartao titulo="Meses anteriores">
            {anteriores.length === 0 ? (
              <p className="text-lg text-texto-suave">Ainda não há respostas de meses anteriores.</p>
            ) : (
              <ul className="flex flex-col gap-2 text-lg">
                {anteriores.map((r) => (
                  <li key={r.mes} className="border-b border-borda py-2 last:border-b-0">
                    {r.iniciando ? (
                      <>
                        {rotuloMes(r.mes)} — Começando a vender — nível {r.nivel_sugerido}
                      </>
                    ) : (
                      <>
                        {rotuloMes(r.mes)} — nível {r.nivel_sugerido} (
                        {ROTULOS_MARCA[faixaDoNivel(r.nivel_sugerido)]})
                      </>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Cartao>
        </div>
      )}
    </div>
  );
}
