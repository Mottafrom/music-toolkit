-- =====================================================================
-- 0003 · Preferências individuais (public.user_preferences)
-- =====================================================================
-- Uma linha por usuário. As colunas espelham os controles da tela
-- (tônica, escala, afinação, casas...). Guardamos IDs estáveis
-- ("minor", "standard"), nunca rótulos traduzidos.
--
-- Escala e afinação NÃO têm lista fixa no banco: assim, quando você criar
-- novas escalas no frontend, não precisa de nova migration. O frontend valida
-- os IDs; o banco só garante formato e tamanho.
-- =====================================================================

create table if not exists public.user_preferences (
  user_id        uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  root           text        not null default 'E',
  scale_id       text        not null default 'minor',
  tuning_id      text        not null default 'standard',
  fret_count     smallint    not null default 12,
  scale_only     boolean     not null default false,
  selection_mode text        not null default 'single',
  accidental     text        not null default 'sharp',
  extra          jsonb       not null default '{}'::jsonb,  -- espaço para futuras preferências
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  constraint prefs_root_valid
    check (root in ('C','C#','D','D#','E','F','F#','G','G#','A','A#','B')),
  constraint prefs_scale_id_format
    check (scale_id ~ '^[A-Za-z][A-Za-z0-9_]{0,39}$'),
  constraint prefs_tuning_id_format
    check (tuning_id ~ '^[A-Za-z][A-Za-z0-9_]{0,39}$'),
  constraint prefs_fret_count_range
    check (fret_count between 12 and 36),
  constraint prefs_selection_mode_valid
    check (selection_mode in ('single','multiple')),
  constraint prefs_accidental_valid
    check (accidental in ('sharp','flat')),
  constraint prefs_extra_object_and_small
    check (jsonb_typeof(extra) = 'object' and octet_length(extra::text) <= 4096)
);

comment on table public.user_preferences is 'Preferências por usuário (1 linha por usuário).';

alter table public.user_preferences enable row level security;

revoke all on public.user_preferences from anon, authenticated;
grant select, insert, delete on public.user_preferences to authenticated;
-- O upsert do cliente atualiza estas colunas (inclui user_id por causa do ON CONFLICT).
grant update (user_id, root, scale_id, tuning_id, fret_count, scale_only, selection_mode, accidental, extra)
  on public.user_preferences to authenticated;

create policy "prefs_select_own" on public.user_preferences
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "prefs_insert_own" on public.user_preferences
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "prefs_update_own" on public.user_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "prefs_delete_own" on public.user_preferences
  for delete to authenticated
  using ((select auth.uid()) = user_id);

create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row execute function public.set_updated_at();
