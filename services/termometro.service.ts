import { createClient } from "@/lib/supabase/client";
import {
  calcularTermometro,
  mesAtual,
  type FaixaClientes,
  type FaixaEspera,
  type OrigemResposta,
  type RespostasTermometro,
} from "@/lib/termometro";

/* Termômetro da marca (tabela termometro_marca, uma linha por mês por conta).
   Em caso de erro, as funções lançam o próprio erro do Supabase.
   A mensagem para a usuária é montada na tela. */

const supabase = createClient();

/**
 * Uma linha de termometro_marca (nomes das colunas do banco).
 * Desde a migration 20261130120000: "iniciando" ("Você está começando
 * agora?"); com iniciando = true as 8 respostas ficam vazias (null),
 * pontos 0 e nível 1. nivel_sugerido é o nível do valor da hora, 1 a 20.
 */
export interface RegistroTermometro {
  id: number;
  user_id: string;
  /** "AAAA-MM-01". */
  mes: string;
  iniciando: boolean;
  seguidores: number | null;
  vendas_mes: number | null;
  espera: FaixaEspera | null;
  clientes_voltam: FaixaClientes | null;
  midia: boolean | null;
  feiras: boolean | null;
  premios: boolean | null;
  aulas: boolean | null;
  origem_vendas: OrigemResposta;
  origem_espera: OrigemResposta;
  origem_clientes: OrigemResposta;
  pontos: number;
  /** Nível do valor da hora sugerido, 1 a 20. */
  nivel_sugerido: number;
  created_at: string;
  updated_at: string;
}

const COLUNAS =
  "id, user_id, mes, iniciando, seguidores, vendas_mes, espera, clientes_voltam, midia, feiras, premios, aulas, origem_vendas, origem_espera, origem_clientes, pontos, nivel_sugerido, created_at, updated_at";

async function usuariaLogada() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) throw new Error("Usuário não autenticado");

  return user;
}

/** A resposta do mês ("AAAA-MM-01"), ou null se ainda não houver. */
export async function buscarTermometroDoMes(mes: string): Promise<RegistroTermometro | null> {
  const user = await usuariaLogada();

  const { data, error } = await supabase
    .from("termometro_marca")
    .select(COLUNAS)
    .eq("user_id", user.id)
    .eq("mes", mes)
    .maybeSingle();

  if (error) throw error;

  return (data as RegistroTermometro | null) ?? null;
}

/** As últimas respostas da usuária, do mês mais novo para o mais velho. */
export async function listarHistorico(limite: number): Promise<RegistroTermometro[]> {
  const user = await usuariaLogada();

  const { data, error } = await supabase
    .from("termometro_marca")
    .select(COLUNAS)
    .eq("user_id", user.id)
    .order("mes", { ascending: false })
    .limit(limite);

  if (error) throw error;

  return (data ?? []) as RegistroTermometro[];
}

/**
 * Grava as respostas do MÊS ATUAL (fuso de São Paulo; meses passados não
 * são gravados pela tela). Pontos e nível sugerido (nível do valor da hora,
 * 1 a 20) vêm de calcularTermometro (RangeError sobe como veio). Responder
 * de novo no mesmo mês substitui a resposta (upsert em user_id + mes),
 * inclusive uma resposta "começando agora". created_at não é enviado: fica
 * o da primeira resposta.
 */
export async function salvarTermometro(
  respostas: RespostasTermometro
): Promise<RegistroTermometro> {
  const user = await usuariaLogada();
  const resultado = calcularTermometro(respostas);

  const { data, error } = await supabase
    .from("termometro_marca")
    .upsert(
      {
        user_id: user.id,
        mes: mesAtual(),
        iniciando: false,
        seguidores: respostas.seguidores,
        vendas_mes: respostas.vendasMes,
        espera: respostas.espera,
        clientes_voltam: respostas.clientesVoltam,
        midia: respostas.midia,
        feiras: respostas.feiras,
        premios: respostas.premios,
        aulas: respostas.aulas,
        origem_vendas: "informado",
        origem_espera: "informado",
        origem_clientes: "informado",
        pontos: resultado.total,
        nivel_sugerido: resultado.nivelHora,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,mes" }
    )
    .select(COLUNAS)
    .single();

  if (error) throw error;
  if (!data) throw new Error("Não foi possível salvar as respostas. Tente de novo.");

  return data as RegistroTermometro;
}

/**
 * Grava, no MÊS ATUAL, a resposta "Você está começando agora? Sim":
 * iniciando = true, as 8 respostas vazias, 0 pontos e nível sugerido 1
 * (regras termometro_marca_respostas_completas e _iniciando_zero do banco).
 * Mesmo upsert de salvarTermometro (substitui a resposta do mês, se houver);
 * created_at não é enviado.
 */
export async function salvarTermometroIniciando(): Promise<RegistroTermometro> {
  const user = await usuariaLogada();

  const { data, error } = await supabase
    .from("termometro_marca")
    .upsert(
      {
        user_id: user.id,
        mes: mesAtual(),
        iniciando: true,
        seguidores: null,
        vendas_mes: null,
        espera: null,
        clientes_voltam: null,
        midia: null,
        feiras: null,
        premios: null,
        aulas: null,
        origem_vendas: "informado",
        origem_espera: "informado",
        origem_clientes: "informado",
        pontos: 0,
        nivel_sugerido: 1,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,mes" }
    )
    .select(COLUNAS)
    .single();

  if (error) throw error;
  if (!data) throw new Error("Não foi possível salvar a resposta. Tente de novo.");

  return data as RegistroTermometro;
}
