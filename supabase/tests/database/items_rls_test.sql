begin;
select plan(9);

insert into auth.users (id, email)
values
  ('11111111-1111-4111-8111-111111111111', 'a@example.com'),
  ('22222222-2222-4222-8222-222222222222', 'b@example.com');

create function pg_temp.test_items_rls() returns setof text language plpgsql as $$
declare
  v_item uuid;
  v_affected integer;
begin
  set local role authenticated;
  set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';

  insert into public.items (kind, title, url)
  values ('link', 'Link A', 'https://A.Example.com/Path/?b=2&a=1#top')
  returning id into v_item;

  return next is(
    (select domain from public.items where id = v_item),
    'a.example.com',
    'domínio é derivado no banco'
  );
  return next is(
    (select normalized_url from public.items where id = v_item),
    'https://a.example.com/Path?a=1&b=2',
    'URL canônica remove fragmento, barra final e ordena query'
  );
  return next is(
    (select count(*)::int from public.items where id = v_item),
    1,
    'A vê item próprio'
  );

  set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';

  return next is(
    (select count(*)::int from public.items where id = v_item),
    0,
    'B não vê item de A'
  );
  update public.items set title = 'Hack' where id = v_item;
  get diagnostics v_affected = row_count;
  return next is(v_affected, 0, 'B não atualiza item de A');
  delete from public.items where id = v_item;
  get diagnostics v_affected = row_count;
  return next is(v_affected, 0, 'B não exclui item de A');
  return next throws_ok(
    $sql$
      insert into public.items (owner_id, kind, title, url)
      values (
        '11111111-1111-4111-8111-111111111111',
        'link',
        'Invasão',
        'https://example.com/'
      )
    $sql$,
    '42501',
    null,
    'B não insere item com owner_id de A'
  );

  set local role anon;
  set local request.jwt.claim.sub = '';

  return next is(
    (select count(*)::int from public.items),
    0,
    'anon não vê itens'
  );
  return next throws_ok(
    $sql$
      insert into public.items (kind, title, url)
      values ('link', 'Anon', 'https://example.com/')
    $sql$,
    '42501',
    null,
    'anon não insere item'
  );
end $$;

select * from pg_temp.test_items_rls();

select * from finish();
rollback;
