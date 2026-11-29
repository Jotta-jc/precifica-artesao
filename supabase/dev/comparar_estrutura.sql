-- =====================================================================
-- AteliX | Comparar a estrutura de dois bancos (produção x desenvolvimento)
--
-- SÓ LEITURA: uma consulta (select), não grava nem muda nada.
--
-- Como usar:
--   1. Rode este arquivo inteiro no SQL Editor da PRODUÇÃO e guarde o
--      resultado (copie a tabela ou tire um print).
--   2. Rode o mesmo arquivo no SQL Editor do DESENVOLVIMENTO.
--   3. Compare linha por linha: mesma "quantidade" e mesma "impressao"
--      = o grupo é igual nos dois bancos.
--   4. Grupo diferente: veja os detalhes com a consulta comentada no fim
--      deste arquivo, nos dois bancos.
--
-- Cada linha é um grupo. "impressao" é um md5 da lista completa do grupo
-- (em ordem). Não entram OIDs, quem concedeu a permissão (grantor) nem
-- nada que o Supabase muda sozinho entre projetos. Funções e gatilhos
-- criados por extensões e pelo próprio Supabase (storage, auth) ficam
-- de fora; os gatilhos de auth.users ligados a funções do public entram.
-- A linha "versao_postgres" mostra a versão, não um md5: pode ser
-- diferente entre projetos sem problema nenhum.
-- =====================================================================

with
grupos(ordem, grupo) as (
  values (1, 'tabelas'), (2, 'colunas'), (3, 'constraints'), (4, 'indices'),
         (5, 'policies_public'), (6, 'policies_storage'), (7, 'funcoes'), (8, 'gatilhos'),
         (9, 'grants_tabelas'), (10, 'grants_funcoes'), (11, 'default_privileges'),
         (12, 'buckets'), (13, 'extensoes')
),

