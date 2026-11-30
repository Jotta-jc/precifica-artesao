import { caminhoLogoValido } from "@/lib/imagens";
import { nivelHoraValido, type ModoHora } from "@/lib/nivelHora";
import { createClient } from "@/lib/supabase/client";

/* Configurações do ateliê (tabela business_metrics, uma linha por usuária).
   Em caso de erro, as funções lançam o próprio erro do Supabase.
   A mensagem para a usuária é montada na tela. */

const supabase = createClient();

export interface ConfiguracoesAtelie {
  nome_empresa: string | null;
  meta_faturamento: number;
  custos_fixos_mensais: number;
  dias_trabalhados: number;
  horas_por_dia: number;
  /** Frações: 0.15 = 15%. */
  taxas_venda: number;
  margem_minima: number;
  margem_ideal: number;
  /** Nível do valor da hora, 1 a 20 (Etapa V, migration 20261130120000). */
  nivel_hora: number;
  /** "nivel" (padrão) ou "manual" (fórmula antiga, com a meta). */
  modo_hora: ModoHora;
  /** Caminho do logo no bucket "vitrine" (migration 20261120200000). Só
      services/fotos.service.ts grava; as funções abaixo nunca o gravam. */
  logo: string | null;
}

/* marca_nivel, marca_fator, valor_hora e nivel_marca continuam no banco até
   a limpeza I2, mas não são mais lidos nem gravados (Etapa V, V13). */
const COLUNAS =
  "nome_empresa, meta_faturamento, custos_fixos_mensais, dias_trabalhados, horas_por_dia, taxas_venda, margem_minima, margem_ideal, nivel_hora, modo_hora, logo";

async function usuariaLogada() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) throw new Error("Usuário não autenticado");

  return user;
}

/** O banco devolve numeric como número ou texto; garante número. */
function normalizar(linha: Record<string, unknown>): ConfiguracoesAtelie {
  return {
    nome_empresa: (linha.nome_empresa as string | null) ?? null,
    meta_faturamento: Number(linha.meta_faturamento ?? 0),
    custos_fixos_mensais: Number(linha.custos_fixos_mensais ?? 0),
    dias_trabalhados: Number(linha.dias_trabalhados ?? 0),
    horas_por_dia: Number(linha.horas_por_dia ?? 0),
    taxas_venda: Number(linha.taxas_venda ?? 0),
    margem_minima: Number(linha.margem_minima ?? 0),
    margem_ideal: Number(linha.margem_ideal ?? 0),
    /* Valor estranho (vazio, fora de 1 a 20) → nível 1 e modo "nivel". */
    nivel_hora: nivelHoraValido(Number(linha.nivel_hora)) ? Number(linha.nivel_hora) : 1,
    modo_hora: linha.modo_hora === "manual" ? "manual" : "nivel",
    logo: typeof linha.logo === "string" && caminhoLogoValido(linha.logo) ? linha.logo : null,
  };
}

/** Lê as configurações da usuária; se a linha não existir, cria com os padrões. */
export async function buscarConfiguracoesAtelie(): Promise<ConfiguracoesAtelie> {
  const user = await usuariaLogada();

  const { data, error } = await supabase
    .from("business_metrics")
    .select(COLUNAS)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) throw error;

  if (data) return normalizar(data as Record<string, unknown>);

  const { data: criada, error: erroCriar } = await supabase
    .from("business_metrics")
    .insert({ user_id: user.id })
    .select(COLUNAS)
    .single();

  if (erroCriar) throw erroCriar;

  return normalizar(criada as Record<string, unknown>);
}

/**
 * Grava as configurações, inclusive o nível e o modo do valor da hora
 * (Etapa V). Não grava mais marca_nivel, marca_fator, valor_hora nem
 * nivel_marca (V13). Nível inválido é recusado antes de ir ao banco.
 */
export async function salvarConfiguracoesAtelie(
  /* Sem o logo: esta função nunca o grava (só fotos.service.ts). */
  dados: Omit<ConfiguracoesAtelie, "logo">
): Promise<void> {
  if (!nivelHoraValido(dados.nivel_hora)) throw new RangeError("O nível vai de 1 a 20.");

  const user = await usuariaLogada();

  const { data, error } = await supabase
    .from("business_metrics")
    .update({
      nome_empresa: dados.nome_empresa,
      meta_faturamento: dados.meta_faturamento,
      custos_fixos_mensais: dados.custos_fixos_mensais,
      dias_trabalhados: dados.dias_trabalhados,
      horas_por_dia: dados.horas_por_dia,
      taxas_venda: dados.taxas_venda,
      margem_minima: dados.margem_minima,
      margem_ideal: dados.margem_ideal,
      nivel_hora: dados.nivel_hora,
      modo_hora: dados.modo_hora === "manual" ? "manual" : "nivel",
    })
    .eq("user_id", user.id)
    .select("user_id")
    .maybeSingle();

  if (error) throw error;
  /* O RLS não dá erro quando nenhuma linha muda: confere se gravou. */
  if (!data) throw new Error("Não foi possível salvar os dados do ateliê. Tente de novo.");
}

/**
 * Grava só o nível do valor da hora (1 a 20; Etapa V). Não muda modo_hora
 * nem as colunas de marca. Nível inválido é recusado antes de ir ao banco.
 */
export async function salvarNivelHora(nivel: number): Promise<ConfiguracoesAtelie> {
  if (!nivelHoraValido(nivel)) throw new RangeError("O nível vai de 1 a 20.");

  const user = await usuariaLogada();

  const { data, error } = await supabase
    .from("business_metrics")
    .update({ nivel_hora: nivel })
    .eq("user_id", user.id)
    .select(COLUNAS)
    .maybeSingle();

  if (error) throw error;
  /* O RLS não dá erro quando nenhuma linha muda: confere se gravou. */
  if (!data) throw new Error("Não foi possível salvar o nível. Tente de novo.");

  return normalizar(data as Record<string, unknown>);
}
