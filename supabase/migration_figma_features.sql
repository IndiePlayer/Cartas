-- ==========================================
-- Migración incremental para vistas de Figma
-- Ejecutar en el SQL Editor de Supabase si ya corriste schema.sql
-- ==========================================

-- 1. Campos de Perfil (Biografía y Carta Favorita)
alter table public.profiles
  add column if not exists bio text,
  add column if not exists favorite_card_id text references public.cards(id) on delete set null;

-- 2. Tabla de Códigos Canjeables (Sobres / Packs)
create table if not exists public.redeem_codes (
  id uuid default gen_random_uuid() primary key,
  code text unique not null,
  set_id text references public.sets(id) on delete set null,
  pack_size integer not null default 10 check (pack_size > 0),
  redeemed_by uuid references auth.users(id) on delete set null,
  redeemed_at timestamptz,
  created_at timestamptz default now() not null
);

alter table public.redeem_codes enable row level security;

create policy "Usuarios ven sus códigos ya canjeados"
  on public.redeem_codes for select
  using (auth.uid() = redeemed_by);

-- 3. Función atómica para canjear un código y entregar cartas a la colección
create or replace function public.redeem_pack_code(p_code text)
returns setof public.cards
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid;
  v_code_row public.redeem_codes%rowtype;
  v_card public.cards%rowtype;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Debes iniciar sesión para canjear un código.';
  end if;

  select * into v_code_row
  from public.redeem_codes
  where upper(trim(code)) = upper(trim(p_code))
  for update;

  if not found then
    raise exception 'Código inválido o no encontrado.';
  end if;

  if v_code_row.redeemed_by is not null then
    raise exception 'Este código ya fue reclamado.';
  end if;

  update public.redeem_codes
  set redeemed_by = v_user_id,
      redeemed_at = now()
  where id = v_code_row.id;

  for v_card in
    select *
    from public.cards
    where v_code_row.set_id is null or set_id = v_code_row.set_id
    order by random()
    limit v_code_row.pack_size
  loop
    insert into public.user_collections (user_id, card_id, quantity, condition, variant)
    values (v_user_id, v_card.id, 1, 'NM', 'normal')
    on conflict (user_id, card_id, condition, variant)
    do update set
      quantity = public.user_collections.quantity + 1,
      updated_at = now();

    return next v_card;
  end loop;

  return;
end;
$$;