itens(grupo, item) as (

  -- Tabelas do public: dono, RLS ligado, RLS forçado.
  select 'tabelas', format('%s | dono=%s | rls=%s | forcado=%s',
           c.relname, pg_get_userbyid(c.relowner), c.relrowsecurity, c.relforcerowsecurity)
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and c.relkind in ('r', 'p')

  union all
  -- Colunas: tipo, obrigatória, padrão, gerada/identity.
  select 'colunas', format('%s.%s | %s | notnull=%s | default=%s | gerada=%s | identity=%s',
           c.relname, a.attname, format_type(a.atttypid, a.atttypmod), a.attnotnull,
           pg_get_expr(d.adbin, d.adrelid), a.attgenerated::text, a.attidentity::text)
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and a.attnum > 0 and not a.attisdropped

  union all
  -- Restrições (chaves, check, unique). Fora as de "not null" do Postgres 18+.
  select 'constraints', format('%s | %s | %s | validada=%s',
           c.relname, k.conname, pg_get_constraintdef(k.oid), k.convalidated)
    from pg_constraint k
    join pg_class c on c.oid = k.conrelid
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public' and k.contype <> 'n'

  union all
  -- Índices.
  select 'indices', format('%s | %s | %s', i.tablename, i.indexname, i.indexdef)
    from pg_indexes i
   where i.schemaname = 'public'

  union all
  -- Policies do public.
  select 'policies_public', format('%s | %s | %s | %s | %s | using=%s | check=%s',
           p.tablename, p.policyname, p.permissive, p.roles::text, p.cmd, p.qual, p.with_check)
    from pg_policies p
   where p.schemaname = 'public'

  union all
  -- Policies de storage.objects (fotos e logo do bucket vitrine).
  select 'policies_storage', format('%s | %s | %s | %s | %s | using=%s | check=%s',
           p.tablename, p.policyname, p.permissive, p.roles::text, p.cmd, p.qual, p.with_check)
    from pg_policies p
   where p.schemaname = 'storage' and p.tablename = 'objects'

  union all
  -- Funções do public (sem as de extensões): definição (md5), security definer,
  -- configurações (search_path) e dono.
  select 'funcoes', format('%s(%s) | def=%s | security_definer=%s | config=%s | dono=%s',
           p.proname, pg_get_function_identity_arguments(p.oid), md5(pg_get_functiondef(p.oid)),
           p.prosecdef, p.proconfig::text, pg_get_userbyid(p.proowner))
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prokind in ('f', 'p')
     and not exists (select 1 from pg_depend e
                      where e.classid = 'pg_proc'::regclass and e.objid = p.oid and e.deptype = 'e')

  union all
  -- Gatilhos em tabelas do public ou que chamam função do public
  -- (inclui on_auth_user_created, em auth.users). Sem os internos (das chaves).
  select 'gatilhos', format('%s.%s | %s | ativo=%s',
           tn.nspname, c.relname, pg_get_triggerdef(t.oid), t.tgenabled::text)
    from pg_trigger t
    join pg_class c on c.oid = t.tgrelid
    join pg_namespace tn on tn.oid = c.relnamespace
    join pg_proc f on f.oid = t.tgfoid
    join pg_namespace fn on fn.oid = f.pronamespace
   where not t.tgisinternal and (tn.nspname = 'public' or fn.nspname = 'public')

  union all
  -- Permissões em tabelas, views e sequências do public (sem o grantor).
  select 'grants_tabelas', format('%s | tipo=%s | %s | %s | pode_repassar=%s',
           c.relname, c.relkind::text,
           case when g.grantee = 0 then 'PUBLIC' else pg_get_userbyid(g.grantee) end,
           g.privilege_type, g.is_grantable)
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    cross join lateral aclexplode(coalesce(c.relacl,
           acldefault(case when c.relkind = 'S' then 's' else 'r' end::"char", c.relowner))) g
   where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'S')

  union all
  -- Permissões de execução nas funções do public (sem as de extensões).
  select 'grants_funcoes', format('%s(%s) | %s | %s | pode_repassar=%s',
           p.proname, pg_get_function_identity_arguments(p.oid),
           case when g.grantee = 0 then 'PUBLIC' else pg_get_userbyid(g.grantee) end,
           g.privilege_type, g.is_grantable)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) g
   where n.nspname = 'public' and p.prokind in ('f', 'p')
     and not exists (select 1 from pg_depend e
                      where e.classid = 'pg_proc'::regclass and e.objid = p.oid and e.deptype = 'e')

  union all
  -- Default privileges: do esquema public e os globais (regra L11).
  select 'default_privileges', format('%s | esquema=%s | objeto=%s | %s | %s | pode_repassar=%s',
           pg_get_userbyid(d.defaclrole), coalesce(n.nspname, 'GLOBAL'), d.defaclobjtype::text,
           case when g.grantee = 0 then 'PUBLIC' else pg_get_userbyid(g.grantee) end,
           g.privilege_type, g.is_grantable)
    from pg_default_acl d
    left join pg_namespace n on n.oid = d.defaclnamespace
    cross join lateral aclexplode(d.defaclacl) g
   where d.defaclnamespace = 0 or n.nspname = 'public'

  union all
  -- Buckets do storage.
  select 'buckets', format('%s | publico=%s | limite=%s | tipos=%s',
           b.id, b.public, b.file_size_limit, b.allowed_mime_types::text)
    from storage.buckets b

  union all
  -- Extensões instaladas (só nome e esquema; a versão pode mudar sozinha).
  select 'extensoes', format('%s | esquema=%s', x.extname, x.extnamespace::regnamespace::text)
    from pg_extension x
)

-- ----- RESUMO: um grupo por linha (para ver detalhes, troque daqui até o fim) -----
select g.grupo,
       count(i.item) as quantidade,
       coalesce(md5(string_agg(i.item, E'\n' order by i.item)), '(vazio)') as impressao
  from grupos g
  left join itens i on i.grupo = g.grupo
 group by g.ordem, g.grupo

union all
select 'versao_postgres', 1, current_setting('server_version')

order by 1;

-- =====================================================================
-- DETALHES DE UM GRUPO (só leitura)
--
-- Quando um grupo deu diferente, veja a lista completa dele, nos dois bancos:
--   1. Na consulta acima, apague da linha "-- ----- RESUMO" até o
--      "order by 1;" (inclusive).
--   2. No lugar, cole as 4 linhas abaixo SEM o "-- " do começo.
--   3. Troque 'colunas' pelo nome do grupo (como aparece na coluna "grupo").
--   4. Rode nos dois bancos e compare as listas.
--
-- select i.item
--   from itens i
--  where i.grupo = 'colunas'
--  order by i.item;
-- =====================================================================
