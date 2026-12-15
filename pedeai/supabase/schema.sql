-- Pedeaí: esquema do banco (Supabase / PostgreSQL), com vários restaurantes.
-- Rode este arquivo no SQL Editor do Supabase uma única vez.
--
-- Modelo:
--   * Cada restaurante tem um endereço próprio (slug): pedeai.app/r/<slug>/...
--   * A equipe (usuários do Supabase Auth) é ligada ao restaurante em `membros`.
--   * Todo dado de operação carrega restaurante_id, e as regras de linha (RLS)
--     garantem que a equipe de um restaurante nunca vê nem altera outro.
--
-- Regras de acesso:
--   * Cliente na mesa (anônimo): lê cardápio e mesas; cria pedidos e chamados
--     somente pelas funções abaixo, que calculam o preço no servidor.
--   * Equipe: lê e altera só o restaurante do qual é membro.

create extension if not exists pgcrypto;

-- Restaurantes e equipe ---------------------------------------------------------

create table if not exists restaurantes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9](-?[a-z0-9])*$' and length(slug) between 3 and 40),
  nome text not null check (length(nome) between 2 and 80),
  plano text not null default 'teste' check (plano in ('teste', 'basico', 'completo', 'cancelado')),
  criado_em timestamptz not null default now()
);

create table if not exists membros (
  restaurante_id uuid not null references restaurantes(id) on delete cascade,
  usuario_id uuid not null references auth.users(id) on delete cascade,
  papel text not null default 'equipe' check (papel in ('dono', 'equipe')),
  primary key (restaurante_id, usuario_id)
);

-- Operação ---------------------------------------------------------------------

create table if not exists categorias (
  id uuid primary key default gen_random_uuid(),
  restaurante_id uuid not null references restaurantes(id) on delete cascade,
  nome text not null,
  ordem int not null default 0
);

create table if not exists produtos (
  id uuid primary key default gen_random_uuid(),
  restaurante_id uuid not null references restaurantes(id) on delete cascade,
  categoria_id uuid references categorias(id) on delete set null,
  nome text not null,
  descricao text not null default '',
  preco int not null check (preco >= 0),            -- em centavos
  disponivel boolean not null default true
);

create table if not exists mesas (
  id uuid primary key default gen_random_uuid(),
  restaurante_id uuid not null references restaurantes(id) on delete cascade,
  numero int not null check (numero > 0),
  unique (restaurante_id, numero)
);

create table if not exists pedidos (
  id uuid primary key default gen_random_uuid(),
  restaurante_id uuid not null references restaurantes(id) on delete cascade,
  mesa int not null,
  itens jsonb not null,                              -- [{produto_id, nome, preco, quantidade, observacao}]
  observacao text not null default '',
  total int not null,
  status text not null default 'novo'
    check (status in ('novo', 'preparo', 'pronto', 'entregue')),
  fechado boolean not null default false,
  criado_em timestamptz not null default now()
);

create table if not exists chamados (
  id uuid primary key default gen_random_uuid(),
  restaurante_id uuid not null references restaurantes(id) on delete cascade,
  mesa int not null,
  tipo text not null check (tipo in ('garcom', 'conta')),
  atendido boolean not null default false,
  criado_em timestamptz not null default now()
);

create index if not exists membros_usuario on membros (usuario_id);
create index if not exists categorias_rest on categorias (restaurante_id);
create index if not exists produtos_rest on produtos (restaurante_id);
create index if not exists pedidos_abertos on pedidos (restaurante_id, fechado, criado_em);
create index if not exists pedidos_mesa on pedidos (restaurante_id, mesa, criado_em);
create index if not exists chamados_abertos on chamados (restaurante_id, atendido, criado_em);

-- Quem é da equipe -------------------------------------------------------------

create or replace function eh_membro(p_restaurante uuid)
returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from membros where restaurante_id = p_restaurante and usuario_id = auth.uid());
$$;

create or replace function eh_dono(p_restaurante uuid)
returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from membros where restaurante_id = p_restaurante and usuario_id = auth.uid() and papel = 'dono');
$$;

-- Segurança por linha ----------------------------------------------------------

