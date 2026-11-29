-- =====================================================================
-- AteliX | Detalhar os grupos que deram diferentes na comparação
--
-- SÓ LEITURA: uma consulta (select), não grava nem muda nada.
--
-- Lista, uma linha por item, os grupos colunas, funcoes,
-- default_privileges, grants_funcoes e grants_tabelas. O texto de "item"
-- é o MESMO de supabase/dev/comparar_estrutura.sql (estável e ordenável).
-- Só em funcoes a coluna "definicao" traz a definição completa
-- (pg_get_functiondef); nos outros grupos ela fica vazia.
--
-- Como usar: rode nos dois projetos e baixe o resultado em CSV
-- (botão de exportar/baixar do resultado no SQL Editor).
-- =====================================================================

with
itens(grupo, item, definicao) as (

  -- Colunas: tipo, obrigatória, padrão, gerada/identity.
  select 'colunas', format('%s.%s | %s | notnull=%s | default=%s | gerada=%s | identity=%s',
           c.relname, a.attname, format_type(a.atttypid, a.atttypmod), a.attnotnull,
           pg_get_expr(d.adbin, d.adrelid), a.attgenerated::text, a.attidentity::text),
         null::text
    from pg_attribute a
    join pg_class c on c.oid = a.attrelid
    join pg_namespace n on n.oid = c.relnamespace
    left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
   where n.nspname = 'public' and c.relkind in ('r', 'p')
     and a.attnum > 0 and not a.attisdropped

  union all
  -- Funções do public (sem as de extensões): md5 da definição, security
  -- definer, configurações e dono; e a definição completa.
  select 'funcoes', format('%s(%s) | def=%s | security_definer=%s | config=%s | dono=%s',
           p.proname, pg_get_function_identity_arguments(p.oid), md5(pg_get_functiondef(p.oid)),
           p.prosecdef, p.proconfig::text, pg_get_userbyid(p.proowner)),
         pg_get_functiondef(p.oid)
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
   where n.nspname = 'public' and p.prokind in ('f', 'p')
     and not exists (select 1 from pg_depend e
                      where e.classid = 'pg_proc'::regclass and e.objid = p.oid and e.deptype = 'e')

  union all
  -- Default privileges: do esquema public e os globais (regra L11).
  select 'default_privileges', format('%s | esquema=%s | objeto=%s | %s | %s | pode_repassar=%s',
           pg_get_userbyid(d.defaclrole), coalesce(n.nspname, 'GLOBAL'), d.defaclobjtype::text,
           case when g.grantee = 0 then 'PUBLIC' else pg_get_userbyid(g.grantee) end,
           g.privilege_type, g.is_grantable),
         null::text
    from pg_default_acl d
    left join pg_namespace n on n.oid = d.defaclnamespace
    cross join lateral aclexplode(d.defaclacl) g
   where d.defaclnamespace = 0 or n.nspname = 'public'

  union all
  -- Permissões de execução nas funções do public (sem as de extensões).
  select 'grants_funcoes', format('%s(%s) | %s | %s | pode_repassar=%s',
           p.proname, pg_get_function_identity_arguments(p.oid),
           case when g.grantee = 0 then 'PUBLIC' else pg_get_userbyid(g.grantee) end,
           g.privilege_type, g.is_grantable),
         null::text
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    cross join lateral aclexplode(coalesce(p.proacl, acldefault('f', p.proowner))) g
   where n.nspname = 'public' and p.prokind in ('f', 'p')
     and not exists (select 1 from pg_depend e
                      where e.classid = 'pg_proc'::regclass and e.objid = p.oid and e.deptype = 'e')

  union all
  -- Permissões em tabelas, views e sequências do public (sem o grantor).
  select 'grants_tabelas', format('%s | tipo=%s | %s | %s | pode_repassar=%s',
           c.relname, c.relkind::text,
           case when g.grantee = 0 then 'PUBLIC' else pg_get_userbyid(g.grantee) end,
           g.privilege_type, g.is_grantable),
         null::text
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    cross join lateral aclexplode(coalesce(c.relacl,
           acldefault(case when c.relkind = 'S' then 's' else 'r' end::"char", c.relowner))) g
   where n.nspname = 'public' and c.relkind in ('r', 'p', 'v', 'm', 'S')
)

select i.grupo, i.item, i.definicao
  from itens i
 order by i.grupo, i.item;
