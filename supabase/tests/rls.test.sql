-- =====================================================================
-- Teste de segurança (RLS) com DOIS usuários fictícios.
-- Rode no SQL Editor do Supabase DEPOIS das migrations 0001-0006.
-- Tudo roda dentro de uma transação que termina em ROLLBACK:
-- não deixa nenhum dado para trás.
-- Resultado esperado: várias linhas "OK - ..." e nenhum erro.
-- =====================================================================
begin;

-- Dois usuários de teste (o trigger cria os perfis automaticamente).
insert into auth.users (id, email)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'usuario.a@teste.local'),
       ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'usuario.b@teste.local');

do $$
declare n integer;
begin
  select count(*) into n from public.profiles
   where id in ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa','bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb');
  if n <> 2 then raise exception 'FALHA: perfis não foram criados pelo trigger (%).', n; end if;
  raise notice 'OK - trigger criou os 2 perfis';
end $$;

-- ---------------------------------------------------------------------
-- Como o USUÁRIO A
-- ---------------------------------------------------------------------
do $$
declare n integer; affected integer;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa","role":"authenticated"}', true);
  set local role authenticated;

  -- A só enxerga o próprio perfil
  select count(*) into n from public.profiles;
  if n <> 1 then raise exception 'FALHA: A enxerga % perfis (esperado 1).', n; end if;
  raise notice 'OK - A só vê o próprio perfil';

  -- A não consegue alterar o perfil de B (0 linhas afetadas, sem erro)
  update public.profiles set display_name = 'hackeado'
   where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FALHA: A alterou perfil de B.'; end if;
  raise notice 'OK - A não altera perfil de B';

  -- A altera o próprio perfil
  update public.profiles set display_name = 'Ana', username = 'ana_music'
   where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'FALHA: A não conseguiu editar o próprio perfil.'; end if;
  raise notice 'OK - A edita o próprio perfil';

  -- A não consegue criar favorito em nome de B
  begin
    insert into public.favorites (user_id, item_type, item_key, title)
    values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'scale', 'E:minor:standard', 'Invasão');
    raise exception 'FALHA: A inseriu favorito para B.';
  exception when insufficient_privilege then
    raise notice 'OK - A não insere favorito em nome de B';
  end;

  -- A cria os próprios favoritos
  insert into public.favorites (user_id, item_type, item_key, title, payload)
  values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'scale', 'E:minor:standard',
          'E Menor natural', '{"root":"E","scaleId":"minor"}');
  raise notice 'OK - A cria favorito';

  -- Formato inválido de tipo é rejeitado
  begin
    insert into public.favorites (item_type, item_key, title) values ('TIPO INVÁLIDO', 'x', 'x');
    raise exception 'FALHA: item_type inválido aceito.';
  exception when check_violation then
    raise notice 'OK - item_type inválido rejeitado';
  end;

  -- Payload grande demais é rejeitado
  begin
    insert into public.favorites (item_type, item_key, title, payload)
    values ('scale', 'grande', 'grande', jsonb_build_object('x', repeat('a', 5000)));
    raise exception 'FALHA: payload gigante aceito.';
  exception when check_violation then
    raise notice 'OK - payload > 4 KB rejeitado';
  end;

  -- Username inválido é rejeitado
  begin
    update public.profiles set username = 'A B!' where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
    raise exception 'FALHA: username inválido aceito.';
  exception when check_violation then
    raise notice 'OK - username inválido rejeitado';
  end;

  -- Preferências: A grava as suas
  insert into public.user_preferences (user_id, root, scale_id) values (auth.uid(), 'A', 'dorian');
  raise notice 'OK - A grava preferências';

  -- Valor inválido de tônica é rejeitado
  begin
    update public.user_preferences set root = 'H';
    raise exception 'FALHA: tônica inválida aceita.';
  exception when check_violation then
    raise notice 'OK - tônica inválida rejeitada';
  end;

  reset role;
end $$;

-- ---------------------------------------------------------------------
-- Como o USUÁRIO B
-- ---------------------------------------------------------------------
do $$
declare n integer; affected integer;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
  set local role authenticated;

  select count(*) into n from public.favorites;
  if n <> 0 then raise exception 'FALHA: B enxerga % favoritos de A.', n; end if;
  raise notice 'OK - B não enxerga favoritos de A';

  select count(*) into n from public.user_preferences;
  if n <> 0 then raise exception 'FALHA: B enxerga preferências de A.'; end if;
  raise notice 'OK - B não enxerga preferências de A';

  update public.favorites set title = 'hackeado';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FALHA: B alterou favorito de A.'; end if;
  raise notice 'OK - B não altera favorito de A';

  delete from public.favorites;
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'FALHA: B apagou favorito de A.'; end if;
  raise notice 'OK - B não apaga favorito de A';

  -- username já usado por A
  begin
    update public.profiles set username = 'ana_music' where id = auth.uid();
    raise exception 'FALHA: username duplicado aceito.';
  exception when unique_violation then
    raise notice 'OK - username duplicado rejeitado';
  end;

  reset role;
end $$;

-- ---------------------------------------------------------------------
-- Visitante SEM login (papel anon)
-- ---------------------------------------------------------------------
do $$
begin
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);
  set local role anon;

  begin
    perform 1 from public.favorites;
    raise exception 'FALHA: anon leu favorites.';
  exception when insufficient_privilege then
    raise notice 'OK - anon não lê favorites';
  end;

  begin
    perform 1 from public.profiles;
    raise exception 'FALHA: anon leu profiles.';
  exception when insufficient_privilege then
    raise notice 'OK - anon não lê profiles';
  end;

  reset role;
end $$;

-- ---------------------------------------------------------------------
-- Limite de 500 favoritos ativos
-- ---------------------------------------------------------------------
do $$
begin
  perform set_config('request.jwt.claims',
    '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
  set local role authenticated;

  insert into public.favorites (item_type, item_key, title)
  select 'scale', 'k' || g, 'Item ' || g from generate_series(1, 500) g;

  begin
    insert into public.favorites (item_type, item_key, title) values ('scale', 'k501', 'Item 501');
    raise exception 'FALHA: passou do limite de 500.';
  exception when sqlstate '54000' then
    raise notice 'OK - limite de 500 favoritos ativos respeitado';
  end;

  reset role;
end $$;

-- ---------------------------------------------------------------------
-- Exclusão da própria conta (cascade)
-- ---------------------------------------------------------------------
do $$
declare n integer;
begin
  perform set_config('request.jwt.claims',
    '{"sub":"bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb","role":"authenticated"}', true);
  set local role authenticated;
  perform public.delete_my_account();
  reset role;

  select count(*) into n from public.favorites where user_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  if n <> 0 then raise exception 'FALHA: favoritos de B sobraram após excluir conta.'; end if;
  select count(*) into n from public.profiles where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  if n <> 0 then raise exception 'FALHA: perfil de B sobrou após excluir conta.'; end if;
  raise notice 'OK - excluir conta apaga perfil e favoritos (cascade)';
end $$;

rollback;
