-- =====================================================================
-- AteliX | Permissões das sequências, padrões de objetos novos e dois
--          ajustes para a produção e o desenvolvimento ficarem iguais
-- Data: 29/11/2026
-- Rodar PRIMEIRO no projeto de DESENVOLVIMENTO, testar, e só depois na
-- PRODUÇÃO (SQL Editor). Pode ser rodada de novo sem erro.
--
-- Motivo: a comparação produção x desenvolvimento de 29/11/2026
-- (supabase/dev/comparar_estrutura.sql e detalhar_estrutura.sql) mostrou
-- permissões que NENHUMA migration registra, herdadas do padrão antigo
-- do Supabase na produção, e que não existem no projeto novo:
--
--  1. Sequências: na produção, anon e authenticated tinham SELECT, UPDATE
--     e USAGE nas 15 sequências do public (o anon saiu das tabelas em
--     14/11, mas não das sequências). Fica só o necessário: USAGE para
--     authenticated nas 6 sequências de id comum (nextval), sem a qual
--     inserir nessas tabelas falha ("permission denied for sequence") —
--     no desenvolvimento, criar categoria de material e registrar
--     movimentação de estoque falhariam. As colunas identity não precisam
--     de permissão na sequência.
--  2. MAINTAIN (permissão nova do Postgres 17: VACUUM, ANALYZE, REINDEX,
--     LOCK TABLE) para authenticated em 5 tabelas da produção, sem origem
--     em migration. O app não usa.
--  3. Default privileges: na produção, tabelas, sequências e funções
--     NOVAS criadas pelo postgres no public ainda nasciam com acesso de
--     authenticated (uma tabela nova sem RLS ficaria aberta para todas as
--     contas logadas). Passam a nascer sem acesso; cada migration concede
--     o que precisa, como já é o costume. O anon já está fora desde a L11
--     (migration 20261120090000) e a comparação confirmou: nenhum padrão
--     do postgres no public dá algo ao anon.
--  4. business_metrics.score_artesanal: na produção é numeric(10,2); a
--     baseline registrou numeric. Na produção, nada muda.
--  5. set_updated_at: mesmo corpo da produção, com 4 espaços de recuo (a
--     baseline reconstruiu com 2). Na produção, nada muda.
--
-- service_role não é alterado (padrão do Supabase; o app não usa).
-- Não apaga nem altera nenhum dado. Tudo dentro de begin/commit.
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- 1. Sequências: só USAGE para authenticated nas 6 de id comum
-- ---------------------------------------------------------------------

revoke all on all sequences in schema public from anon, authenticated;

-- Tabelas com id bigserial (default nextval): precisam de USAGE para inserir.
-- As demais usam "generated always as identity", que não confere essa
-- permissão.
grant usage on sequence
  public.material_brands_id_seq,
  public.material_categories_id_seq,
  public.material_colors_id_seq,
  public.material_movements_id_seq,
  public.material_subcategories_id_seq,
  public.material_units_id_seq
to authenticated;

-- ---------------------------------------------------------------------
-- 2. Sem MAINTAIN para authenticated
-- ---------------------------------------------------------------------

revoke maintain on table
  public.business_metrics,
  public.clientes,
  public.materials,
  public.product_materials,
  public.products
from authenticated;

-- ---------------------------------------------------------------------
-- 3. Objetos novos do postgres no public: sem acesso de authenticated
-- ---------------------------------------------------------------------

alter default privileges for role postgres in schema public
  revoke all on tables from authenticated;
alter default privileges for role postgres in schema public
  revoke all on sequences from authenticated;
alter default privileges for role postgres in schema public
  revoke all on functions from authenticated;

-- ---------------------------------------------------------------------
-- 4. score_artesanal igual à produção
-- ---------------------------------------------------------------------

alter table public.business_metrics
  alter column score_artesanal type numeric(10,2);

-- ---------------------------------------------------------------------
-- 5. set_updated_at igual à produção (4 espaços de recuo)
-- ---------------------------------------------------------------------
-- create or replace mantém as permissões que a função já tem (execute
-- revogado de public, anon e authenticated na L11) e os gatilhos.

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $function$
begin
    new.updated_at = now();
    return new;
end;
$function$;

commit;

-- ---------------------------------------------------------------------
-- Conferência depois de executar (só leitura; rode cada uma separadamente):
--
-- a) Permissões nas sequências (esperado: só authenticated | USAGE nas 6
--    sequências material_*_id_seq; nenhuma linha de anon):
-- select c.relname, g.privilege_type,
--        case when g.grantee = 0 then 'PUBLIC' else pg_get_userbyid(g.grantee) end as quem
-- from pg_class c
-- join pg_namespace n on n.oid = c.relnamespace
-- cross join lateral aclexplode(coalesce(c.relacl, acldefault('s', c.relowner))) g
-- where n.nspname = 'public' and c.relkind = 'S'
--   and (g.grantee = 0 or pg_get_userbyid(g.grantee) in ('anon', 'authenticated'))
-- order by 1, 2, 3;
--
-- b) MAINTAIN para authenticated (esperado: nenhuma linha):
-- select c.relname
-- from pg_class c
-- join pg_namespace n on n.oid = c.relnamespace
-- cross join lateral aclexplode(coalesce(c.relacl, acldefault('r', c.relowner))) g
-- where n.nspname = 'public' and c.relkind in ('r', 'p')
--   and g.grantee = 'authenticated'::regrole and g.privilege_type = 'MAINTAIN';
--
-- c) Padrões do postgres no public (esperado: só service_role; nenhuma
--    linha de anon nem de authenticated):
-- select d.defaclobjtype, g.privilege_type, pg_get_userbyid(g.grantee) as quem
-- from pg_default_acl d
-- join pg_namespace n on n.oid = d.defaclnamespace
-- cross join lateral aclexplode(d.defaclacl) g
-- where n.nspname = 'public' and pg_get_userbyid(d.defaclrole) = 'postgres'
-- order by 1, 2, 3;
--
-- d) score_artesanal (esperado: numeric(10,2)):
-- select format_type(atttypid, atttypmod) from pg_attribute
-- where attrelid = 'public.business_metrics'::regclass and attname = 'score_artesanal';
--
-- e) set_updated_at (esperado nos dois bancos: o mesmo md5) e execute só
--    para o dono e o service_role (produção) ou só o dono (desenvolvimento):
-- select md5(pg_get_functiondef('public.set_updated_at'::regproc));
-- select grantee, privilege_type from information_schema.routine_privileges
-- where routine_schema = 'public' and routine_name = 'set_updated_at';
--
-- f) Depois, rode supabase/dev/comparar_estrutura.sql nos dois bancos:
--    devem sobrar diferentes só default_privileges, grants_funcoes e
--    grants_tabelas (todos por causa do service_role) e versao_postgres.
-- ---------------------------------------------------------------------
