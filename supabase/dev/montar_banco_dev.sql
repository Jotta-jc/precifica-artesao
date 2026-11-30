-- =====================================================================
-- AteliX | Montagem do banco de DESENVOLVIMENTO
--
-- SÓ para o projeto de DESENVOLVIMENTO vazio, NUNCA na produção.
--
-- Para que serve: criar, num projeto Supabase novo e vazio, a mesma
-- estrutura do banco da produção (tabelas, regras, funções, gatilhos,
-- permissões, RLS, policies, bucket "vitrine" e suas policies).
-- Não copia nenhum dado.
--
-- Gerado a partir de supabase/migrations/ até 20261130120000
-- (baseline + 15 migrations, em ordem). O SQL de cada arquivo foi
-- copiado sem alteração; só os "begin;" e "commit;" de cada um foram
-- trocados por um comentário, porque a montagem inteira roda numa
-- transação só: se der erro, nada fica pela metade.
--
-- Como usar:
--   1. Abra o SQL Editor do projeto de DESENVOLVIMENTO (confira o nome
--      do projeto no topo da tela).
--   2. Cole este arquivo INTEIRO e clique em Run, uma vez.
--   3. Se der erro, nada foi gravado: avise antes de tentar de novo.
--   4. Depois, rode supabase/dev/comparar_estrutura.sql nos dois projetos.
--
-- A trava abaixo cancela tudo se o banco já tiver a tabela products
-- (por exemplo, se este arquivo for colado na produção por engano).
-- =====================================================================

-- Trava: banco que já tem tabelas não é montado de novo.
do $$
begin
  if to_regclass('public.products') is not null then
    raise exception 'Este banco já tem tabelas. Montagem cancelada.';
  end if;
end
$$;

begin;


-- #####################################################################
-- ARQUIVO: supabase/migrations/20261114000000_baseline_referencia.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Migration de REFERÊNCIA (baseline) do schema public
-- Data da fotografia: 14/11/2026
--
-- ATENÇÃO: NÃO EXECUTE ESTE ARQUIVO NO BANCO ATUAL.
-- As tabelas já existem. Este arquivo apenas registra, no Git, como o
-- banco está hoje, para revisão e para recriar o banco do zero no
-- futuro (por exemplo, num ambiente de testes).
--
-- Origem: consultas de leitura feitas no SQL Editor do Supabase
-- (RLS, policies, permissões, colunas, chaves, índices, gatilhos e
-- funções). O estado foi registrado COMO ESTÁ, inclusive os problemas
-- conhecidos, marcados com "PROBLEMA CONHECIDO". Eles serão corrigidos
-- em migrations próprias.
--
-- Não inclui:
--   - dados (ex.: linhas de knowledge_settings e profit_levels, que são
--     configurações globais usadas pelas calculadoras);
--   - permissões do papel service_role;
--   - o corpo exato de set_updated_at (reconstruído; ver nota abaixo).
-- =====================================================================


-- =====================================================================
-- 1. TABELAS
-- =====================================================================

create table public.artisan_profile (
  id                      uuid not null default gen_random_uuid(),
  user_id                 uuid,
  nome_marca              text,
  instagram               text,
  anos_experiencia        integer default 0,
  possui_marca            boolean default false,
  instagram_profissional  boolean default false,
  trabalha_sob_encomenda  boolean default false,
  nivel_acabamento        text default 'medio'::text,
  exclusividade           text default 'baixa'::text,
  demanda                 text default 'baixa'::text,
  created_at              timestamp with time zone default now(),
  constraint artisan_profile_pkey primary key (id)
);

create table public.business_metrics (
  id                     bigint generated always as identity,
  user_id                uuid not null,
  nivel_demanda          integer not null default 1,
  nivel_marca            integer not null default 1,
  score_artesanal        numeric default 0,
  instagram_seguidores   integer default 0,
  tiktok_seguidores      integer default 0,
  created_at             timestamp with time zone default timezone('utc'::text, now()),
  updated_at             timestamp with time zone default timezone('utc'::text, now()),
  meta_faturamento       numeric default 10000,
  dias_trabalhados       integer default 22,
  horas_por_dia          numeric default 6,
  valor_hora             numeric default 0,
  margem_minima          numeric default 20,
  margem_ideal           numeric default 100,
  multiplicador_premium  numeric default 1.25,
  peso_marca             numeric default 1,
  peso_demanda           numeric default 1,
  peso_social            numeric default 1,
  nome_empresa           text,
  constraint business_metrics_pkey primary key (id),
  constraint business_metrics_user_id_key unique (user_id)
);

create table public.clientes (
  id            uuid not null default gen_random_uuid(),
  user_id       uuid not null,
  nome          text not null,
  telefone      text,
  email         text,
  instagram     text,
  tipo_cliente  text default 'cliente'::text,
  observacoes   text,
  created_at    timestamp with time zone default now(),
  updated_at    timestamp with time zone default now(),
  constraint clientes_pkey primary key (id),
  constraint clientes_tipo_cliente_check
    check (tipo_cliente = any (array['cliente'::text, 'revendedor'::text, 'parceiro'::text]))
);

create table public.knowledge_settings (
  id           bigint generated always as identity,
  category     text not null,
  label        text not null,
  description  text,
  points       integer not null,
  active       boolean not null default true,
  created_at   timestamp with time zone not null default now(),
  constraint knowledge_settings_pkey primary key (id)
);

create table public.material_brands (
  id          bigserial,
  user_id     uuid not null,
  nome        text not null,
  ativo       boolean not null default true,
  created_at  timestamp with time zone default now(),
  updated_at  timestamp with time zone default now(),
  constraint material_brands_pkey primary key (id)
);

create table public.material_categories (
  id          bigserial,
  user_id     uuid not null,
  nome        text not null,
  ativo       boolean not null default true,
  created_at  timestamp with time zone default now(),
  updated_at  timestamp with time zone default now(),
  constraint material_categories_pkey primary key (id)
);

create table public.material_colors (
  id          bigserial,
  user_id     uuid not null,
  nome        text not null,
  codigo_hex  text,
  ativo       boolean not null default true,
  created_at  timestamp with time zone default now(),
  updated_at  timestamp with time zone default now(),
  constraint material_colors_pkey primary key (id)
);

create table public.material_movements (
  id              bigserial,
  material_id     bigint not null,
  user_id         uuid not null,
  tipo            text not null,
  quantidade      numeric not null,
  valor_total     numeric,
  observacao      text,
  created_at      timestamp with time zone default now(),
  valor_unitario  numeric,
  constraint material_movements_pkey primary key (id),
  constraint material_movements_tipo_check
    check (tipo = any (array['entrada'::text, 'saida'::text, 'ajuste'::text]))
);

create table public.material_subcategories (
  id           bigserial,
  user_id      uuid not null,
  category_id  bigint not null,
  nome         text not null,
  ativo        boolean not null default true,
  created_at   timestamp with time zone default now(),
  updated_at   timestamp with time zone default now(),
  constraint material_subcategories_pkey primary key (id)
);

create table public.material_units (
  id          bigserial,
  user_id     uuid not null,
  nome        text not null,
  sigla       text not null,
  tipo        text not null,
  ativo       boolean not null default true,
  created_at  timestamp with time zone default now(),
  updated_at  timestamp with time zone default now(),
  constraint material_units_pkey primary key (id)
);

-- PROBLEMA CONHECIDO: colunas duplicadas (estoque x estoque_atual;
-- quantidade_por_unidade x quantity_per_package). Na prática, a coluna
-- de estoque oficial é estoque_atual. user_id aceita vazio.
create table public.materials (
  id                      bigint generated always as identity,
  user_id                 uuid,
  nome                    text not null,
  categoria               text,
  unidade                 text,
  preco                   numeric not null default 0,
  estoque                 numeric default 0,
  created_at              timestamp with time zone default now(),
  quantidade_comprada     numeric default 0,
  quantidade_por_unidade  numeric default 0,
  estoque_atual           numeric default 0,
  custo_unitario          numeric,
  category_id             bigint,
  subcategory_id          bigint,
  brand_id                bigint,
  color_id                bigint,
  purchase_unit_id        bigint,
  consumption_unit_id     bigint,
  quantity_per_package    numeric default 1,
  minimum_stock           numeric default 0,
  internal_code           text,
  barcode                 text,
  location                text,
  ativo                   boolean default true,
  constraint materials_pkey primary key (id)
);

create table public.order_items (
  id              bigint generated always as identity,
  order_id        bigint not null,
  product_id      bigint not null,
  quantidade      numeric not null default 1,
  valor_unitario  numeric not null default 0,
  valor_total     numeric not null default 0,
  created_at      timestamp with time zone default now(),
  constraint order_items_pkey primary key (id)
);

create table public.orders (
  id               bigint generated always as identity,
  user_id          uuid not null,
  client_id        uuid not null,
  status           text not null default 'orcamento'::text,
  valor_total      numeric not null default 0,
  observacao       text,
  created_at       timestamp with time zone default now(),
  estoque_baixado  boolean default false,
  constraint orders_pkey primary key (id)
);

-- Gravada pela tela "Configurações IA", mas não usada em nenhum cálculo.
create table public.pricing_settings (
  id                  bigint generated always as identity,
  user_id             uuid not null,
  demand_weight       numeric default 0.08,
  brand_weight        numeric default 0.12,
  social_weight       numeric default 0.03,
  premium_multiplier  numeric default 1.25,
  ai_multiplier       numeric default 1.15,
  labor_weight        numeric default 1.0,
  material_weight     numeric default 1.0,
  exclusivity_weight  numeric default 1.0,
  urgency_weight      numeric default 1.0,
  created_at          timestamp with time zone default now(),
  updated_at          timestamp with time zone default now(),
  constraint pricing_settings_pkey primary key (id)
);

-- Ficha técnica (em uso pelo código).
create table public.product_materials (
  id              bigint generated always as identity,
  product_id      bigint,
  material_id     bigint,
  quantidade      numeric not null default 0,
  created_at      timestamp with time zone default now(),
  custo_total     numeric,
  custo_unitario  numeric,
  unidade         text,
  constraint product_materials_pkey primary key (id)
);

-- PROBLEMA CONHECIDO: tabela sem uso no código, com colunas repetidas
-- em inglês e português.
create table public.product_pricing (
  id                   uuid not null default gen_random_uuid(),
  user_id              uuid not null,
  product_id           bigint not null,
  material_cost        numeric default 0,
  labor_cost           numeric default 0,
  packaging_cost       numeric default 0,
  extra_cost           numeric default 0,
  profit_margin        numeric default 0,
  suggested_price      numeric default 0,
  premium_price        numeric default 0,
  minimum_price        numeric default 0,
  final_price          numeric default 0,
  notes                text,
  created_at           timestamp with time zone default now(),
  updated_at           timestamp with time zone default now(),
  custo_materiais      numeric default 0,
  custo_embalagem      numeric default 0,
  custos_extras        numeric default 0,
  margem_lucro         numeric default 0,
  preco_minimo         numeric default 0,
  preco_ideal          numeric default 0,
  preco_premium        numeric default 0,
  tempo_producao       numeric default 0,
  custo_mao_obra       numeric default 0,
  pontuacao_total      integer,
  nivel_precificacao   numeric,
  margem_metodologia   numeric,
  fator_precificacao   numeric,
  preco_oficial        numeric,
  constraint product_pricing_pkey primary key (id)
);

-- PROBLEMA CONHECIDO: user_id aceita vazio e não tem chave estrangeira
-- para auth.users. "categoria" hoje recebe o id de material_categories.
create table public.products (
  id              bigint generated always as identity,
  nome            text not null,
  categoria       text,
  preco           numeric,
  created_at      timestamp with time zone default now(),
  tempo_producao  numeric default 0,
  valor_hora      numeric default 0,
  mao_obra        numeric default 0,
  preco_sugerido  numeric default 0,
  complexidade    numeric default 1,
  exclusividade   numeric default 1,
  nivel_tecnico   numeric default 1,
  user_id         uuid,
  embalagem       numeric default 0,
  custos_extras   numeric default 0,
  constraint products_pkey primary key (id)
);

create table public.profiles (
  id          uuid not null,
  email       text not null,
  full_name   text,
  avatar_url  text,
  created_at  timestamp with time zone default now(),
  constraint profiles_pkey primary key (id)
);

