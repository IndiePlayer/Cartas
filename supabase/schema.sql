-- ==========================================
-- Esquema inicial: Colección de TCG
-- Ejecutar en el SQL Editor de Supabase
-- ==========================================

-- 1. Perfiles de usuario (extiende auth.users)
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  username text unique,
  avatar_url text,
  bio text,
  favorite_card_id text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.profiles enable row level security;

create policy "Perfiles públicos visibles para todos"
  on public.profiles for select
  using (true);

create policy "Usuarios pueden insertar su propio perfil"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "Usuarios pueden actualizar su propio perfil"
  on public.profiles for update
  using (auth.uid() = id);

-- Trigger para crear perfil automáticamente al registrarse
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, new.raw_user_meta_data ->> 'username');
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. Catálogo: Sets / Expansiones
create table if not exists public.sets (
  id text primary key, -- ej. 'base-set', 'expansion-1'
  name text not null,
  series text,
  release_date date,
  total_cards integer default 0,
  symbol_url text,
  logo_url text,
  created_at timestamptz default now() not null
);

alter table public.sets enable row level security;

create policy "Sets visibles públicamente"
  on public.sets for select
  using (true);

-- 3. Catálogo: Cartas
create table if not exists public.cards (
  id text primary key, -- ej. 'base-set-001'
  set_id text references public.sets(id) on delete cascade not null,
  number text not null, -- número en el set, ej. '001/102' o '1'
  name text not null,
  rarity text, -- Common, Uncommon, Rare, Holo, Ultra Rare, etc.
  card_type text, -- Tipo / Facción / Categoría
  supertype text, -- Criatura, Hechizo, Energía, etc.
  image_url text,
  image_url_hi text,
  metadata jsonb default '{}'::jsonb, -- atributos flexibles (HP, ataques, artista, descripción, etc.)
  created_at timestamptz default now() not null
);

create index if not exists idx_cards_set_id on public.cards(set_id);
create index if not exists idx_cards_name on public.cards(name);
create index if not exists idx_cards_rarity on public.cards(rarity);

alter table public.cards enable row level security;

create policy "Cartas visibles públicamente"
  on public.cards for select
  using (true);

-- 4. Colección personal del usuario
create table if not exists public.user_collections (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  card_id text references public.cards(id) on delete cascade not null,
  quantity integer not null default 1 check (quantity >= 0),
  condition text not null default 'NM', -- NM, LP, MP, HP, DMG
  variant text not null default 'normal', -- normal, foil, holo, reverse, etc.
  notes text,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  unique (user_id, card_id, condition, variant)
);

create index if not exists idx_user_collections_user_id on public.user_collections(user_id);
create index if not exists idx_user_collections_card_id on public.user_collections(card_id);

alter table public.user_collections enable row level security;

create policy "Usuarios ven su propia colección"
  on public.user_collections for select
  using (auth.uid() = user_id);

create policy "Usuarios agregan a su propia colección"
  on public.user_collections for insert
  with check (auth.uid() = user_id);

create policy "Usuarios actualizan su propia colección"
  on public.user_collections for update
  using (auth.uid() = user_id);

create policy "Usuarios eliminan de su propia colección"
  on public.user_collections for delete
  using (auth.uid() = user_id);
