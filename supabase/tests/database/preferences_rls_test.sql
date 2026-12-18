begin;
select plan(8);

insert into auth.users (id, email)
values
  ('11111111-1111-4111-8111-111111111111', 'pref-a@example.com'),
  ('22222222-2222-4222-8222-222222222222', 'pref-b@example.com');

do $$
begin
  set local role authenticated;
  set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';

  insert into public.user_preferences (theme) values ('dark');

  perform is(
    (select theme from public.user_preferences where owner_id = '11111111-1111-4111-8111-111111111111'),
    'dark',
    'A lê a própria preferência'
  );

  update public.user_preferences set theme = 'light' where owner_id = '11111111-1111-4111-8111-111111111111';
  perform is(
    (select theme from public.user_preferences where owner_id = '11111111-1111-4111-8111-111111111111'),
    'light',
    'A atualiza a própria preferência'
  );

  perform throws_ok(
    $sql$
      insert into public.user_preferences (owner_id, theme)
      values ('11111111-1111-4111-8111-111111111111', 'blue')
    $sql$,
    '23514',
    'tema inválido é rejeitado'
  );

  perform throws_ok(
    $sql$
      insert into public.user_preferences (owner_id, theme)
      values ('22222222-2222-4222-8222-222222222222', 'dark')
    $sql$,
    '42501',
    'A não insere preferência para B'
  );

  set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';

  perform is(
    (select count(*)::int from public.user_preferences),
    0,
    'B não vê preferência de A'
  );

  perform is(
    (select count(*)::int from (
      update public.user_preferences set theme = 'dark'
      where owner_id = '11111111-1111-4111-8111-111111111111'
      returning 1
    ) as changed),
    0,
    'B não atualiza preferência de A'
  );

  set local role anon;
  set local request.jwt.claim.sub = '';

  perform is(
    (select count(*)::int from public.user_preferences),
    0,
    'anon não vê preferências'
  );

  perform throws_ok(
    $sql$
      insert into public.user_preferences (theme) values ('dark')
    $sql$,
    '42501',
    'anon não insere preferência'
  );
end $$;

select * from finish();
rollback;
