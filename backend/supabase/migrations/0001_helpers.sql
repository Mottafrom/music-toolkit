-- =====================================================================
-- 0001 · Funções auxiliares
-- =====================================================================
-- Função genérica que carimba "updated_at" a cada UPDATE.
-- O carimbo é feito pelo SERVIDOR (e não pelo navegador), porque o relógio
-- do usuário pode estar errado. Isso é essencial para a sincronização.
--
-- "set search_path = ''" é uma boa prática de segurança: impede que alguém
-- crie um objeto com nome parecido em outro schema e engane a função.
-- =====================================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
