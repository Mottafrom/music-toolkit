-- =====================================================================
-- 0002 · Perfis de usuário (public.profiles)
-- =====================================================================
-- O Supabase guarda e-mail/senha em auth.users (schema privado, que o
-- frontend NÃO consegue acessar). Dados "públicos do app" (nome de exibição,
-- username, avatar) ficam em public.profiles, ligados 1-para-1 ao usuário.
-- =====================================================================

create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  username     text unique,
  display_name text,
  avatar_url   text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  constraint profiles_username_format
    check (username is null or username ~ '^[a-z0-9_]{3,20}$'),
  constraint profiles_display_name_length
    check (display_name is null or char_length(display_name) between 1 and 50),
  constraint profiles_avatar_url_format
    check (avatar_url is null or (char_length(avatar_url) <= 500 and avatar_url ~ '^https://'))
);

comment on table public.profiles is 'Perfil público do app, 1-para-1 com auth.users.';

-- ---------------------------------------------------------------------
-- RLS: ligar ANTES de qualquer outra coisa.
-- Com RLS ligado e nenhuma policy, ninguém acessa nada (negado por padrão).
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;

-- Privilégios mínimos (defesa em camadas): o papel "anon" (visitante sem login)
-- não tem acesso nenhum; "authenticated" só pode o que listamos.
revoke all on public.profiles from anon, authenticated;
grant select, insert (id, username, display_name, avatar_url) on public.profiles to authenticated;
grant update (username, display_name, avatar_url) on public.profiles to authenticated;

-- "(select auth.uid())" em vez de "auth.uid()" direto: o Postgres calcula uma
-- vez por consulta em vez de uma vez por linha (mais rápido).
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- (Sem policy de DELETE: o perfil só some quando a conta é excluída — cascade.)

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Criação automática do perfil quando alguém se cadastra.
-- SECURITY DEFINER = roda com os poderes do dono da função, pois o usuário
-- recém-criado ainda não tem permissão de inserir. Por isso é CRÍTICO o
-- "set search_path = ''" e revogar a execução direta.
-- O display_name vem de dados que o usuário controla, então é sanitizado.
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    nullif(left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 50), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Perfis para usuários que já existiam antes desta migration (se houver).
insert into public.profiles (id)
select id from auth.users
on conflict (id) do nothing;
