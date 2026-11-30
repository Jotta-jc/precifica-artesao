-- =====================================================================
-- AteliX | Etapa V — valor da hora por nível (1 a 20)
-- Data: 30/11/2026
-- Rodar PRIMEIRO no projeto de DESENVOLVIMENTO (atelix-dev), testar, e só
-- depois na PRODUÇÃO (SQL Editor). Na produção, roda DEPOIS da
-- 20261129120000_permissoes_sequencias_e_padroes.sql.
-- Pode ser rodada de novo sem erro. Depois, rode as conferências do fim
-- (só leitura).
--
-- O que este arquivo faz (decisões V6–V16):
--  1. business_metrics ganha o nível do valor da hora e o modo:
--       nivel_hora  (1 a 20, padrão 1)
--       modo_hora   ('nivel' ou 'manual', padrão 'nivel')
--     marca_nivel, marca_fator, valor_hora, nivel_marca e meta_faturamento
--     NÃO mudam aqui (ficam para a limpeza I2).
--  2. termometro_marca:
--     - iniciando: resposta de "Você está começando agora?" (padrão false);
--     - as 8 respostas passam a aceitar vazio, mas só quando iniciando =
--       true (regra termometro_marca_respostas_completas);
--     - quem está iniciando fica com 0 pontos e nível sugerido 1
--       (regra termometro_marca_iniciando_zero);
--     - nivel_sugerido deixa de ser um dos 4 níveis de marca (texto) e
--       passa a ser um número de 1 a 20. As respostas que já existem são
--       convertidas: comecando → 1, regional → 6, reconhecida → 11,
--       referencia → 16.
--     As regras que já existiam para cada resposta continuam (elas
--     aceitam vazio sozinhas).
--
-- Nenhuma função nova. O visitante (anon) continua sem acesso às duas
-- tabelas; as permissões de authenticated não mudam.
--
-- Rodar de novo: colunas com "add column if not exists"; regras com
-- "drop constraint if exists" antes do "add"; a conversão do
-- nivel_sugerido só roda enquanto a coluna ainda for texto.
--
-- Tudo dentro de begin/commit: ou tudo é aplicado, ou nada.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. business_metrics: nível e modo do valor da hora
-- ---------------------------------------------------------------------

alter table public.business_metrics
  add column if not exists nivel_hora smallint not null default 1,
  add column if not exists modo_hora text not null default 'nivel';

alter table public.business_metrics
  drop constraint if exists business_metrics_nivel_hora_intervalo,
  add constraint business_metrics_nivel_hora_intervalo
    check (nivel_hora between 1 and 20),
  drop constraint if exists business_metrics_modo_hora_valido,
  add constraint business_metrics_modo_hora_valido
    check (modo_hora in ('nivel', 'manual'));

-- ---------------------------------------------------------------------
-- 2. termometro_marca: "Você está começando agora?"
-- ---------------------------------------------------------------------

alter table public.termometro_marca
  add column if not exists iniciando boolean not null default false;

-- As 8 respostas podem ficar vazias (só quando iniciando = true; regra abaixo).
-- midia, feiras, premios e aulas continuam com o padrão false.
alter table public.termometro_marca
  alter column seguidores      drop not null,
  alter column vendas_mes      drop not null,
  alter column espera          drop not null,
  alter column clientes_voltam drop not null,
  alter column midia           drop not null,
  alter column feiras          drop not null,
  alter column premios         drop not null,
  alter column aulas           drop not null;

-- ---------------------------------------------------------------------
-- 3. termometro_marca: nivel_sugerido de texto (4 níveis) para 1 a 20
-- ---------------------------------------------------------------------
-- Só converte enquanto a coluna ainda for texto (para poder rodar de novo).
-- A regra antiga (termometro_marca_nivel_sugerido_valido, os 4 níveis de
-- texto) sai antes da troca de tipo. Valor fora dos 4 níveis vira vazio e
-- o "not null" da coluna cancela a migration inteira (não deve existir:
-- a regra antiga só aceitava os 4).

