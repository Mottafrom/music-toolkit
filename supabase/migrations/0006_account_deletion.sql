-- =====================================================================
-- 0006 · Exclusão da própria conta (direito do usuário / LGPD)
-- =====================================================================
-- O frontend não pode apagar linhas de auth.users (e não deve). Esta função
-- permite que o usuário logado apague SOMENTE a si mesmo. O "on delete cascade"
-- das outras tabelas remove perfil, preferências e favoritos automaticamente.
-- =====================================================================

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