create table public.profit_levels (
  id                 bigint generated always as identity,
  pontos_min         integer not null,
  pontos_max         integer not null,
  nivel              numeric not null,
  margem_percentual  numeric not null,
  fator              numeric not null,
  active             boolean not null default true,
  created_at         timestamp with time zone not null default now(),
  constraint profit_levels_pkey primary key (id),
  constraint profit_levels_range_check check (pontos_min <= pontos_max)
);

-- PROBLEMA CONHECIDO: tabela de teste, a remover.
create table public.test (
  id    bigint generated always as identity,
  name  text,
  constraint test_pkey primary key (id)
);


-- =====================================================================
-- 2. CHAVES ESTRANGEIRAS
-- =====================================================================

alter table public.artisan_profile
  add constraint artisan_profile_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.clientes
  add constraint clientes_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.material_brands
  add constraint material_brands_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.material_categories
  add constraint material_categories_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.material_colors
  add constraint material_colors_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

-- PROBLEMA CONHECIDO: apagar um material apaga o histórico de estoque.
alter table public.material_movements
  add constraint material_movements_material_id_fkey
  foreign key (material_id) references public.materials(id) on delete cascade;

alter table public.material_subcategories
  add constraint material_subcategories_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.material_subcategories
  add constraint material_subcategories_category_id_fkey
  foreign key (category_id) references public.material_categories(id) on delete cascade;

alter table public.material_units
  add constraint material_units_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.materials
  add constraint materials_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.materials
  add constraint materials_brand_id_fkey
  foreign key (brand_id) references public.material_brands(id);

alter table public.materials
  add constraint materials_category_id_fkey
  foreign key (category_id) references public.material_categories(id);

alter table public.materials
  add constraint materials_color_id_fkey
  foreign key (color_id) references public.material_colors(id);

alter table public.materials
  add constraint materials_consumption_unit_id_fkey
  foreign key (consumption_unit_id) references public.material_units(id);

alter table public.materials
  add constraint materials_purchase_unit_id_fkey
  foreign key (purchase_unit_id) references public.material_units(id);

alter table public.materials
  add constraint materials_subcategory_id_fkey
  foreign key (subcategory_id) references public.material_subcategories(id);

-- PROBLEMA CONHECIDO: apagar um produto apaga itens de pedidos já vendidos.
alter table public.order_items
  add constraint order_items_product_id_fkey
  foreign key (product_id) references public.products(id) on delete cascade;

alter table public.order_items
  add constraint order_items_order_id_fkey
  foreign key (order_id) references public.orders(id) on delete cascade;

-- PROBLEMA CONHECIDO: apagar um cliente apaga todos os pedidos dele.
alter table public.orders
  add constraint orders_client_id_fkey
  foreign key (client_id) references public.clientes(id) on delete cascade;

-- PROBLEMA CONHECIDO: sem "on delete cascade"; trava a exclusão de conta.
alter table public.orders
  add constraint orders_user_id_fkey
  foreign key (user_id) references auth.users(id);

alter table public.pricing_settings
  add constraint pricing_settings_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.product_materials
  add constraint product_materials_product_id_fkey
  foreign key (product_id) references public.products(id) on delete cascade;

-- PROBLEMA CONHECIDO: apagar um material o retira das fichas técnicas.
alter table public.product_materials
  add constraint product_materials_material_id_fkey
  foreign key (material_id) references public.materials(id) on delete cascade;

alter table public.product_pricing
  add constraint product_pricing_product_id_fkey
  foreign key (product_id) references public.products(id) on delete cascade;

alter table public.product_pricing
  add constraint product_pricing_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.profiles
  add constraint profiles_id_fkey
  foreign key (id) references auth.users(id) on delete cascade;


-- =====================================================================
-- 3. ÍNDICES (além das chaves primárias e únicas, criadas acima)
-- =====================================================================

create index idx_material_brands_user          on public.material_brands using btree (user_id);
create index idx_material_categories_user      on public.material_categories using btree (user_id);
create index idx_material_colors_user          on public.material_colors using btree (user_id);
create index idx_material_subcategories_category on public.material_subcategories using btree (category_id);
create index idx_material_subcategories_user   on public.material_subcategories using btree (user_id);
create index idx_material_units_user           on public.material_units using btree (user_id);
create index idx_materials_brand               on public.materials using btree (brand_id);
create index idx_materials_category            on public.materials using btree (category_id);
create index idx_materials_color               on public.materials using btree (color_id);
create index idx_materials_subcategory         on public.materials using btree (subcategory_id);


-- =====================================================================
-- 4. FUNÇÕES
-- =====================================================================

-- NOTA: o corpo desta função foi reconstruído no formato padrão (não foi
-- lido do banco). Conferir com:
--   select pg_get_functiondef('public.set_updated_at'::regproc);
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $function$
begin
  new.updated_at = now();
  return new;
end;
$function$;

-- Corpo lido do banco em 14/11/2026.
-- PROBLEMA CONHECIDO (risco baixo): security definer sem "set search_path".
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $function$
begin

  insert into public.profiles (
    id,
    email,
    full_name,
    avatar_url
  )
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  return new;

end;
$function$;


-- =====================================================================
-- 5. GATILHOS
-- =====================================================================

create trigger handle_updated_at_material_brands
  before update on public.material_brands
  for each row execute function public.set_updated_at();

create trigger handle_updated_at_material_categories
  before update on public.material_categories
  for each row execute function public.set_updated_at();

create trigger handle_updated_at_material_colors
  before update on public.material_colors
  for each row execute function public.set_updated_at();

create trigger handle_updated_at_material_subcategories
  before update on public.material_subcategories
  for each row execute function public.set_updated_at();

create trigger handle_updated_at_material_units
  before update on public.material_units
  for each row execute function public.set_updated_at();

-- Cria o perfil quando uma nova usuária entra pela primeira vez.
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- =====================================================================
-- 6. PERMISSÕES (papéis anon e authenticated)
-- =====================================================================
-- O Supabase concede tudo a anon e authenticated por padrão em tabelas
-- novas. Para reproduzir o estado exato, primeiro tudo é revogado e
-- depois concedido como estava em 14/11/2026.

revoke all on table
  public.artisan_profile, public.business_metrics, public.clientes,
  public.knowledge_settings, public.material_brands, public.material_categories,
  public.material_colors, public.material_movements, public.material_subcategories,
  public.material_units, public.materials, public.order_items, public.orders,
  public.pricing_settings, public.product_materials, public.product_pricing,
  public.products, public.profiles, public.profit_levels, public.test
from anon, authenticated;

-- Tabelas que já seguem o padrão do projeto (só authenticated, sem anon).
grant select, insert, update, delete on table
  public.business_metrics, public.clientes, public.materials,
  public.pricing_settings, public.product_materials, public.product_pricing,
  public.products
to authenticated;

-- PROBLEMA CONHECIDO: permissão total (inclui TRUNCATE) para anon e
-- authenticated. O RLS barra as linhas, mas não controla TRUNCATE.
grant all on table
  public.artisan_profile, public.knowledge_settings, public.material_brands,
  public.material_categories, public.material_colors, public.material_movements,
  public.material_subcategories, public.material_units, public.order_items,
  public.orders, public.profiles, public.profit_levels, public.test
to anon, authenticated;


-- =====================================================================
-- 7. ROW LEVEL SECURITY (ativo em todas as tabelas)
-- =====================================================================

alter table public.artisan_profile        enable row level security;
alter table public.business_metrics       enable row level security;
alter table public.clientes               enable row level security;
alter table public.knowledge_settings     enable row level security;
alter table public.material_brands        enable row level security;
alter table public.material_categories    enable row level security;
alter table public.material_colors        enable row level security;
alter table public.material_movements     enable row level security;
alter table public.material_subcategories enable row level security;
alter table public.material_units         enable row level security;
alter table public.materials              enable row level security;
alter table public.order_items            enable row level security;
alter table public.orders                 enable row level security;
alter table public.pricing_settings       enable row level security;
alter table public.product_materials      enable row level security;
alter table public.product_pricing        enable row level security;
alter table public.products               enable row level security;
alter table public.profiles               enable row level security;
alter table public.profit_levels          enable row level security;
alter table public.test                   enable row level security;


-- =====================================================================
-- 8. POLICIES
-- =====================================================================

-- artisan_profile
create policy artisan_profile_insert on public.artisan_profile
  for insert to public
  with check (auth.uid() = user_id);

create policy artisan_profile_select on public.artisan_profile
  for select to public
  using (auth.uid() = user_id);

create policy artisan_profile_update on public.artisan_profile
  for update to public
  using (auth.uid() = user_id);

-- business_metrics
-- PROBLEMA CONHECIDO: policies duplicadas (a "manage" já cobre as demais).
create policy "Users can manage own business metrics" on public.business_metrics
  for all to public
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can insert own business metrics" on public.business_metrics
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Users can view own business metrics" on public.business_metrics
  for select to authenticated
  using (auth.uid() = user_id);

create policy "Users can update own business metrics" on public.business_metrics
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- clientes
create policy "Usuarios podem deletar seus clientes" on public.clientes
  for delete to authenticated
  using (auth.uid() = user_id);

create policy "Usuarios podem criar seus clientes" on public.clientes
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Usuarios podem visualizar seus clientes" on public.clientes
  for select to authenticated
  using (auth.uid() = user_id);

create policy "Usuarios podem atualizar seus clientes" on public.clientes
  for update to authenticated
  using (auth.uid() = user_id);

-- knowledge_settings (configuração global, somente leitura)
create policy authenticated_can_read_knowledge_settings on public.knowledge_settings
  for select to authenticated
  using (true);

-- material_brands
create policy "Users manage own brands" on public.material_brands
  for all to public
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- material_categories
create policy "Users manage own categories" on public.material_categories
  for all to public
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- material_colors
create policy "Users manage own colors" on public.material_colors
  for all to public
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- material_movements
create policy "Users can manage own movements" on public.material_movements
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- material_subcategories
create policy "Users manage own subcategories" on public.material_subcategories
  for all to public
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- material_units
create policy "Users manage own units" on public.material_units
  for all to public
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- materials
create policy materials_delete on public.materials
  for delete to public
  using (auth.uid() = user_id);

create policy materials_insert on public.materials
  for insert to public
  with check (auth.uid() = user_id);

create policy materials_select on public.materials
  for select to public
  using (auth.uid() = user_id);

create policy materials_update on public.materials
  for update to public
  using (auth.uid() = user_id);

-- order_items (protegida pelo pedido)
create policy "Users can manage own order items" on public.order_items
  for all to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id and o.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id and o.user_id = auth.uid()
  ));

-- orders
create policy "Users can manage own orders" on public.orders
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- pricing_settings
create policy "Users can delete own pricing settings" on public.pricing_settings
  for delete to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert own pricing settings" on public.pricing_settings
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Users can view own pricing settings" on public.pricing_settings
  for select to authenticated
  using (auth.uid() = user_id);

create policy "Users can update own pricing settings" on public.pricing_settings
  for update to authenticated
  using (auth.uid() = user_id);

-- product_materials (protegida pelo produto)
create policy product_materials_delete on public.product_materials
  for delete to authenticated
  using (exists (
    select 1 from public.products p
    where p.id = product_materials.product_id and p.user_id = auth.uid()
  ));

create policy product_materials_insert on public.product_materials
  for insert to authenticated
  with check (exists (
    select 1 from public.products p
    where p.id = product_materials.product_id and p.user_id = auth.uid()
  ));

create policy product_materials_select on public.product_materials
  for select to authenticated
  using (exists (
    select 1 from public.products p
    where p.id = product_materials.product_id and p.user_id = auth.uid()
  ));

create policy product_materials_update on public.product_materials
  for update to authenticated
  using (exists (
    select 1 from public.products p
    where p.id = product_materials.product_id and p.user_id = auth.uid()
  ))
  with check (exists (
    select 1 from public.products p
    where p.id = product_materials.product_id and p.user_id = auth.uid()
  ));

-- product_pricing
-- PROBLEMA CONHECIDO: policies duplicadas (a "manage" já cobre as demais).
create policy "Users can manage own pricing" on public.product_pricing
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can insert pricing" on public.product_pricing
  for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Users can view pricing" on public.product_pricing
  for select to authenticated
  using (auth.uid() = user_id);

-- products
create policy products_delete_own on public.products
  for delete to authenticated
  using (user_id = auth.uid());

create policy products_insert_own on public.products
  for insert to authenticated
  with check (user_id = auth.uid());

create policy products_select_own on public.products
  for select to authenticated
  using (user_id = auth.uid());

