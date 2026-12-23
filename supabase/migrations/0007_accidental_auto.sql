-- 0007 · Notação das notas: acrescenta o modo "auto" (nome correto por escala).
--
-- Antes: accidental só aceitava 'sharp' ou 'flat' e o padrão era 'sharp'.
-- Agora: aceita também 'auto', e 'auto' passa a ser o padrão.
-- Linhas antigas com 'sharp' viram 'auto': até a v0.8.1 não existia controle na tela,
-- então esse 'sharp' era só o valor padrão, nunca uma escolha do usuário.
-- É seguro rodar mais de uma vez.

alter table public.user_preferences drop constraint if exists prefs_accidental_valid;

update public.user_preferences set accidental = 'auto' where accidental = 'sharp';

alter table public.user_preferences
  add constraint prefs_accidental_valid check (accidental in ('auto', 'sharp', 'flat'));

alter table public.user_preferences alter column accidental set default 'auto';