do $$
begin
  if exists (
    select 1
      from information_schema.columns
     where table_schema = 'public'
       and table_name = 'termometro_marca'
       and column_name = 'nivel_sugerido'
       and data_type = 'text'
  ) then
    alter table public.termometro_marca
      drop constraint if exists termometro_marca_nivel_sugerido_valido;

    alter table public.termometro_marca
      alter column nivel_sugerido type smallint
        using (case nivel_sugerido
                 when 'comecando'   then 1
                 when 'regional'    then 6
                 when 'reconhecida' then 11
                 when 'referencia'  then 16
               end);
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. termometro_marca: regras novas
-- ---------------------------------------------------------------------

alter table public.termometro_marca
  drop constraint if exists termometro_marca_nivel_sugerido_intervalo,
  add constraint termometro_marca_nivel_sugerido_intervalo
    check (nivel_sugerido between 1 and 20),

  -- Sem "começando agora", as 8 respostas são obrigatórias.
  drop constraint if exists termometro_marca_respostas_completas,
  add constraint termometro_marca_respostas_completas
    check (
      iniciando
      or (
        seguidores is not null
        and vendas_mes is not null
        and espera is not null
        and clientes_voltam is not null
        and midia is not null
        and feiras is not null
        and premios is not null
        and aulas is not null
      )
    ),

  -- Começando agora: 0 pontos e nível sugerido 1.
  drop constraint if exists termometro_marca_iniciando_zero,
  add constraint termometro_marca_iniciando_zero
    check (not iniciando or (pontos = 0 and nivel_sugerido = 1));

-- ---------------------------------------------------------------------
-- 5. Permissões: visitante continua sem acesso
-- ---------------------------------------------------------------------
-- authenticated não muda (business_metrics: select, insert, update, delete;
-- termometro_marca: select, insert, update).

revoke all on table public.business_metrics from anon;
revoke all on table public.termometro_marca from anon;

commit;

-- ---------------------------------------------------------------------
-- Conferência depois de executar (só leitura; rode cada uma separadamente):
--
-- a) Colunas novas e alteradas (esperado: nivel_hora smallint NO 1;
--    modo_hora text NO 'nivel'; iniciando boolean NO false;
--    nivel_sugerido smallint NO; as 8 respostas com is_nullable = YES):
-- select table_name, column_name, data_type, is_nullable, column_default
-- from information_schema.columns
-- where table_schema = 'public'
--   and ((table_name = 'business_metrics' and column_name in ('nivel_hora', 'modo_hora'))
--     or (table_name = 'termometro_marca' and column_name in (
--          'iniciando', 'nivel_sugerido', 'seguidores', 'vendas_mes', 'espera',
--          'clientes_voltam', 'midia', 'feiras', 'premios', 'aulas')))
-- order by table_name, column_name;
--
-- b) Regras (esperado: as 5 novas; termometro_marca_nivel_sugerido_valido
--    NÃO aparece):
-- select conrelid::regclass as tabela, conname, pg_get_constraintdef(oid) as regra
-- from pg_constraint
-- where conname in ('business_metrics_nivel_hora_intervalo',
--                   'business_metrics_modo_hora_valido',
--                   'termometro_marca_nivel_sugerido_intervalo',
--                   'termometro_marca_respostas_completas',
--                   'termometro_marca_iniciando_zero',
--                   'termometro_marca_nivel_sugerido_valido')
-- order by 1, 2;
--
-- c) Níveis sugeridos convertidos (esperado: só 1, 6, 11 ou 16 nas
--    respostas antigas):
-- select nivel_sugerido, count(*) from public.termometro_marca
-- group by 1 order by 1;
--
-- d) Contas com o nível e o modo (esperado: nivel_hora 1 e modo 'nivel'
--    em todas, até as telas novas gravarem outro valor):
-- select nivel_hora, modo_hora, count(*) from public.business_metrics
-- group by 1, 2 order by 1, 2;
--
-- e) anon sem acesso às duas tabelas (esperado: nenhuma linha):
-- select table_name, privilege_type from information_schema.role_table_grants
-- where table_schema = 'public' and grantee = 'anon'
--   and table_name in ('business_metrics', 'termometro_marca');
-- ---------------------------------------------------------------------
