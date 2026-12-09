-- Ejecutar en Supabase despues del esquema de public_cards_rows.sql.

alter table public.profiles
  add column if not exists email text,
  add column if not exists bio text,
  add column if not exists favorite_card_id uuid,
  add column if not exists avatar_url text;

alter table public.packs
  add column if not exists redeemed_by uuid,
  add column if not exists redeemed_at timestamptz;

alter table public.cards
  add column if not exists video_url text;

create or replace function public.handle_new_collection_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  insert into public.profiles (id, username, email)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'username'), ''),
      'user_' || left(new.id::text, 8)
    ),
    coalesce(new.email, '')
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_collection on auth.users;
create trigger on_auth_user_created_collection
  after insert on auth.users
  for each row execute procedure public.handle_new_collection_user();

create or replace function public.sync_collection_profile_email()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.profiles
    set email = new.email
    where id = new.id;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated_collection on auth.users;
create trigger on_auth_user_email_updated_collection
  after update of email on auth.users
  for each row
  when (old.email is distinct from new.email)
  execute procedure public.sync_collection_profile_email();

alter table public.cards enable row level security;
alter table public.packs enable row level security;
alter table public.profiles enable row level security;
alter table public.user_cards enable row level security;
alter table public.user_packs enable row level security;

drop policy if exists "Collection catalog is public" on public.cards;
create policy "Collection catalog is public"
  on public.cards for select
  using (true);

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert their own profile" on public.profiles;
create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "Users can read their own cards" on public.user_cards;
create policy "Users can read their own cards"
  on public.user_cards for select
  using (auth.uid() = user_id);

drop policy if exists "Users can read their own packs" on public.user_packs;
create policy "Users can read their own packs"
  on public.user_packs for select
  using (auth.uid() = user_id);

create or replace function public.redeem_pack_code(p_code text)
returns setof public.cards
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_user_id uuid;
  v_pack public.packs%rowtype;
  v_card public.cards%rowtype;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Debes iniciar sesion para canjear un codigo.';
  end if;

  select *
    into v_pack
    from public.packs
    where upper(trim(code)) = upper(trim(p_code))
    for update;

  if not found then
    raise exception 'Codigo invalido o no encontrado.';
  end if;
  if not exists (
    select 1 from public.cards where pack_id = v_pack.id
  ) then
    raise exception 'Este sobre aun no tiene cartas asignadas.';
  end if;

  if exists (
    select 1
      from public.user_packs
      where user_id = v_user_id
        and pack_id = v_pack.id
  ) then
    raise exception 'Ya has abierto este sobre.';
  end if;

  insert into public.user_packs (user_id, pack_id)
    values (v_user_id, v_pack.id);

  for v_card in
    select *
      from public.cards
      where pack_id = v_pack.id
      order by card_code
  loop
    insert into public.user_cards (
      user_id, card_id, unlocked_via_pack_id, quantity
    )
    values (v_user_id, v_card.id, v_pack.id, 1);
    return next v_card;
  end loop;

  return;
end;
$$;

revoke all on function public.redeem_pack_code(text) from public, anon;
grant execute on function public.redeem_pack_code(text) to authenticated;

delete from public.user_packs a
using public.user_packs b
where a.id > b.id
  and a.user_id = b.user_id
  and a.pack_id = b.pack_id;

create unique index if not exists user_packs_user_pack_unique
  on public.user_packs (user_id, pack_id);

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = excluded.public;

insert into storage.buckets (id, name, public)
values ('card-images', 'card-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Avatar images are public" on storage.objects;
create policy "Avatar images are public"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "Card images are public" on storage.objects;
create policy "Card images are public"
  on storage.objects for select
  using (bucket_id = 'card-images');

drop policy if exists "Users upload their own avatar" on storage.objects;
create policy "Users upload their own avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users update their own avatar" on storage.objects;
create policy "Users update their own avatar"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

notify pgrst, 'reload schema';