create policy products_update_own on public.products
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- profiles
create policy profiles_delete_own on public.profiles
  for delete to authenticated
  using (auth.uid() = id);

create policy profiles_insert_own on public.profiles
  for insert to authenticated
  with check (auth.uid() = id);

create policy profiles_select_own on public.profiles
  for select to authenticated
  using (auth.uid() = id);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- profit_levels (configuração global, somente leitura)
create policy authenticated_can_read_profit_levels on public.profit_levels
  for select to authenticated
  using (true);

-- test: RLS ativo e nenhuma policy (ninguém acessa pela API).

-- FIM DA REFERÊNCIA

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261114010000_bloqueia_exclusoes_em_cascata.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Bloqueia exclusões em cascata que apagam histórico
-- Data: 14/11/2026
-- Executar no SQL Editor do Supabase, uma única vez.
--
-- Antes: apagar cliente apagava pedidos; apagar produto apagava itens
-- de pedidos; apagar material apagava histórico de estoque e linhas de
-- ficha técnica.
-- Depois: o banco impede essas exclusões (on delete restrict).
--
-- Continuam em cascata (de propósito):
--   orders -> order_items (excluir pedido apaga seus itens)
--   products -> product_materials (excluir produto sem vendas apaga a ficha)
-- =====================================================================

-- (begin; deste arquivo removido: a montagem roda numa transação só)

alter table public.orders
  drop constraint orders_client_id_fkey,
  add constraint orders_client_id_fkey
    foreign key (client_id) references public.clientes(id) on delete restrict;

alter table public.order_items
  drop constraint order_items_product_id_fkey,
  add constraint order_items_product_id_fkey
    foreign key (product_id) references public.products(id) on delete restrict;

alter table public.product_materials
  drop constraint product_materials_material_id_fkey,
  add constraint product_materials_material_id_fkey
    foreign key (material_id) references public.materials(id) on delete restrict;

alter table public.material_movements
  drop constraint material_movements_material_id_fkey,
  add constraint material_movements_material_id_fkey
    foreign key (material_id) references public.materials(id) on delete restrict;

-- (commit; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- Para desfazer (somente se necessário), troque "restrict" por
-- "cascade" nas quatro ligações acima e execute novamente.
-- ---------------------------------------------------------------------

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261114020000_ajustes_seguranca_banco.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Ajustes de segurança do banco
-- Data: 14/11/2026
-- Executar no SQL Editor do Supabase, uma única vez.
--
-- 1. Visitante não logado (anon) perde o acesso às tabelas de negócio.
-- 2. Usuárias logadas ficam só com ler/criar/alterar/excluir
--    (sem TRUNCATE, TRIGGER e REFERENCES).
-- 3. Configurações globais (knowledge_settings, profit_levels): só leitura.
-- 4. Função de cadastro (handle_new_user) com search_path fixo.
-- 5. Remove a tabela test (vazia e sem uso). Se ela tiver alguma linha,
--    a migration inteira é cancelada.
--
-- Não altera RLS nem policies. O isolamento entre contas continua igual.
-- =====================================================================

-- (begin; deste arquivo removido: a montagem roda numa transação só)

-- 1. Visitante não logado: sem acesso
revoke all on table
  public.artisan_profile, public.knowledge_settings, public.material_brands,
  public.material_categories, public.material_colors, public.material_movements,
  public.material_subcategories, public.material_units, public.order_items,
  public.orders, public.profiles, public.profit_levels
from anon;

-- 2. Usuárias logadas: somente o necessário
revoke all on table
  public.artisan_profile, public.material_brands, public.material_categories,
  public.material_colors, public.material_movements, public.material_subcategories,
  public.material_units, public.order_items, public.orders, public.profiles
from authenticated;

grant select, insert, update, delete on table
  public.artisan_profile, public.material_brands, public.material_categories,
  public.material_colors, public.material_movements, public.material_subcategories,
  public.material_units, public.order_items, public.orders, public.profiles
to authenticated;

-- 3. Configurações globais: somente leitura
revoke all on table
  public.knowledge_settings, public.profit_levels
from authenticated;

grant select on table
  public.knowledge_settings, public.profit_levels
to authenticated;

-- 4. Função de cadastro com search_path fixo
alter function public.handle_new_user() set search_path = '';

-- 5. Remover a tabela test, somente se estiver vazia
do $$
begin
  if exists (select 1 from public.test) then
    raise exception 'A tabela test tem linhas. Migration cancelada.';
  end if;
end
$$;

drop table public.test;

-- (commit; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- Para desfazer os itens 1 a 3, use os grants registrados na referência
-- 20261114000000_baseline_referencia.sql (seção 6). Para o item 4:
--   alter function public.handle_new_user() reset search_path;
-- A tabela test não precisa ser recriada.
-- ---------------------------------------------------------------------

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261115000000_desempenho_e_limpeza_rls.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Desempenho e limpeza das regras de acesso (RLS)
-- Data: 15/11/2026
-- Executar no SQL Editor do Supabase, uma única vez.
--
-- 1. user_id obrigatório em products e materials; ligação formal com
--    auth.users em products, material_movements e business_metrics.
-- 2. Índices nas colunas usadas pelas regras de acesso e pelas ligações.
-- 3. Todas as políticas reescritas:
--    - (select auth.uid()) no lugar de auth.uid(): o banco calcula a
--      usuária uma vez por consulta, e não uma vez por linha;
--    - papel authenticated no lugar de public;
--    - políticas duplicadas removidas (business_metrics e product_pricing);
--    - UPDATE com "with check" explícito.
--
-- NÃO muda quem vê o quê: cada usuária continua vendo só os próprios dados.
-- knowledge_settings e profit_levels (leitura global) não são alterados.
-- Tudo dentro de begin/commit: ou tudo é aplicado, ou nada.
-- Conferência antes (15/11/2026): nenhuma linha sem dona ou com dona
-- inexistente em products, materials, material_movements, business_metrics.
-- =====================================================================

-- (begin; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- 1. user_id obrigatório e ligações com auth.users
-- ---------------------------------------------------------------------

alter table public.products  alter column user_id set not null;
alter table public.materials alter column user_id set not null;

alter table public.products
  add constraint products_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.material_movements
  add constraint material_movements_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

alter table public.business_metrics
  add constraint business_metrics_user_id_fkey
  foreign key (user_id) references auth.users(id) on delete cascade;

-- ---------------------------------------------------------------------
-- 2. Índices
-- ---------------------------------------------------------------------

create index if not exists idx_artisan_profile_user        on public.artisan_profile (user_id);
create index if not exists idx_clientes_user               on public.clientes (user_id);
create index if not exists idx_materials_user              on public.materials (user_id);
create index if not exists idx_material_movements_user     on public.material_movements (user_id);
create index if not exists idx_material_movements_material on public.material_movements (material_id);
create index if not exists idx_orders_user                 on public.orders (user_id);
create index if not exists idx_orders_client               on public.orders (client_id);
create index if not exists idx_order_items_order           on public.order_items (order_id);
create index if not exists idx_order_items_product         on public.order_items (product_id);
create index if not exists idx_pricing_settings_user       on public.pricing_settings (user_id);
create index if not exists idx_product_materials_product   on public.product_materials (product_id);
create index if not exists idx_product_materials_material  on public.product_materials (material_id);
create index if not exists idx_product_pricing_user        on public.product_pricing (user_id);
create index if not exists idx_product_pricing_product     on public.product_pricing (product_id);
create index if not exists idx_products_user               on public.products (user_id);

-- ---------------------------------------------------------------------
-- 3. Políticas: remover as atuais (nomes da referência de 14/11/2026)
--    Sem "if exists" de propósito: se algum nome não existir, a
--    migration inteira é cancelada e nada muda.
-- ---------------------------------------------------------------------

drop policy artisan_profile_insert on public.artisan_profile;
drop policy artisan_profile_select on public.artisan_profile;
drop policy artisan_profile_update on public.artisan_profile;

drop policy "Users can manage own business metrics" on public.business_metrics;
drop policy "Users can insert own business metrics" on public.business_metrics;
drop policy "Users can view own business metrics"   on public.business_metrics;
drop policy "Users can update own business metrics" on public.business_metrics;

drop policy "Usuarios podem deletar seus clientes"    on public.clientes;
drop policy "Usuarios podem criar seus clientes"      on public.clientes;
drop policy "Usuarios podem visualizar seus clientes" on public.clientes;
drop policy "Usuarios podem atualizar seus clientes"  on public.clientes;

drop policy "Users manage own brands"        on public.material_brands;
drop policy "Users manage own categories"    on public.material_categories;
drop policy "Users manage own colors"        on public.material_colors;
drop policy "Users manage own subcategories" on public.material_subcategories;
drop policy "Users manage own units"         on public.material_units;

drop policy "Users can manage own movements" on public.material_movements;

drop policy materials_delete on public.materials;
drop policy materials_insert on public.materials;
drop policy materials_select on public.materials;
drop policy materials_update on public.materials;

drop policy "Users can manage own order items" on public.order_items;
drop policy "Users can manage own orders"      on public.orders;

drop policy "Users can delete own pricing settings" on public.pricing_settings;
drop policy "Users can insert own pricing settings" on public.pricing_settings;
drop policy "Users can view own pricing settings"   on public.pricing_settings;
drop policy "Users can update own pricing settings" on public.pricing_settings;

drop policy product_materials_delete on public.product_materials;
drop policy product_materials_insert on public.product_materials;
drop policy product_materials_select on public.product_materials;
drop policy product_materials_update on public.product_materials;

drop policy "Users can manage own pricing" on public.product_pricing;
drop policy "Users can insert pricing"     on public.product_pricing;
drop policy "Users can view pricing"       on public.product_pricing;

drop policy products_delete_own on public.products;
drop policy products_insert_own on public.products;
drop policy products_select_own on public.products;
drop policy products_update_own on public.products;

drop policy profiles_delete_own on public.profiles;
drop policy profiles_insert_own on public.profiles;
drop policy profiles_select_own on public.profiles;
drop policy profiles_update_own on public.profiles;

-- ---------------------------------------------------------------------
-- 4. Políticas novas (todas para authenticated)
-- ---------------------------------------------------------------------

-- artisan_profile (mesmas operações de antes: ler, criar, alterar)
create policy artisan_profile_select on public.artisan_profile
  for select to authenticated
  using ((select auth.uid()) = user_id);
create policy artisan_profile_insert on public.artisan_profile
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy artisan_profile_update on public.artisan_profile
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- business_metrics (uma política só, no lugar de quatro)
create policy business_metrics_own on public.business_metrics
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- clientes
create policy clientes_select on public.clientes
  for select to authenticated
  using ((select auth.uid()) = user_id);
create policy clientes_insert on public.clientes
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy clientes_update on public.clientes
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy clientes_delete on public.clientes
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- material_brands, material_categories, material_colors,
-- material_subcategories, material_units
create policy material_brands_own on public.material_brands
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy material_categories_own on public.material_categories
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy material_colors_own on public.material_colors
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy material_subcategories_own on public.material_subcategories
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy material_units_own on public.material_units
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- material_movements
create policy material_movements_own on public.material_movements
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- materials
create policy materials_select on public.materials
  for select to authenticated
  using ((select auth.uid()) = user_id);
create policy materials_insert on public.materials
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy materials_update on public.materials
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy materials_delete on public.materials
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- order_items (protegida pelo pedido)
create policy order_items_own on public.order_items
  for all to authenticated
  using (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id and o.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.orders o
    where o.id = order_items.order_id and o.user_id = (select auth.uid())
  ));

-- orders
create policy orders_own on public.orders
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- pricing_settings
create policy pricing_settings_select on public.pricing_settings
  for select to authenticated
  using ((select auth.uid()) = user_id);
create policy pricing_settings_insert on public.pricing_settings
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy pricing_settings_update on public.pricing_settings
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy pricing_settings_delete on public.pricing_settings
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- product_materials (protegida pelo produto)
create policy product_materials_select on public.product_materials
  for select to authenticated
  using (exists (
    select 1 from public.products p
    where p.id = product_materials.product_id and p.user_id = (select auth.uid())
  ));
create policy product_materials_insert on public.product_materials
  for insert to authenticated
  with check (exists (
    select 1 from public.products p
    where p.id = product_materials.product_id and p.user_id = (select auth.uid())
  ));
create policy product_materials_update on public.product_materials
  for update to authenticated
  using (exists (
    select 1 from public.products p
    where p.id = product_materials.product_id and p.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.products p
    where p.id = product_materials.product_id and p.user_id = (select auth.uid())
  ));
create policy product_materials_delete on public.product_materials
  for delete to authenticated
  using (exists (
    select 1 from public.products p
    where p.id = product_materials.product_id and p.user_id = (select auth.uid())
  ));

-- product_pricing (uma política só, no lugar de três)
create policy product_pricing_own on public.product_pricing
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- products
create policy products_select on public.products
  for select to authenticated
  using ((select auth.uid()) = user_id);
create policy products_insert on public.products
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy products_update on public.products
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy products_delete on public.products
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- profiles (a chave é o próprio id da usuária)
create policy profiles_select on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);
create policy profiles_insert on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);
create policy profiles_update on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);
create policy profiles_delete on public.profiles
  for delete to authenticated
  using ((select auth.uid()) = id);