alter table restaurantes enable row level security;
alter table membros      enable row level security;
alter table categorias   enable row level security;
alter table produtos     enable row level security;
alter table mesas        enable row level security;
alter table pedidos      enable row level security;
alter table chamados     enable row level security;

-- Público: o cardápio é aberto (é o que o cliente vê na mesa).
create policy "restaurante publico" on restaurantes for select using (true);
create policy "categorias publicas" on categorias  for select using (true);
create policy "produtos publicos"   on produtos    for select using (true);
create policy "mesas publicas"      on mesas       for select using (true);

-- Dono altera dados do restaurante.
create policy "dono edita restaurante" on restaurantes for update to authenticated
  using (eh_dono(id)) with check (eh_dono(id));

-- Equipe vê os colegas; dono gerencia a equipe.
create policy "equipe ve membros" on membros for select to authenticated using (eh_membro(restaurante_id));
create policy "dono gerencia membros" on membros for all to authenticated
  using (eh_dono(restaurante_id)) with check (eh_dono(restaurante_id));

-- Equipe opera o próprio restaurante.
create policy "equipe categorias" on categorias for all to authenticated
  using (eh_membro(restaurante_id)) with check (eh_membro(restaurante_id));
create policy "equipe produtos" on produtos for all to authenticated
  using (eh_membro(restaurante_id)) with check (eh_membro(restaurante_id));
create policy "equipe mesas" on mesas for all to authenticated
  using (eh_membro(restaurante_id)) with check (eh_membro(restaurante_id));
create policy "equipe pedidos" on pedidos for all to authenticated
  using (eh_membro(restaurante_id)) with check (eh_membro(restaurante_id));
create policy "equipe chamados" on chamados for all to authenticated
  using (eh_membro(restaurante_id)) with check (eh_membro(restaurante_id));

-- Funções ----------------------------------------------------------------------

