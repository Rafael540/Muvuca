begin;
select plan(8);

insert into auth.users (id, email)
values
  ('11111111-1111-4111-8111-111111111111', 'pref-a@example.com'),
  ('22222222-2222-4222-8222-222222222222', 'pref-b@example.com');

create function pg_temp.test_preferences_rls() returns setof text language plpgsql as $$
declare
  v_affected integer;
begin
  set local role authenticated;
  set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';

  insert into public.user_preferences (theme) values ('dark');

  return next is(
    (select theme from public.user_preferences where owner_id = '11111111-1111-4111-8111-111111111111'),
    'dark',
    'A lê a própria preferência'
  );

  update public.user_preferences set theme = 'light' where owner_id = '11111111-1111-4111-8111-111111111111';
  return next is(
    (select theme from public.user_preferences where owner_id = '11111111-1111-4111-8111-111111111111'),
    'light',
    'A atualiza a própria preferência'
  );

  return next throws_ok(
    $sql$
      insert into public.user_preferences (owner_id, theme)
      values ('11111111-1111-4111-8111-111111111111', 'blue')
    $sql$,
    '23514',
    null,
    'tema inválido é rejeitado'
  );

  return next throws_ok(
    $sql$
      insert into public.user_preferences (owner_id, theme)
      values ('22222222-2222-4222-8222-222222222222', 'dark')
    $sql$,
    '42501',
    null,
    'A não insere preferência para B'
  );

  set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';

  return next is(
    (select count(*)::int from public.user_preferences),
    0,
    'B não vê preferência de A'
  );

  update public.user_preferences set theme = 'dark'
  where owner_id = '11111111-1111-4111-8111-111111111111';
  get diagnostics v_affected = row_count;
  return next is(v_affected, 0, 'B não atualiza preferência de A');

  set local role anon;
  set local request.jwt.claim.sub = '';

  return next is(
    (select count(*)::int from public.user_preferences),
    0,
    'anon não vê preferências'
  );

  return next throws_ok(
    $sql$
      insert into public.user_preferences (theme) values ('dark')
    $sql$,
    '42501',
    null,
    'anon não insere preferência'
  );
end $$;

select * from pg_temp.test_preferences_rls();

select * from finish();
rollback;