-- (commit; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- Resultado esperado: 39 políticas no schema public
-- (37 novas + 2 de leitura global em knowledge_settings e profit_levels).
-- Para desfazer: as políticas e ligações anteriores estão registradas em
-- 20261114000000_baseline_referencia.sql (seções 2 e 8).
-- ---------------------------------------------------------------------

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261117000000_jornada1_materiais_base.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Jornada 1 — base de dados dos materiais
-- Data: 17/11/2026
-- Executar no SQL Editor do Supabase, uma única vez.
--
-- Decisões do Juarez (17/11/2026):
--  - categorias de material = lista própria de cada artesã (material_categories),
--    com uma lista padrão de 16 categorias para todas as contas, inclusive novas;
--  - unidade de USO numa lista fixa: grama, quilo, metro, centimetro,
--    mililitro, litro, unidade, par;
--  - a artesã informa quanto vem em cada compra; o banco calcula o custo por
--    unidade de uso;
--  - estoque mínimo (coluna minimum_stock) e arquivamento (coluna ativo).
--
-- O que este arquivo faz:
--  1. Lista padrão de categorias: função, gatilho para contas novas e
--     preenchimento das contas que já existem (sem duplicar).
--  2. Colunas novas em materials: unidade_uso, quantidade_por_compra e
--     custo_por_unidade (calculada pelo banco).
--  3. Converte os dados atuais SEM mudar o custo de nenhum material:
--     quantidade_por_compra = quantidade_comprada, ou 1 quando ela é 0.
--  4. Liga cada material a uma categoria da lista (category_id).
--
-- NÃO apaga nenhuma coluna. As colunas antigas (categoria, unidade, estoque,
-- quantidade_comprada, quantidade_por_unidade, quantity_per_package,
-- custo_unitario) continuam e só sairão depois que nenhuma tela as usar.
-- Tudo dentro de begin/commit: ou tudo é aplicado, ou nada.
-- =====================================================================

-- (begin; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- 1. Categorias padrão
-- ---------------------------------------------------------------------

-- Impede categorias repetidas na mesma conta ("Fios" e "fios").
-- Se já houver repetidas, a migration inteira é cancelada.
create unique index material_categories_user_nome_unico
  on public.material_categories (user_id, lower(nome));

create or replace function public.criar_categorias_padrao(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.material_categories (user_id, nome)
  select p_user_id, padrao.nome
  from (values
    ('Alças'), ('Argolas'), ('Botões'), ('Colas'), ('Embalagens'),
    ('Etiquetas'), ('Ferragens'), ('Fios'), ('Forros'), ('Linhas'),
    ('Madeiras'), ('Mosquetões'), ('Outros'), ('Resinas'), ('Tecidos'),
    ('Zíperes')
  ) as padrao(nome)
  where not exists (
    select 1 from public.material_categories c
    where c.user_id = p_user_id and lower(c.nome) = lower(padrao.nome)
  );
end;
$function$;

-- Só o banco (gatilho e esta migration) chama a função.
revoke all on function public.criar_categorias_padrao(uuid) from public, anon, authenticated;

-- Contas novas: o gatilho de cadastro passa a criar também as categorias.
-- (mesmo corpo de antes + a chamada nova; search_path continua fixo)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin

  insert into public.profiles (
    id,
    email,
    full_name,
    avatar_url
  )
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  perform public.criar_categorias_padrao(new.id);

  return new;

end;
$function$;

-- Contas que já existem.
do $$
declare
  conta record;
begin
  for conta in select id from auth.users loop
    perform public.criar_categorias_padrao(conta.id);
  end loop;
end
$$;

-- ---------------------------------------------------------------------
-- 2. Colunas novas em materials
-- ---------------------------------------------------------------------

alter table public.materials
  add column unidade_uso text,
  add column quantidade_por_compra numeric not null default 1;

alter table public.materials
  add constraint materials_quantidade_por_compra_positiva
    check (quantidade_por_compra > 0),
  add constraint materials_minimum_stock_nao_negativo
    check (minimum_stock is null or minimum_stock >= 0);

-- ---------------------------------------------------------------------
-- 3. Conversão dos dados atuais
-- ---------------------------------------------------------------------

-- Unidade de uso a partir do texto livre de hoje.
update public.materials
set unidade_uso = case lower(trim(coalesce(unidade, '')))
  when 'kg'       then 'quilo'
  when 'quilo'    then 'quilo'
  when 'quilos'   then 'quilo'
  when 'kilo'     then 'quilo'
  when 'g'        then 'grama'
  when 'gr'       then 'grama'
  when 'grama'    then 'grama'
  when 'gramas'   then 'grama'
  when 'm'        then 'metro'
  when 'metro'    then 'metro'
  when 'metros'   then 'metro'
  when 'cm'       then 'centimetro'
  when 'ml'       then 'mililitro'
  when 'l'        then 'litro'
  when 'litro'    then 'litro'
  when 'litros'   then 'litro'
  when 'par'      then 'par'
  when 'pares'    then 'par'
  else 'unidade'  -- un, unt, unid, unidade, unitario e qualquer outro texto
end;

alter table public.materials
  alter column unidade_uso set default 'unidade',
  alter column unidade_uso set not null,
  add constraint materials_unidade_uso_valida
    check (unidade_uso in ('grama', 'quilo', 'metro', 'centimetro',
                           'mililitro', 'litro', 'unidade', 'par'));

-- Quanto vem em cada compra. Mantém o custo de hoje:
-- com quantidade comprada > 0, o preço era da compra inteira;
-- com 0, o preço era de 1 unidade.
update public.materials
set quantidade_por_compra = case
  when coalesce(quantidade_comprada, 0) > 0 then quantidade_comprada
  else 1
end;

-- Custo por unidade de uso, calculado pelo próprio banco.
alter table public.materials
  add column custo_por_unidade numeric
    generated always as (preco / quantidade_por_compra) stored;

-- ---------------------------------------------------------------------
-- 4. Ligar cada material a uma categoria da lista da própria dona
-- ---------------------------------------------------------------------

with alvo as (
  select m.id,
         m.user_id,
         case
           when lower(trim(coalesce(m.categoria, ''))) in ('fios', 'fio', 'fio náutico', 'fio nautico') then 'Fios'
           when lower(trim(coalesce(m.categoria, ''))) in ('alças', 'alcas', 'alça', 'alca') then 'Alças'
           when lower(trim(coalesce(m.categoria, ''))) in ('argolas', 'argola') then 'Argolas'
           when lower(trim(coalesce(m.categoria, ''))) in ('ziper', 'zíper', 'ziperes', 'zíperes') then 'Zíperes'
           when lower(trim(coalesce(m.categoria, ''))) in ('forro', 'forros') then 'Forros'
           when lower(trim(coalesce(m.categoria, ''))) = 'teste' then 'Outros'
           else trim(coalesce(m.categoria, ''))
         end as nome_categoria
  from public.materials m
  where m.category_id is null
)
update public.materials m
set category_id = coalesce(
  (select c.id from public.material_categories c
    where c.user_id = alvo.user_id
      and lower(c.nome) = lower(alvo.nome_categoria)),
  (select c.id from public.material_categories c
    where c.user_id = alvo.user_id
      and c.nome = 'Outros')
)
from alvo
where m.id = alvo.id;

-- (commit; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- Conferência (rodar depois, separadamente; só leitura):
--
-- select m.id, m.nome, m.categoria as categoria_antiga, c.nome as categoria_nova,
--        m.unidade as unidade_antiga, m.unidade_uso, m.preco,
--        m.quantidade_comprada, m.quantidade_por_compra, m.custo_por_unidade
-- from public.materials m
-- left join public.material_categories c on c.id = m.category_id
-- order by m.user_id, m.id;
--
-- select left(user_id::text, 8) as dona, count(*) as categorias
-- from public.material_categories group by user_id order by dona;
-- ---------------------------------------------------------------------

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261117010000_registrar_movimentacao_estoque.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Jornada 1 — registrar movimentos de estoque numa operação só
-- Data: 17/11/2026
-- Executar no SQL Editor do Supabase, uma única vez.
--
-- Decisões do Juarez (17/11/2026):
--  - compra informada em EMBALAGENS ("comprei 3 rolos"); o sistema converte
--    para a unidade de uso (3 × 150 = 450 metros);
--  - o custo do material passa a ser o ÚLTIMO PREÇO PAGO;
--  - estoque negativo é BLOQUEADO.
--
-- Tipos:
--  'entrada' (compra)  : p_quantidade = nº de embalagens; p_valor_total = valor pago
--  'saida'   (uso)     : p_quantidade = quanto saiu, na unidade de uso
--  'ajuste'  (contagem): p_quantidade = quanto a artesã contou agora (valor novo)
--
-- Tudo acontece numa única operação: grava o movimento e atualiza o
-- material juntos, ou nada. Roda com as permissões da própria usuária
-- (security invoker): as regras de acesso (RLS) continuam valendo.
--
-- Erros devolvidos (a tela traduz para português simples):
--  MATERIAL_NAO_ENCONTRADO, QUANTIDADE_INVALIDA, VALOR_INVALIDO,
--  TIPO_INVALIDO, ESTOQUE_INSUFICIENTE, SEM_DIFERENCA
-- =====================================================================

-- (begin; deste arquivo removido: a montagem roda numa transação só)

create or replace function public.registrar_movimentacao_estoque(
  p_material_id bigint,
  p_tipo        text,
  p_quantidade  numeric,
  p_valor_total numeric default null,
  p_observacao  text    default null
)
returns numeric
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_usuaria      uuid := (select auth.uid());
  v_material     record;
  v_qtd_uso      numeric;   -- quantidade na unidade de uso
  v_custo        numeric;   -- custo por unidade de uso deste movimento
  v_novo_estoque numeric;
begin
  if v_usuaria is null then
    raise exception 'MATERIAL_NAO_ENCONTRADO';
  end if;

  -- Trava a linha do material até o fim da operação (evita duas baixas
  -- ao mesmo tempo). O RLS garante que só o material da própria usuária
  -- é encontrado.
  select id, quantidade_por_compra, custo_por_unidade,
         coalesce(estoque_atual, 0) as estoque_atual
    into v_material
    from public.materials
   where id = p_material_id
     for update;

  if not found then
    raise exception 'MATERIAL_NAO_ENCONTRADO';
  end if;

  if p_quantidade is null then
    raise exception 'QUANTIDADE_INVALIDA';
  end if;

  -- ---------------- Compra ----------------
  if p_tipo = 'entrada' then
    if p_quantidade <= 0 then
      raise exception 'QUANTIDADE_INVALIDA';
    end if;
    if p_valor_total is null or p_valor_total < 0 then
      raise exception 'VALOR_INVALIDO';
    end if;

    v_qtd_uso      := p_quantidade * v_material.quantidade_por_compra;
    v_custo        := p_valor_total / v_qtd_uso;
    v_novo_estoque := v_material.estoque_atual + v_qtd_uso;

    -- Último preço pago: preço de UMA embalagem desta compra.
    update public.materials
       set estoque_atual       = v_novo_estoque,
           estoque             = v_novo_estoque,             -- coluna antiga
           preco               = p_valor_total / p_quantidade,
           quantidade_comprada = quantidade_por_compra,      -- coluna antiga
           custo_unitario      = v_custo                     -- coluna antiga
     where id = p_material_id;

    insert into public.material_movements
      (material_id, user_id, tipo, quantidade, valor_unitario, valor_total, observacao)
    values
      (p_material_id, v_usuaria, 'entrada', v_qtd_uso, v_custo, p_valor_total,
       nullif(trim(coalesce(p_observacao, '')), ''));

  -- ---------------- Uso ou perda ----------------
  elsif p_tipo = 'saida' then
    if p_quantidade <= 0 then
      raise exception 'QUANTIDADE_INVALIDA';
    end if;
    if p_quantidade > v_material.estoque_atual then
      raise exception 'ESTOQUE_INSUFICIENTE';
    end if;

    v_custo        := coalesce(v_material.custo_por_unidade, 0);
    v_novo_estoque := v_material.estoque_atual - p_quantidade;

    update public.materials
       set estoque_atual = v_novo_estoque,
           estoque       = v_novo_estoque                    -- coluna antiga
     where id = p_material_id;

    insert into public.material_movements
      (material_id, user_id, tipo, quantidade, valor_unitario, valor_total, observacao)
    values
      (p_material_id, v_usuaria, 'saida', p_quantidade, v_custo, p_quantidade * v_custo,
       nullif(trim(coalesce(p_observacao, '')), ''));

  -- ---------------- Correção de contagem ----------------
  elsif p_tipo = 'ajuste' then
    if p_quantidade < 0 then
      raise exception 'QUANTIDADE_INVALIDA';
    end if;
    if p_quantidade = v_material.estoque_atual then
      raise exception 'SEM_DIFERENCA';
    end if;

    v_custo        := coalesce(v_material.custo_por_unidade, 0);
    v_novo_estoque := p_quantidade;
    -- Guarda a DIFERENÇA (positiva = sobrou, negativa = faltou).
    v_qtd_uso      := p_quantidade - v_material.estoque_atual;

    update public.materials
       set estoque_atual = v_novo_estoque,
           estoque       = v_novo_estoque                    -- coluna antiga
     where id = p_material_id;

    insert into public.material_movements
      (material_id, user_id, tipo, quantidade, valor_unitario, valor_total, observacao)
    values
      (p_material_id, v_usuaria, 'ajuste', v_qtd_uso, v_custo, v_qtd_uso * v_custo,
       nullif(trim(coalesce(p_observacao, '')), ''));

  else
    raise exception 'TIPO_INVALIDO';
  end if;

  return v_novo_estoque;
end;
$function$;

-- Só usuárias logadas podem chamar; visitantes, não.
revoke all on function public.registrar_movimentacao_estoque(bigint, text, numeric, numeric, text)
  from public, anon;
grant execute on function public.registrar_movimentacao_estoque(bigint, text, numeric, numeric, text)
  to authenticated;

-- (commit; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- Conferência (rodar depois, separadamente; só leitura):
--
-- select p.proname, p.prosecdef as privilegio_total, p.proconfig
-- from pg_proc p join pg_namespace n on n.oid = p.pronamespace
-- where n.nspname = 'public' and p.proname = 'registrar_movimentacao_estoque';
-- (esperado: 1 linha, privilegio_total = false, search_path vazio)
-- ---------------------------------------------------------------------

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261118000000_jornada2_produtos_preco.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Jornada 2 — base de dados dos produtos e do preço
-- Data: 18/11/2026
-- Executar no SQL Editor do Supabase, uma única vez.
--
-- Metodologia de preço aprovada em 18/11/2026 (CLAUDE.md, "Jornada 2").
--
-- O que este arquivo faz:
--  A. Tabela product_categories (categoria própria de PRODUTO, separada da
--     categoria de material), com RLS e permissões só para usuárias logadas.
--  B. Função com a lista padrão de categorias de produto.
--  C. Cadastro de conta nova (handle_new_user) passa a criar também as
--     categorias de produto e a linha de configurações (business_metrics).
--  D. Contas que já existem: as mesmas categorias e a linha de configurações.
--  E. products: categoria_id, tipo (físico ou aula), nível de complexidade e
--     de exclusividade, convertidos a partir das colunas antigas.
--  F. business_metrics: custos fixos, taxas de venda, margens em FRAÇÃO
--     (0.20 = 20%) e nível/fator da marca.
--
-- NÃO apaga nenhuma coluna. As colunas antigas (products.categoria,
-- complexidade, exclusividade; business_metrics.nivel_marca) continuam,
-- por compatibilidade com as telas atuais.
-- A estrutura (tabela, colunas, regras, políticas) pode ser rodada de novo
-- sem erro. As CONVERSÕES de dados (E e F) foram pensadas para rodar uma
-- vez: rodar de novo recalcula os níveis e as margens a partir das colunas
-- antigas e desfaz alterações feitas depois pelas telas.
-- Tudo dentro de begin/commit: ou tudo é aplicado, ou nada.
-- =====================================================================

-- (begin; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- A. Categorias de produto
-- ---------------------------------------------------------------------

create table if not exists public.product_categories (
  id          bigint generated always as identity primary key,
  user_id     uuid not null default auth.uid()
              references auth.users(id) on delete cascade,
  nome        text not null,
  created_at  timestamptz default now(),
  constraint product_categories_nome_nao_vazio check (trim(nome) <> ''),
  -- Necessária para a ligação composta products(user_id, categoria_id):
  -- garante que o produto só aponta para categoria da própria dona.
  constraint product_categories_user_id_id_unico unique (user_id, id)
);

-- Impede categorias repetidas na mesma conta ("Bolsas" e "bolsas").
-- Também serve de índice em user_id (primeira coluna) para as políticas.
create unique index if not exists product_categories_user_nome_unico
  on public.product_categories (user_id, lower(nome));

alter table public.product_categories enable row level security;

drop policy if exists product_categories_select on public.product_categories;
drop policy if exists product_categories_insert on public.product_categories;
drop policy if exists product_categories_update on public.product_categories;
drop policy if exists product_categories_delete on public.product_categories;

create policy product_categories_select on public.product_categories
  for select to authenticated
  using ((select auth.uid()) = user_id);
create policy product_categories_insert on public.product_categories
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy product_categories_update on public.product_categories
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy product_categories_delete on public.product_categories
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Visitante sem acesso; usuária logada só com ler/criar/alterar/excluir.
revoke all on table public.product_categories from anon, authenticated;
grant select, insert, update, delete on table public.product_categories to authenticated;
grant all on table public.product_categories to service_role;

-- ---------------------------------------------------------------------
-- B. Lista padrão de categorias de produto
-- ---------------------------------------------------------------------

create or replace function public.criar_categorias_produto_padrao(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.product_categories (user_id, nome)
  select p_user_id, padrao.nome
  from (values
    ('Acessórios'), ('Bolsas'), ('Cachepôs'), ('Carteiras'),
    ('Decoração'), ('Outros'), ('Tapetes')
  ) as padrao(nome)
  on conflict do nothing;  -- a que já existir (mesmo nome) é ignorada
end;
$function$;

-- Só o banco (gatilho e esta migration) chama a função.
revoke all on function public.criar_categorias_produto_padrao(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- C. Cadastro de conta nova
-- ---------------------------------------------------------------------
-- Mesmo corpo da Jornada 1 (20261117000000) + categorias de produto +
-- linha de configurações em business_metrics.
-- business_metrics: a única coluna obrigatória sem padrão é user_id
-- (nivel_demanda e nivel_marca têm padrão 1), então o insert abaixo basta.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin

  insert into public.profiles (
    id,
    email,
    full_name,
    avatar_url
  )
  values (
    new.id,
    new.email,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  perform public.criar_categorias_padrao(new.id);

  perform public.criar_categorias_produto_padrao(new.id);

  insert into public.business_metrics (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;

end;
$function$;

-- ---------------------------------------------------------------------
-- D. Contas que já existem
-- ---------------------------------------------------------------------

do $$
declare
  conta record;
begin
  for conta in select id from auth.users loop
    perform public.criar_categorias_produto_padrao(conta.id);
  end loop;
end
$$;

insert into public.business_metrics (user_id)
select u.id from auth.users u
on conflict (user_id) do nothing;

-- ---------------------------------------------------------------------
-- E. Produtos: categoria própria, tipo e níveis da metodologia
-- ---------------------------------------------------------------------

alter table public.products
  add column if not exists categoria_id bigint,
  add column if not exists tipo text not null default 'fisico',
  add column if not exists nivel_complexidade text not null default 'simples',
  add column if not exists nivel_exclusividade text not null default 'regular';

alter table public.products
  drop constraint if exists products_tipo_valido,
  add constraint products_tipo_valido
    check (tipo in ('fisico', 'aula')),
  drop constraint if exists products_nivel_complexidade_valido,
  add constraint products_nivel_complexidade_valido
    check (nivel_complexidade in ('simples', 'media', 'dificil', 'autor')),
  drop constraint if exists products_nivel_exclusividade_valido,
  add constraint products_nivel_exclusividade_valido
    check (nivel_exclusividade in ('regular', 'encomenda', 'limitada', 'unica'));

-- Ligação composta: a categoria precisa ser da mesma dona do produto.
-- Ao excluir a categoria, só categoria_id vira vazio (user_id fica).
alter table public.products
  drop constraint if exists products_categoria_id_fkey,
  add constraint products_categoria_id_fkey
    foreign key (user_id, categoria_id)
    references public.product_categories (user_id, id)
    on delete set null (categoria_id);

create index if not exists idx_products_user_categoria
  on public.products (user_id, categoria_id);

-- Níveis a partir das colunas antigas (1 a 4); outro valor → padrão.
update public.products
set nivel_complexidade = case complexidade
      when 1 then 'simples'
      when 2 then 'media'
      when 3 then 'dificil'
      when 4 then 'autor'
      else 'simples'
    end,
    nivel_exclusividade = case exclusividade
      when 1 then 'regular'
      when 2 then 'encomenda'
      when 3 then 'limitada'
      when 4 then 'unica'
      else 'regular'
    end;

-- Categoria: "Bolsas", "Bolsas em Náutico" e "Bolsa pequena" → Bolsas;
-- qualquer outro texto (ou vazio) → Outros. Sempre da mesma dona.
update public.products p
set categoria_id = (
  select c.id
  from public.product_categories c
  where c.user_id = p.user_id
    and c.nome = case
      when lower(trim(coalesce(p.categoria, '')))
           in ('bolsas', 'bolsas em náutico', 'bolsas em nautico', 'bolsa pequena')
        then 'Bolsas'
      else 'Outros'
    end
)
where p.categoria_id is null;

-- ---------------------------------------------------------------------
-- F. Configurações de preço do ateliê (business_metrics)
-- ---------------------------------------------------------------------

alter table public.business_metrics
  add column if not exists custos_fixos_mensais numeric not null default 0,
  add column if not exists taxas_venda numeric not null default 0.15,
  add column if not exists marca_nivel text not null default 'comecando',
  add column if not exists marca_fator numeric not null default 1;

-- Margens passam a ser FRAÇÃO do preço de venda (0.20 = 20%).
-- Antes eram 20 e 100 e nenhuma tela usava esses valores.
update public.business_metrics
set margem_minima = 0.20,
    margem_ideal  = 0.30;

alter table public.business_metrics
  alter column margem_minima set default 0.20,
  alter column margem_ideal  set default 0.30;

-- Marca a partir do nível antigo (1 a 4); outro valor → Começando, ×1.
update public.business_metrics
set marca_nivel = case nivel_marca
      when 1 then 'comecando'
      when 2 then 'regional'
      when 3 then 'reconhecida'
      when 4 then 'referencia'
      else 'comecando'
    end,
    marca_fator = case nivel_marca
      when 1 then 1
      when 2 then 1.2
      when 3 then 1.5
      when 4 then 2
      else 1
    end;

alter table public.business_metrics
  drop constraint if exists business_metrics_custos_fixos_nao_negativo,
  add constraint business_metrics_custos_fixos_nao_negativo
    check (custos_fixos_mensais >= 0),
  drop constraint if exists business_metrics_taxas_venda_nao_negativa,
  add constraint business_metrics_taxas_venda_nao_negativa
    check (taxas_venda >= 0),
  drop constraint if exists business_metrics_margem_minima_nao_negativa,
  add constraint business_metrics_margem_minima_nao_negativa
    check (margem_minima >= 0),
  drop constraint if exists business_metrics_margens_em_ordem,
  add constraint business_metrics_margens_em_ordem
    check (margem_minima <= margem_ideal),
  drop constraint if exists business_metrics_taxas_margem_abaixo_de_100,
  add constraint business_metrics_taxas_margem_abaixo_de_100
    check (taxas_venda + margem_ideal < 1),
  drop constraint if exists business_metrics_marca_nivel_valido,
  add constraint business_metrics_marca_nivel_valido
    check (marca_nivel in ('comecando', 'regional', 'reconhecida', 'referencia')),
  drop constraint if exists business_metrics_marca_fator_positivo,
  add constraint business_metrics_marca_fator_positivo
    check (marca_fator > 0);

-- (commit; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- G. Conferência (rodar depois, separadamente; só leitura)
--
-- 1) Categorias de produto por conta (esperado: 7 em cada uma das 4):
-- select left(user_id::text, 8) as dona, count(*) as categorias
-- from public.product_categories group by user_id order by dona;
--
-- 2) Produtos com a categoria nova e os níveis convertidos:
-- select p.id, p.nome, p.categoria as categoria_antiga, c.nome as categoria_nova,
--        p.complexidade, p.nivel_complexidade,
--        p.exclusividade, p.nivel_exclusividade, p.tipo
-- from public.products p
-- left join public.product_categories c on c.id = p.categoria_id
-- order by p.user_id, p.id;
--
-- 3) Configurações das 4 contas com os campos novos (esperado: 4 linhas):
-- select left(user_id::text, 8) as dona, nome_empresa,
--        custos_fixos_mensais, taxas_venda, margem_minima, margem_ideal,
--        nivel_marca, marca_nivel, marca_fator
-- from public.business_metrics order by dona;
--
-- 4) Políticas de product_categories (esperado: 4, todas para authenticated):
-- select policyname, cmd, roles, qual, with_check
-- from pg_policies
-- where schemaname = 'public' and tablename = 'product_categories'
-- order by policyname;
-- ---------------------------------------------------------------------

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261118170000_jornada2_ficha_tecnica_arquivar.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Jornada 2 — ficha técnica protegida e arquivar produto
-- Data: 18/11/2026
-- Executar no SQL Editor do Supabase, uma única vez.
-- Antes de executar, rode as 3 consultas de conferência (só leitura)
-- entregues junto com esta migration.
--
-- O que este arquivo faz:
--  1. products.ativo: permite ARQUIVAR produto (produto vendido não pode
--     ser excluído). Os produtos que já existem ficam ativos.
--  2. Ficha técnica (product_materials) protegida por um gatilho: o
--     material precisa ser da MESMA conta do produto. Hoje o RLS da ficha
--     só confere o produto; a ligação com o material é checada pelo banco
--     sem RLS, então seria possível gravar o material de outra conta.
--     Erro devolvido: código FT001 (a tela traduz para português simples).
--  3. Sem material repetido na mesma ficha.
--  4. Quantidade da ficha maior que zero (só para linhas novas ou
--     alteradas; as antigas não são conferidas — ver NOT VALID abaixo).
--
-- Não apaga nem altera nenhum dado. Tudo dentro de begin/commit:
-- ou tudo é aplicado, ou nada.
-- =====================================================================

-- (begin; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- 1. Arquivar produto
-- ---------------------------------------------------------------------

alter table public.products
  add column if not exists ativo boolean not null default true;

-- ---------------------------------------------------------------------
-- 2. Ficha técnica: material da mesma conta do produto
-- ---------------------------------------------------------------------

-- security definer + search_path vazio + nomes completos: a função lê
-- products e materials com as permissões do dono da função, sem depender
-- do RLS da usuária. Assim ela compara as donas de verdade.
create or replace function public.conferir_dona_material_ficha()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_dona_produto  uuid;
  v_dona_material uuid;
begin
  select p.user_id into v_dona_produto
    from public.products p
   where p.id = new.product_id;

  select m.user_id into v_dona_material
    from public.materials m
   where m.id = new.material_id;

  if v_dona_produto is null
     or v_dona_material is null
     or v_dona_produto <> v_dona_material then
    -- FT001 = "Ficha Técnica": código próprio, fora das classes usadas pelo
    -- PostgreSQL e sem o prefixo PT (que o PostgREST usa para status HTTP).
    raise exception 'O material escolhido não pertence a esta conta.'
      using errcode = 'FT001';
  end if;

  return new;
end;
$function$;

-- O gatilho continua funcionando: a permissão de executar a função só é
-- conferida quando o gatilho é CRIADO (por quem roda esta migration), e
-- não a cada inserção. Revogar impede chamar a função diretamente.
revoke all on function public.conferir_dona_material_ficha() from public, anon, authenticated;

drop trigger if exists product_materials_conferir_dona on public.product_materials;

create trigger product_materials_conferir_dona
  before insert or update of product_id, material_id
  on public.product_materials
  for each row
  execute function public.conferir_dona_material_ficha();

-- ---------------------------------------------------------------------
-- 3. Sem material repetido na mesma ficha
-- ---------------------------------------------------------------------
-- Se já houver pares repetidos, a migration inteira é cancelada
-- (consulta de conferência "b").

alter table public.product_materials
  drop constraint if exists product_materials_produto_material_unico,
  add constraint product_materials_produto_material_unico
    unique (product_id, material_id);

-- ---------------------------------------------------------------------
-- 4. Quantidade maior que zero
-- ---------------------------------------------------------------------
-- NOT VALID: a regra vale para toda linha NOVA e para toda linha
-- ALTERADA daqui em diante, mas o banco não confere as linhas que já
-- existem. Assim, itens antigos com quantidade 0 não cancelam a migration.
-- (Se um item antigo com 0 for alterado, ele precisa ganhar uma
-- quantidade maior que zero.) Depois de corrigir as linhas antigas, é
-- possível rodar: alter table public.product_materials
--   validate constraint product_materials_quantidade_positiva;

alter table public.product_materials
  drop constraint if exists product_materials_quantidade_positiva,
  add constraint product_materials_quantidade_positiva
    check (quantidade > 0) not valid;

-- (commit; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- Conferência depois de executar (só leitura):
--
-- select column_name, data_type, is_nullable, column_default
-- from information_schema.columns
-- where table_schema = 'public' and table_name = 'products' and column_name = 'ativo';
--
-- select conname, convalidated
-- from pg_constraint
-- where conrelid = 'public.product_materials'::regclass
--   and conname in ('product_materials_produto_material_unico',
--                   'product_materials_quantidade_positiva');
--
-- select tgname, tgenabled
-- from pg_trigger
-- where tgrelid = 'public.product_materials'::regclass
--   and tgname = 'product_materials_conferir_dona';
-- ---------------------------------------------------------------------

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261119170000_jornada2_regras_aula.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Jornada 2 — regras de aula protegidas no banco
-- Data: 19/11/2026
-- Executar no SQL Editor do Supabase, uma única vez (pode ser rodada de
-- novo sem erro). Antes de executar, rode a conferência do PASSO 145
-- (nenhuma aula com embalagem diferente de 0 e nenhuma aula com ficha).
--
-- Decisão G7: aula não tem ficha técnica e tem embalagem 0. Hoje isso é
-- conferido só pelo código (service e formulário). Este arquivo faz o
-- banco conferir também:
--  1. Ficha técnica (product_materials) não aceita produto do tipo aula.
--     Erro devolvido: código FT002.
--  2. Produto com materiais na ficha não pode virar aula.
--     Erro devolvido: código FT003.
--  3. Aula só pode ter embalagem 0 (restrição products_aula_sem_embalagem).
--
-- Não apaga nem altera nenhum dado. Tudo dentro de begin/commit:
-- ou tudo é aplicado, ou nada.
-- =====================================================================

-- (begin; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- 1. Ficha técnica: não aceita aula
-- ---------------------------------------------------------------------

-- security definer + search_path vazio + nomes completos (mesmo padrão da
-- migration de 18/11): a função lê products com as permissões do dono da
-- função, sem depender do RLS da usuária.
create or replace function public.conferir_ficha_nao_e_aula()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_tipo text;
begin
  -- "for share" trava a linha do produto até o fim da operação: enquanto
  -- este material entra na ficha, outra operação não consegue mudar o
  -- produto para aula ao mesmo tempo (e vice-versa).
  select p.tipo into v_tipo
    from public.products p
   where p.id = new.product_id
     for share;

  if v_tipo = 'aula' then
    -- FT002 = "Ficha Técnica", erro 2 (o FT001 é o do material de outra conta).
    raise exception 'Aula não tem ficha técnica.'
      using errcode = 'FT002';
  end if;

  return new;
end;
$function$;

-- O gatilho continua funcionando: a permissão de executar a função só é
-- conferida quando o gatilho é CRIADO, e não a cada inserção. Revogar
-- impede chamar a função diretamente.
revoke all on function public.conferir_ficha_nao_e_aula() from public, anon, authenticated;

drop trigger if exists product_materials_conferir_aula on public.product_materials;

create trigger product_materials_conferir_aula
  before insert or update of product_id
  on public.product_materials
  for each row
  execute function public.conferir_ficha_nao_e_aula();

-- ---------------------------------------------------------------------
-- 2. Produto com ficha não pode virar aula
-- ---------------------------------------------------------------------

create or replace function public.conferir_aula_sem_ficha()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.tipo = 'aula'
     and old.tipo is distinct from 'aula'
     and exists (
       select 1
         from public.product_materials pm
        where pm.product_id = new.id
     ) then
    raise exception 'Para transformar em aula, tire antes os materiais da ficha técnica.'
      using errcode = 'FT003';
  end if;

  return new;
end;
$function$;

revoke all on function public.conferir_aula_sem_ficha() from public, anon, authenticated;

drop trigger if exists products_conferir_aula_sem_ficha on public.products;

create trigger products_conferir_aula_sem_ficha
  before update of tipo
  on public.products
  for each row
  execute function public.conferir_aula_sem_ficha();

-- ---------------------------------------------------------------------
-- 3. Aula só com embalagem 0
-- ---------------------------------------------------------------------
-- Nasce validada: a conferência do PASSO 145 não achou aula com embalagem
-- diferente de 0. Se houver alguma, a migration inteira é cancelada.
-- Embalagem vazia (null) conta como zero: coalesce(embalagem, 0).
-- Só é criada se ainda não existir (para poder rodar o arquivo de novo).

do $$
begin
  if not exists (
    select 1
      from pg_constraint
     where conrelid = 'public.products'::regclass
       and conname = 'products_aula_sem_embalagem'
  ) then
    alter table public.products
      add constraint products_aula_sem_embalagem
        check (tipo <> 'aula' or coalesce(embalagem, 0) = 0);
  end if;
end;
$$;

-- (commit; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- Conferência depois de executar (só leitura):
--
-- select tgname, tgenabled
-- from pg_trigger
-- where tgrelid = 'public.product_materials'::regclass
--   and tgname = 'product_materials_conferir_aula';
--
-- select tgname, tgenabled
-- from pg_trigger
-- where tgrelid = 'public.products'::regclass
--   and tgname = 'products_conferir_aula_sem_ficha';
--
-- select conname, convalidated, pg_get_constraintdef(oid) as regra
-- from pg_constraint
-- where conrelid = 'public.products'::regclass
--   and conname = 'products_aula_sem_embalagem';
-- ---------------------------------------------------------------------

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261119180000_jornada2_limpeza_tabelas_sem_uso.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Jornada 2, Etapa 9 — limpeza do banco
-- Data: 19/11/2026
-- Executar no SQL Editor do Supabase, uma única vez (pode ser rodada de
-- novo sem erro). ANTES de executar, rode as conferências do bloco
-- "Antes de executar" (só leitura), no fim deste arquivo.
--
-- O que este arquivo faz (decisão I1):
--  1. Apaga 5 tabelas que nenhuma tela usa mais (levantamento do PASSO 159:
--     nenhuma citação no código; nenhuma outra tabela aponta para elas;
--     handle_new_user não grava nelas):
--       product_pricing, pricing_settings, artisan_profile,
--       knowledge_settings, profit_levels.
--     O "drop table" apaga junto as policies (RLS), os índices, as
--     restrições e as permissões de cada tabela.
--     SEM "cascade" de propósito: se aparecer alguma dependência que não
--     conhecemos (uma view, por exemplo), o banco recusa e a migration
--     inteira é cancelada, sem apagar nada.
--  2. Valida a restrição product_materials_quantidade_positiva (criada
--     NOT VALID em 18/11): a partir daqui o banco confere também as linhas
--     antigas da ficha técnica. Se existir item com quantidade 0 ou
--     negativa, a migration inteira é cancelada.
--
-- ATENÇÃO: apagar tabela não tem volta. Os dados dessas 5 tabelas somem.
-- Se quiser guardar alguma coisa, exporte antes (Table Editor → Export).
--
-- Tudo dentro de begin/commit: ou tudo é aplicado, ou nada.
-- =====================================================================

-- (begin; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- 1. Tabelas sem uso
-- ---------------------------------------------------------------------

-- Ligada a products e a auth.users (as ligações saem junto com ela).
drop table if exists public.product_pricing;

-- Gravada só pela tela antiga /configuracoes (desligada na Etapa 8).
drop table if exists public.pricing_settings;

-- Perfil antigo do ateliê; nunca foi usado pelo código atual.
drop table if exists public.artisan_profile;

-- Configurações globais das calculadoras antigas (desligadas na Etapa 8).
drop table if exists public.knowledge_settings;
drop table if exists public.profit_levels;

-- ---------------------------------------------------------------------
-- 2. Ficha técnica: quantidade maior que zero também nas linhas antigas
-- ---------------------------------------------------------------------
-- Só valida se a restrição existir e ainda não estiver validada (para
-- poder rodar o arquivo de novo sem erro).

do $$
begin
  if exists (
    select 1
      from pg_constraint
     where conrelid = 'public.product_materials'::regclass
       and conname = 'product_materials_quantidade_positiva'
       and not convalidated
  ) then
    alter table public.product_materials
      validate constraint product_materials_quantidade_positiva;
  end if;
end;
$$;

-- (commit; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- Antes de executar (só leitura; rode cada consulta separadamente):
--
-- a) Quantas linhas cada tabela tem (para saber o que vai sumir):
-- select 'product_pricing' as tabela, count(*) from public.product_pricing
-- union all select 'pricing_settings', count(*) from public.pricing_settings
-- union all select 'artisan_profile', count(*) from public.artisan_profile
-- union all select 'knowledge_settings', count(*) from public.knowledge_settings
-- union all select 'profit_levels', count(*) from public.profit_levels;
--
-- b) Views que usam alguma dessas tabelas (esperado: nenhuma linha):
-- select view_schema, view_name, table_name
-- from information_schema.view_table_usage
-- where table_schema = 'public'
--   and table_name in ('product_pricing', 'pricing_settings', 'artisan_profile',
--                      'knowledge_settings', 'profit_levels');
--
-- c) Funções que citam essas tabelas (esperado: nenhuma linha):
-- select p.proname
-- from pg_proc p
-- join pg_namespace n on n.oid = p.pronamespace
-- where n.nspname = 'public'
--   and (p.prosrc ilike '%product_pricing%' or p.prosrc ilike '%pricing_settings%'
--        or p.prosrc ilike '%artisan_profile%' or p.prosrc ilike '%knowledge_settings%'
--        or p.prosrc ilike '%profit_levels%');
--
-- d) Itens da ficha com quantidade 0 ou negativa (esperado: 0; se não for,
--    corrija esses itens antes, senão a validação cancela a migration):
-- select count(*) from public.product_materials where quantidade <= 0;
--
-- ---------------------------------------------------------------------
-- Depois de executar (só leitura):
--
-- e) As 5 tabelas não existem mais (esperado: nenhuma linha):
-- select table_name
-- from information_schema.tables
-- where table_schema = 'public'
--   and table_name in ('product_pricing', 'pricing_settings', 'artisan_profile',
--                      'knowledge_settings', 'profit_levels');
--
-- f) A restrição da ficha está validada (esperado: convalidated = true):
-- select conname, convalidated
-- from pg_constraint
-- where conrelid = 'public.product_materials'::regclass
--   and conname = 'product_materials_quantidade_positiva';
-- ---------------------------------------------------------------------

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261119200000_jornada2_termometro_marca.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Jornada 2, Etapa 11 — termômetro da marca
-- Data: 19/11/2026
-- Executar no SQL Editor do Supabase, uma única vez (pode ser rodada de
-- novo sem erro). Depois, rode o SQL de conferência (só leitura).
--
-- O que este arquivo faz (decisões K1–K11):
--  Cria a tabela termometro_marca: as respostas do termômetro, uma linha
--  por mês por conta (histórico). A tela calcula os pontos e o nível
--  sugerido; a tabela guarda as respostas, os pontos e o nível sugerido
--  daquele mês.
--
--  NÃO altera business_metrics: o motor de preço continua usando
--  business_metrics.marca_nivel e marca_fator. O termômetro só SUGERE;
--  quem muda o nível é a artesã, pela tela.
--
-- Rodar de novo: a tabela usa "create table if not exists". Se ela já
-- existir, NADA dentro do create table é refeito: colunas e restrições
-- (checks, unique) que já existem continuam como estão, mesmo que este
-- arquivo tenha mudado. As políticas (drop + create) e as permissões são
-- refeitas sempre.
--
-- Tudo dentro de begin/commit: ou tudo é aplicado, ou nada.
-- =====================================================================

-- (begin; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- 1. Tabela
-- ---------------------------------------------------------------------

create table if not exists public.termometro_marca (
  id               bigint generated always as identity primary key,
  user_id          uuid not null default auth.uid()
                   references auth.users(id) on delete cascade,
  -- Mês da resposta, sempre no dia 1 (fuso de São Paulo, calculado na tela).
  mes              date not null,

  -- Pergunta 1: soma dos seguidores de todas as redes.
  seguidores       integer not null,
  -- Pergunta 2: peças vendidas por mês.
  vendas_mes       integer not null,
  -- Pergunta 3: espera das encomendas (faixa escolhida).
  espera           text not null,
  -- Pergunta 4: clientes que voltam a comprar (faixa escolhida).
  clientes_voltam  text not null,
  -- Pergunta 5: mídia, feiras, prêmios, aulas (sim/não).
  midia            boolean not null default false,
  feiras           boolean not null default false,
  premios          boolean not null default false,
  aulas            boolean not null default false,

  -- De onde veio cada número das perguntas 2 a 4 (automático na Jornada 3).
  origem_vendas    text not null default 'informado',
  origem_espera    text not null default 'informado',
  origem_clientes  text not null default 'informado',

  -- Resultado daquele mês (guardado: se as faixas mudarem, o histórico não muda).
  pontos           smallint not null,
  nivel_sugerido   text not null,

  created_at       timestamptz not null default now(),
  -- Preenchido pelo service a cada gravação (sem gatilho).
  updated_at       timestamptz not null default now(),

  constraint termometro_marca_mes_dia_1
    check (extract(day from mes) = 1),
  constraint termometro_marca_seguidores_nao_negativo
    check (seguidores >= 0),
  constraint termometro_marca_vendas_mes_nao_negativo
    check (vendas_mes >= 0),
  constraint termometro_marca_espera_valida
    check (espera in ('sem_espera', 'ate_1_semana', '1_a_4_semanas', 'mais_1_mes')),
  constraint termometro_marca_clientes_voltam_valido
    check (clientes_voltam in ('menos_10', '10_24', '25_49', '50_mais')),
  constraint termometro_marca_origem_vendas_valida
    check (origem_vendas in ('informado', 'automatico')),
  constraint termometro_marca_origem_espera_valida
    check (origem_espera in ('informado', 'automatico')),
  constraint termometro_marca_origem_clientes_valida
    check (origem_clientes in ('informado', 'automatico')),
  constraint termometro_marca_pontos_validos
    check (pontos between 0 and 15),
  constraint termometro_marca_nivel_sugerido_valido
    check (nivel_sugerido in ('comecando', 'regional', 'reconhecida', 'referencia')),

  -- Uma resposta por mês por conta. O índice desta regra começa por
  -- user_id e já serve às políticas (não é preciso outro índice).
  constraint termometro_marca_user_mes_unico
    unique (user_id, mes)
);

-- ---------------------------------------------------------------------
-- 2. RLS: cada conta só vê e grava as próprias linhas
-- ---------------------------------------------------------------------
-- Sem política de exclusão: nenhuma tela apaga o histórico. Ao excluir a
-- conta, as linhas somem pela ligação com auth.users (on delete cascade).

alter table public.termometro_marca enable row level security;

drop policy if exists termometro_marca_select on public.termometro_marca;
drop policy if exists termometro_marca_insert on public.termometro_marca;
drop policy if exists termometro_marca_update on public.termometro_marca;

create policy termometro_marca_select on public.termometro_marca
  for select to authenticated
  using ((select auth.uid()) = user_id);
create policy termometro_marca_insert on public.termometro_marca
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy termometro_marca_update on public.termometro_marca
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- 3. Permissões
-- ---------------------------------------------------------------------
-- Visitante sem acesso; usuária logada só com ler, criar e alterar.
-- A coluna id é "identity": o banco gera o número sem precisar de
-- permissão separada na sequência (igual a product_categories).

revoke all on table public.termometro_marca from anon, authenticated;
grant select, insert, update on table public.termometro_marca to authenticated;
grant all on table public.termometro_marca to service_role;

-- (commit; deste arquivo removido: a montagem roda numa transação só)

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261120090000_jornada3_vitrine_dados.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Jornada 3, Etapa V1 — dados da vitrine pública
-- Data: 20/11/2026
-- Executar no SQL Editor do Supabase, uma única vez (pode ser rodada de
-- novo sem erro). Depois, rode o SQL de conferência (só leitura).
--
-- O que este arquivo faz (decisões L1–L11):
--  1. Tabela vitrines: uma por conta, com o endereço público (/v/<endereco>),
--     se está publicada, WhatsApp, Instagram e um texto "sobre". Nasce
--     escondida e só pode ser publicada com WhatsApp. É criada quando a
--     artesã salva pela primeira vez (handle_new_user NÃO muda).
--  2. products: descrição, publicado, mostrar preço e prazo (pronta entrega
--     ou sob encomenda, com dias opcionais). O produto só aparece na vitrine
--     se estiver ativo, publicado e com a vitrine publicada (regra da futura
--     função pública, etapa V4). Fotos e logo ficam para a etapa V6.
--  3. Proteção (L11): tabelas, sequências e funções criadas daqui em diante
--     NÃO nascem com acesso do visitante (anon); funções novas também não
--     nascem com execute para PUBLIC (regra global) — toda função nova
--     precisa de "grant execute" explícito para authenticated (ou anon, só
--     na função da vitrine). As funções que já existem não mudam. As
--     funções de gatilho handle_new_user e set_updated_at deixam de poder
--     ser chamadas diretamente.
--
-- O visitante (anon) continua SEM acesso a nenhuma tabela. A vitrine vai
-- ler apenas por uma função própria, desenhada na etapa V4.
--
-- Rodar de novo: vitrines usa "create table if not exists" — se ela já
-- existir, colunas e restrições de dentro do create table NÃO são refeitas.
-- As colunas de products usam "add column if not exists"; as restrições de
-- products, as políticas e as permissões são refeitas sempre.
--
-- Tudo dentro de begin/commit: ou tudo é aplicado, ou nada.
-- =====================================================================

-- (begin; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- 1. Tabela vitrines
-- ---------------------------------------------------------------------

create table if not exists public.vitrines (
  id          bigint generated always as identity primary key,
  -- Uma vitrine por conta. O índice desta regra serve às políticas.
  user_id     uuid not null unique default auth.uid()
              references auth.users(id) on delete cascade,
  -- Endereço público: /v/<endereco>. Só minúsculas, números e hífens.
  endereco    text not null unique,
  publicada   boolean not null default false,
  -- Só dígitos, com DDD (e código do país, se vier): 10 a 13 dígitos.
  whatsapp    text,
  -- Usuário do Instagram, sem "@".
  instagram   text,
  sobre       text,
  created_at  timestamptz not null default now(),
  -- Preenchido pelo service a cada gravação (sem gatilho).
  updated_at  timestamptz not null default now(),

  constraint vitrines_endereco_tamanho
    check (char_length(endereco) between 3 and 40),
  constraint vitrines_endereco_formato
    check (endereco ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint vitrines_whatsapp_formato
    check (whatsapp is null or whatsapp ~ '^[0-9]{10,13}$'),
  constraint vitrines_instagram_formato
    check (instagram is null or instagram ~ '^[A-Za-z0-9._]{1,30}$'),
  constraint vitrines_sobre_tamanho
    check (sobre is null or char_length(sobre) <= 500),
  -- Publicar exige WhatsApp (é o contato da cliente com a artesã).
  constraint vitrines_publicada_com_whatsapp
    check (not publicada or whatsapp is not null)
);

alter table public.vitrines enable row level security;

-- Sem política de exclusão: nenhuma tela apaga a vitrine (ela pode só
-- ser escondida). Ao excluir a conta, a linha some pelo on delete cascade.
drop policy if exists vitrines_select on public.vitrines;
drop policy if exists vitrines_insert on public.vitrines;
drop policy if exists vitrines_update on public.vitrines;

create policy vitrines_select on public.vitrines
  for select to authenticated
  using ((select auth.uid()) = user_id);
create policy vitrines_insert on public.vitrines
  for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy vitrines_update on public.vitrines
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Visitante sem acesso; usuária logada só com ler, criar e alterar.
-- A coluna id é "identity": não precisa de permissão na sequência.
revoke all on table public.vitrines from anon, authenticated;
grant select, insert, update on table public.vitrines to authenticated;
grant all on table public.vitrines to service_role;

-- ---------------------------------------------------------------------
-- 2. Produtos: dados para a vitrine
-- ---------------------------------------------------------------------
-- Os produtos que já existem ficam: sem descrição, NÃO publicados,
-- mostrando o preço e com "pronta entrega".

alter table public.products
  add column if not exists descricao text,
  add column if not exists publicado boolean not null default false,
  add column if not exists mostrar_preco boolean not null default true,
  add column if not exists prazo text not null default 'pronta_entrega',
  add column if not exists prazo_dias integer;

alter table public.products
  drop constraint if exists products_descricao_tamanho,
  add constraint products_descricao_tamanho
    check (descricao is null or char_length(descricao) <= 1000),
  drop constraint if exists products_prazo_valido,
  add constraint products_prazo_valido
    check (prazo in ('pronta_entrega', 'sob_encomenda')),
  drop constraint if exists products_prazo_dias_intervalo,
  add constraint products_prazo_dias_intervalo
    check (prazo_dias is null or prazo_dias between 1 and 365),
  -- Dias só fazem sentido para "sob encomenda".
  drop constraint if exists products_prazo_dias_so_encomenda,
  add constraint products_prazo_dias_so_encomenda
    check (prazo_dias is null or prazo = 'sob_encomenda');

-- ---------------------------------------------------------------------
-- 3. Proteção (L11)
-- ---------------------------------------------------------------------
-- a) Objetos FUTUROS criados pelo papel postgres (o do SQL Editor) no
--    esquema public não nascem com acesso do anon. Não muda nada do que
--    já existe; cada migration continua com o seu revoke explícito.
alter default privileges for role postgres in schema public
  revoke all on tables from anon;
alter default privileges for role postgres in schema public
  revoke all on sequences from anon;
alter default privileges for role postgres in schema public
  revoke all on functions from anon;

-- Forma GLOBAL (sem "in schema"): o EXECUTE de PUBLIC em funções novas é
-- um padrão GLOBAL do Postgres, e regras por esquema só somam ao global —
-- por isso a regra acima não basta para fechá-lo. A partir de agora, toda
-- função nova criada pelo postgres nasce SEM execute para ninguém além do
-- dono: cada migration precisa de "grant execute ... to authenticated"
-- explícito (ou "to anon", só na função pública da vitrine).
alter default privileges for role postgres
  revoke execute on functions from public;

-- b) Funções de gatilho: ninguém precisa chamá-las diretamente.
--    Os gatilhos continuam funcionando: a permissão de executar a função
--    só é conferida quando o gatilho é CRIADO, não a cada disparo.
--    handle_new_user: gatilho on_auth_user_created (auth.users).
--    set_updated_at: gatilhos handle_updated_at_material_* (5 tabelas).
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- (commit; deste arquivo removido: a montagem roda numa transação só)

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261120120000_jornada3_vitrine_publica.sql
-- #####################################################################

-- Jornada 3, Vitrine V4: função pública vitrine_publica(p_endereco)
-- Única porta do anon para a vitrine (o anon não tem acesso a nenhuma tabela).
-- security definer (dono postgres) passa por cima do RLS: o filtro e a lista
-- de campos abaixo são a proteção. Nunca usar select *.
-- Devolve null para vitrine inexistente OU não publicada (não dá para saber
-- qual dos dois). Nunca devolve custos, margens, ficha, sugerido, clientes.
-- preco só sai com mostrar_preco e preco > 0 (senão null = "Preço sob consulta").
-- Aula sai sem prazo (a página também esconde pelo tipo).
-- Pode rodar de novo: create or replace mantém permissões antigas, por isso
-- o revoke + grant no fim (regra L11).

create or replace function public.vitrine_publica(p_endereco text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select jsonb_build_object(
    'endereco',    v.endereco,
    'nome_atelie', bm.nome_empresa,
    'whatsapp',    v.whatsapp,
    'instagram',   v.instagram,
    'sobre',       v.sobre,
    'produtos', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id',         p.id,
          'nome',       p.nome,
          'tipo',       p.tipo,
          'descricao',  p.descricao,
          'preco',      case when p.mostrar_preco and p.preco > 0 then p.preco end,
          'prazo',      case when p.tipo = 'aula' then null else p.prazo end,
          'prazo_dias', case when p.tipo = 'aula' then null else p.prazo_dias end
        )
        order by p.nome, p.id
      )
      from public.products p
      where p.user_id = v.user_id
        and p.ativo
        and p.publicado
    ), '[]'::jsonb)
  )
  from public.vitrines v
  left join public.business_metrics bm on bm.user_id = v.user_id
  where char_length(btrim(p_endereco)) between 3 and 40
    and v.endereco = lower(btrim(p_endereco))
    and v.publicada;
$function$;

revoke all on function public.vitrine_publica(text) from public, anon, authenticated;
grant execute on function public.vitrine_publica(text) to anon, authenticated;

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261120200000_jornada3_vitrine_fotos.sql
-- #####################################################################

-- =====================================================================
-- Precifica+ | Jornada 3, Etapa V6a — fotos dos produtos e logo do ateliê
-- Data: 20/11/2026
-- Executar no SQL Editor do Supabase. Pode ser rodada de novo sem erro.
--
-- Decisões Q1–Q4:
--  Q1 uma foto por produto (products.foto) e um logo por conta
--     (business_metrics.logo), guardados como CAMINHO do arquivo no bucket.
--  Q2 bucket público "vitrine", só JPEG, até 2 MB. Caminhos:
--       <user_id>/produtos/<id do produto>-<data-hora>.jpg
--       <user_id>/logo-<data-hora>.jpg
--     (nome novo a cada envio: a foto trocada não fica presa no cache).
--  Q3 policies do storage só para authenticated, cada conta só na própria
--     pasta (<user_id>/...). NENHUMA policy para anon: a vitrine pública
--     abre a foto pelo link público do bucket.
--  Q4 vitrine_publica passa a devolver o logo e a foto (só o caminho),
--     com revoke + grant no fim (regra L11).
--
-- Não mexe nas permissões (grant/revoke) das tabelas do schema storage.
-- Não apaga nem altera nenhum dado. Tudo dentro de begin/commit.
-- =====================================================================

-- (begin; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- 1. Colunas
-- ---------------------------------------------------------------------

alter table public.products         add column if not exists foto text;
alter table public.business_metrics add column if not exists logo text;

-- ---------------------------------------------------------------------
-- 2. Formato dos caminhos
-- ---------------------------------------------------------------------
-- O caminho tem que começar pela pasta da PRÓPRIA conta (user_id da linha):
-- uma conta não consegue apontar a foto para o arquivo de outra.

alter table public.products drop constraint if exists products_foto_formato;
alter table public.products
  add constraint products_foto_formato
    check (
      foto is null
      or (
        foto ~ '^[0-9a-f-]{36}/produtos/[0-9]+-[0-9]+\.jpg$'
        and split_part(foto, '/', 1) = user_id::text
      )
    );

alter table public.business_metrics drop constraint if exists business_metrics_logo_formato;
alter table public.business_metrics
  add constraint business_metrics_logo_formato
    check (
      logo is null
      or (
        logo ~ '^[0-9a-f-]{36}/logo-[0-9]+\.jpg$'
        and split_part(logo, '/', 1) = user_id::text
      )
    );

-- ---------------------------------------------------------------------
-- 3. Bucket "vitrine"
-- ---------------------------------------------------------------------
-- public = true: qualquer pessoa com o link abre o arquivo (leitura).
-- Enviar, trocar e apagar continuam exigindo as policies abaixo.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('vitrine', 'vitrine', true, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ---------------------------------------------------------------------
-- 4. Policies em storage.objects (só authenticated, só a própria pasta)
-- ---------------------------------------------------------------------
-- O select é exigido pelo Supabase para apagar e trocar arquivos.
-- A vitrine pública lê a foto pelo link público do bucket, sem policy
-- para anon. NUNCA criar policy de storage para anon.

drop policy if exists vitrine_fotos_select on storage.objects;
create policy vitrine_fotos_select
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'vitrine'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists vitrine_fotos_insert on storage.objects;
create policy vitrine_fotos_insert
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'vitrine'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists vitrine_fotos_update on storage.objects;
create policy vitrine_fotos_update
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'vitrine'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'vitrine'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists vitrine_fotos_delete on storage.objects;
create policy vitrine_fotos_delete
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'vitrine'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- ---------------------------------------------------------------------
-- 5. vitrine_publica com logo e foto
-- ---------------------------------------------------------------------
-- Cópia da versão de 20261120120000; só entram 'logo' (vitrine) e 'foto'
-- (produto), ambos como caminho do arquivo no bucket. A página monta o
-- link público. security definer passa por cima do RLS: o filtro e a
-- lista de campos são a proteção. Nunca usar select *.

create or replace function public.vitrine_publica(p_endereco text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select jsonb_build_object(
    'endereco',    v.endereco,
    'nome_atelie', bm.nome_empresa,
    'logo',        bm.logo,
    'whatsapp',    v.whatsapp,
    'instagram',   v.instagram,
    'sobre',       v.sobre,
    'produtos', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id',         p.id,
          'nome',       p.nome,
          'tipo',       p.tipo,
          'descricao',  p.descricao,
          'foto',       p.foto,
          'preco',      case when p.mostrar_preco and p.preco > 0 then p.preco end,
          'prazo',      case when p.tipo = 'aula' then null else p.prazo end,
          'prazo_dias', case when p.tipo = 'aula' then null else p.prazo_dias end
        )
        order by p.nome, p.id
      )
      from public.products p
      where p.user_id = v.user_id
        and p.ativo
        and p.publicado
    ), '[]'::jsonb)
  )
  from public.vitrines v
  left join public.business_metrics bm on bm.user_id = v.user_id
  where char_length(btrim(p_endereco)) between 3 and 40
    and v.endereco = lower(btrim(p_endereco))
    and v.publicada;
$function$;

-- create or replace mantém as permissões antigas: por isso revoke + grant (L11).
revoke all on function public.vitrine_publica(text) from public, anon, authenticated;
grant execute on function public.vitrine_publica(text) to anon, authenticated;

-- (commit; deste arquivo removido: a montagem roda numa transação só)

-- ---------------------------------------------------------------------
-- Conferência depois de executar (só leitura):
--
-- select column_name, data_type from information_schema.columns
-- where table_schema = 'public'
--   and ((table_name = 'products' and column_name = 'foto')
--     or (table_name = 'business_metrics' and column_name = 'logo'));
--
-- select conname, pg_get_constraintdef(oid) from pg_constraint
-- where conname in ('products_foto_formato', 'business_metrics_logo_formato');
--
-- select id, public, file_size_limit, allowed_mime_types
-- from storage.buckets where id = 'vitrine';
--
-- select policyname, cmd, roles from pg_policies
-- where schemaname = 'storage' and tablename = 'objects'
--   and policyname like 'vitrine_fotos_%';
-- (esperado: 4 linhas, todas com roles = {authenticated})
--
-- select grantee, privilege_type from information_schema.routine_privileges
-- where routine_schema = 'public' and routine_name = 'vitrine_publica';
-- (esperado: postgres, service_role, anon e authenticated; sem PUBLIC)
-- ---------------------------------------------------------------------

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261129120000_permissoes_sequencias_e_padroes.sql
-- #####################################################################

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

-- (begin; deste arquivo removido: a montagem roda numa transação só)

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

-- (commit; deste arquivo removido: a montagem roda numa transação só)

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

-- #####################################################################
-- ARQUIVO: supabase/migrations/20261130120000_etapa_v_nivel_hora.sql
-- #####################################################################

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

-- (begin; deste arquivo removido: a montagem roda numa transação só)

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

-- (commit; deste arquivo removido: a montagem roda numa transação só)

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

-- #####################################################################
-- FIM DA MONTAGEM
-- #####################################################################

commit;

-- Depois de rodar: supabase/dev/comparar_estrutura.sql, nos dois projetos.