-- Cadastro: o usuário logado cria um restaurante e vira dono dele,
-- já com um cardápio de exemplo e 10 mesas para começar.
create or replace function criar_restaurante(p_nome text, p_slug text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_lanches uuid;
  v_bebidas uuid;
begin
  if auth.uid() is null then
    raise exception 'Faça login para criar um restaurante';
  end if;
  if (select count(*) from membros where usuario_id = auth.uid() and papel = 'dono') >= 5 then
    raise exception 'Limite de restaurantes por conta atingido';
  end if;
  if lower(p_slug) in ('demo', 'admin', 'api', 'app', 'www', 'pedeai') then
    raise exception 'Este endereço é reservado';
  end if;
  if exists (select 1 from restaurantes where slug = lower(p_slug)) then
    raise exception 'Este endereço já está em uso';
  end if;

  insert into restaurantes (nome, slug) values (trim(p_nome), lower(p_slug)) returning id into v_id;
  insert into membros (restaurante_id, usuario_id, papel) values (v_id, auth.uid(), 'dono');

  insert into categorias (restaurante_id, nome, ordem) values (v_id, 'Lanches', 1) returning id into v_lanches;
  insert into categorias (restaurante_id, nome, ordem) values (v_id, 'Bebidas', 2) returning id into v_bebidas;
  insert into produtos (restaurante_id, categoria_id, nome, descricao, preco) values
    (v_id, v_lanches, 'X-Salada', 'Pão, hambúrguer, queijo, alface e tomate.', 2490),
    (v_id, v_bebidas, 'Refrigerante lata', '350 ml.', 690);
  insert into mesas (restaurante_id, numero) select v_id, g from generate_series(1, 10) g;

  return v_id;
end $$;

-- Cria um pedido. Preço e nome vêm do banco, nunca do celular do cliente.
create or replace function criar_pedido(p_slug text, p_mesa int, p_itens jsonb, p_observacao text default '')
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_rest uuid;
  v_itens jsonb := '[]'::jsonb;
  v_total int := 0;
  v_item jsonb;
  v_prod produtos%rowtype;
  v_qtd int;
  v_id uuid;
begin
  select id into v_rest from restaurantes where slug = p_slug and plano <> 'cancelado';
  if v_rest is null then
    raise exception 'Restaurante indisponível';
  end if;
  if not exists (select 1 from mesas where restaurante_id = v_rest and numero = p_mesa) then
    raise exception 'Mesa inexistente';
  end if;
  -- Proteção contra abuso: no máximo 10 pedidos por mesa a cada 5 minutos.
  if (select count(*) from pedidos where restaurante_id = v_rest and mesa = p_mesa
      and criado_em > now() - interval '5 minutes') >= 10 then
    raise exception 'Muitos pedidos seguidos. Aguarde um instante ou chame o garçom.';
  end if;
  if jsonb_typeof(p_itens) <> 'array' or jsonb_array_length(p_itens) = 0
     or jsonb_array_length(p_itens) > 50 then
    raise exception 'Pedido inválido';
  end if;

  for v_item in select * from jsonb_array_elements(p_itens) loop
    v_qtd := (v_item->>'quantidade')::int;
    if v_qtd is null or v_qtd < 1 or v_qtd > 50 then
      raise exception 'Quantidade inválida';
    end if;
    select * into v_prod from produtos
      where id = (v_item->>'produto_id')::uuid and restaurante_id = v_rest and disponivel;
    if not found then
      raise exception 'Produto indisponível';
    end if;
    v_itens := v_itens || jsonb_build_object(
      'produto_id', v_prod.id,
      'nome', v_prod.nome,
      'preco', v_prod.preco,
      'quantidade', v_qtd,
      'observacao', left(coalesce(v_item->>'observacao', ''), 200)
    );
    v_total := v_total + v_prod.preco * v_qtd;
  end loop;

  insert into pedidos (restaurante_id, mesa, itens, observacao, total)
    values (v_rest, p_mesa, v_itens, left(coalesce(p_observacao, ''), 300), v_total)
    returning id into v_id;
  return v_id;
end $$;

-- Chama o garçom ou pede a conta. Ignora repetição enquanto há um chamado aberto.
create or replace function chamar(p_slug text, p_mesa int, p_tipo text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_rest uuid;
begin
  select id into v_rest from restaurantes where slug = p_slug and plano <> 'cancelado';
  if v_rest is null or not exists (select 1 from mesas where restaurante_id = v_rest and numero = p_mesa) then
    raise exception 'Mesa inexistente';
  end if;
  if p_tipo not in ('garcom', 'conta') then
    raise exception 'Tipo inválido';
  end if;
  if not exists (select 1 from chamados where restaurante_id = v_rest and mesa = p_mesa and tipo = p_tipo and not atendido) then
    insert into chamados (restaurante_id, mesa, tipo) values (v_rest, p_mesa, p_tipo);
  end if;
end $$;

-- O cliente acompanha só os pedidos que ele mesmo fez (pelos ids que guardou).
create or replace function status_pedidos(p_ids uuid[])
returns table (id uuid, status text)
language sql security definer set search_path = public stable as $$
  select id, status from pedidos where id = any(p_ids[1:50]) and not fechado;
$$;

-- Restaurantes do usuário logado (para a tela "Meus restaurantes").
create or replace function meus_restaurantes()
returns table (id uuid, slug text, nome text, papel text)
language sql security definer set search_path = public stable as $$
  select r.id, r.slug, r.nome, m.papel
  from membros m join restaurantes r on r.id = m.restaurante_id
  where m.usuario_id = auth.uid()
  order by r.nome;
$$;

revoke all on function eh_membro(uuid) from public;
revoke all on function eh_dono(uuid) from public;
revoke all on function criar_restaurante(text, text) from public;
revoke all on function criar_pedido(text, int, jsonb, text) from public;
revoke all on function chamar(text, int, text) from public;
revoke all on function status_pedidos(uuid[]) from public;
revoke all on function meus_restaurantes() from public;
grant execute on function eh_membro(uuid) to authenticated;
grant execute on function eh_dono(uuid) to authenticated;
grant execute on function criar_restaurante(text, text) to authenticated;
grant execute on function criar_pedido(text, int, jsonb, text) to anon, authenticated;
grant execute on function chamar(text, int, text) to anon, authenticated;
grant execute on function status_pedidos(uuid[]) to anon, authenticated;
grant execute on function meus_restaurantes() to authenticated;

-- Tempo real para a cozinha e o painel (respeita as regras de linha).
alter publication supabase_realtime add table pedidos, chamados, produtos, categorias, mesas;
