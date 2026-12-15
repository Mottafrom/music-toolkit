-- =====================================================================
-- 0004 · Favoritos (public.favorites)
-- =====================================================================
-- Uma tabela GENÉRICA para qualquer tipo de conteúdo:
--   item_type = 'scale' | 'chord' | 'progression' | ... (futuro)
--   item_key  = identificador natural do item (ex.: 'E:minor:standard')
--   payload   = os dados necessários para reabrir o item (jsonb)
-- Acordes e outros conteúdos entram depois SEM nova migration.
--
-- Exclusão "suave" (deleted_at): ao remover um favorito, a linha continua
-- existindo com deleted_at preenchido (uma "lápide"). Assim, um aparelho que
-- estava offline descobre, ao reconectar, que o item foi removido.
-- Sem isso, o item "ressuscitaria" no aparelho antigo.
-- =====================================================================

create table if not exists public.favorites (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid        not null references auth.users (id) on delete cascade default auth.uid(),
  item_type  text        not null,
  item_key   text        not null,
  title      text        not null,
  payload    jsonb       not null default '{}'::jsonb,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint favorites_unique_item unique (user_id, item_type, item_key),
  constraint favorites_type_format  check (item_type ~ '^[a-z][a-z_]{1,31}$'),
  constraint favorites_key_length   check (char_length(item_key) between 1 and 200),
  constraint favorites_title_length check (char_length(title) between 1 and 120),
  constraint favorites_payload_ok
    check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 4096)
);

comment on table public.favorites is 'Favoritos genéricos por usuário, com exclusão suave para sincronização.';

-- Índice usado pela sincronização ("me dê o que mudou desde X").
create index if not exists favorites_user_updated_idx
  on public.favorites (user_id, updated_at);

alter table public.favorites enable row level security;

revoke all on public.favorites from anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;
grant update (user_id, item_type, item_key, title, payload, deleted_at)
  on public.favorites to authenticated;

create policy "favorites_select_own" on public.favorites
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "favorites_insert_own" on public.favorites
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "favorites_update_own" on public.favorites
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "favorites_delete_own" on public.favorites
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create trigger favorites_set_updated_at
  before update on public.favorites
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- Limite por usuário: no máximo 500 favoritos ATIVOS (anti-abuso).
-- Roda como o próprio usuário (sem security definer), então o RLS continua
-- valendo e ele só conta as próprias linhas.
-- ---------------------------------------------------------------------
create or replace function public.enforce_favorites_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  active_count integer;
begin
  if new.deleted_at is null and (tg_op = 'INSERT' or old.deleted_at is not null) then
    select count(*) into active_count
    from public.favorites
    where user_id = new.user_id and deleted_at is null;

    if active_count >= 500 then
      raise exception 'favorites_limit_reached'
        using errcode = '54000', hint = 'Limite de 500 favoritos ativos por usuário.';
    end if;
  end if;
  return new;
end;
$$;

create trigger favorites_enforce_limit
  before insert or update on public.favorites
  for each row execute function public.enforce_favorites_limit();
