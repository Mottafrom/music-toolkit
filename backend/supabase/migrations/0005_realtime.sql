-- =====================================================================
-- 0005 · Realtime (sincronização instantânea entre aparelhos)
-- =====================================================================
-- Adiciona as tabelas à "publication" do Supabase Realtime. O Realtime
-- respeita o RLS: cada usuário só recebe eventos das próprias linhas.
-- O bloco é "idempotente": pode rodar de novo sem dar erro.
-- =====================================================================

do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['favorites', 'user_preferences'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end;
$$;
