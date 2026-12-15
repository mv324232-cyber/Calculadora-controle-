-- Pedeaí: esquema do banco (Supabase / PostgreSQL)
-- Rode este arquivo no SQL Editor do Supabase uma única vez.
--
-- Regras de acesso:
--   * Cliente na mesa (anônimo): lê cardápio e mesas, cria pedidos e chamados
--     somente pelas funções abaixo, que calculam o preço no servidor.
--   * Equipe (usuário logado): lê e altera tudo.

create extension if not exists pgcrypto;

create table if not exists categorias (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  ordem int not null default 0
);

create table if not exists produtos (
  id uuid primary key default gen_random_uuid(),
  categoria_id uuid references categorias(id) on delete set null,
  nome text not null,
  descricao text not null default '',
  preco int not null check (preco >= 0),            -- em centavos
  disponivel boolean not null default true
);

create table if not exists mesas (
  id uuid primary key default gen_random_uuid(),
  numero int not null unique check (numero > 0)
);

create table if not exists pedidos (
  id uuid primary key default gen_random_uuid(),
  mesa int not null references mesas(numero) on update cascade,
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
  mesa int not null references mesas(numero) on update cascade,
  tipo text not null check (tipo in ('garcom', 'conta')),
  atendido boolean not null default false,
  criado_em timestamptz not null default now()
);

create index if not exists pedidos_abertos on pedidos (fechado, criado_em);
create index if not exists chamados_abertos on chamados (atendido, criado_em);

-- Segurança por linha ---------------------------------------------------------
alter table categorias enable row level security;
alter table produtos  enable row level security;
alter table mesas     enable row level security;
alter table pedidos   enable row level security;
alter table chamados  enable row level security;

create policy "cardapio publico" on categorias for select using (true);
create policy "produtos publicos" on produtos  for select using (true);
create policy "mesas publicas"    on mesas     for select using (true);

create policy "equipe categorias" on categorias for all to authenticated using (true) with check (true);
create policy "equipe produtos"   on produtos   for all to authenticated using (true) with check (true);
create policy "equipe mesas"      on mesas      for all to authenticated using (true) with check (true);
create policy "equipe pedidos"    on pedidos    for all to authenticated using (true) with check (true);
create policy "equipe chamados"   on chamados   for all to authenticated using (true) with check (true);

-- Funções públicas (o cliente anônimo só escreve por aqui) -------------------

-- Cria um pedido. Preço e nome vêm do banco, nunca do celular do cliente.
create or replace function criar_pedido(p_mesa int, p_itens jsonb, p_observacao text default '')
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_itens jsonb := '[]'::jsonb;
  v_total int := 0;
  v_item jsonb;
  v_prod produtos%rowtype;
  v_qtd int;
  v_id uuid;
begin
  if not exists (select 1 from mesas where numero = p_mesa) then
    raise exception 'Mesa inexistente';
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
      where id = (v_item->>'produto_id')::uuid and disponivel;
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

  insert into pedidos (mesa, itens, observacao, total)
    values (p_mesa, v_itens, left(coalesce(p_observacao, ''), 300), v_total)
    returning id into v_id;
  return v_id;
end $$;

-- Chama o garçom ou pede a conta. Ignora repetição enquanto há um chamado aberto.
create or replace function chamar(p_mesa int, p_tipo text)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from mesas where numero = p_mesa) then
    raise exception 'Mesa inexistente';
  end if;
  if p_tipo not in ('garcom', 'conta') then
    raise exception 'Tipo inválido';
  end if;
  if not exists (select 1 from chamados where mesa = p_mesa and tipo = p_tipo and not atendido) then
    insert into chamados (mesa, tipo) values (p_mesa, p_tipo);
  end if;
end $$;

-- O cliente acompanha só os pedidos que ele mesmo fez (pelos ids que guardou).
create or replace function status_pedidos(p_ids uuid[])
returns table (id uuid, status text)
language sql security definer set search_path = public stable as $$
  select id, status from pedidos where id = any(p_ids) and not fechado limit 50;
$$;

revoke all on function criar_pedido(int, jsonb, text) from public;
revoke all on function chamar(int, text) from public;
revoke all on function status_pedidos(uuid[]) from public;
grant execute on function criar_pedido(int, jsonb, text) to anon, authenticated;
grant execute on function chamar(int, text) to anon, authenticated;
grant execute on function status_pedidos(uuid[]) to anon, authenticated;

-- Tempo real para a cozinha e o painel
alter publication supabase_realtime add table pedidos, chamados, produtos, categorias, mesas;
