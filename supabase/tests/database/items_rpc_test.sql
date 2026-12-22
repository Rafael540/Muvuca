begin;
select plan(9);

insert into auth.users (id, email)
values
  ('11111111-1111-4111-8111-111111111111', 'items-a@example.com'),
  ('22222222-2222-4222-8222-222222222222', 'items-b@example.com');

create function pg_temp.test_items_rpc() returns setof text language plpgsql as $$
declare
  v_tag_a uuid;
  v_tag_a2 uuid;
  v_tag_b uuid;
  v_item_id uuid;
  v_item2_id uuid;
begin
  -- User A setup
  set local role authenticated;
  set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';

  insert into public.tags (name) values ('A1') returning id into v_tag_a;
  insert into public.tags (name) values ('A2') returning id into v_tag_a2;

  -- User B tag
  set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
  insert into public.tags (name) values ('B1') returning id into v_tag_b;

  -- Back to A
  set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';

  v_item_id := public.create_item_with_tags(
    'link',
    'Link A',
    'desc',
    'https://example.com/a',
    null,
    array[v_tag_a, v_tag_a2, v_tag_a2]
  );

  return next ok(v_item_id is not null, 'create_item_with_tags retorna id');
  return next is(
    (select count(*)::int from public.item_tags where item_id = v_item_id),
    2,
    'create associa tags únicas'
  );

  -- update replaces tags atomically
  perform public.update_item_with_tags(
    v_item_id,
    'link',
    'Link A editado',
    null,
    'https://example.com/a2',
    null,
    array[v_tag_a2]
  );

  return next is(
    (select title from public.items where id = v_item_id),
    'Link A editado',
    'update atualiza item'
  );
  return next is(
    (select array_agg(tag_id order by tag_id) from public.item_tags where item_id = v_item_id),
    array[v_tag_a2],
    'update substitui tags (remove antigas, mantém novas)'
  );

  -- duplicate URL
  return next throws_ok(
    $sql$
      select public.create_item_with_tags(
        'link', 'Dup', null, 'https://example.com/a2', null, '{}'::uuid[]
      )
    $sql$,
    '23505',
    null,
    'URL duplicada é rejeitada'
  );

  -- atomicity: tag de outro usuário deve falhar e não criar item
  return next throws_ok(
    format(
      $sql$
        select public.create_item_with_tags(
          'link', 'Nao deve existir', null, 'https://example.com/atomic', null, array['%s']::uuid[]
        )
      $sql$,
      v_tag_b
    ),
    '42501',
    null,
    'tag de outro usuário é rejeitada por RLS'
  );

  return next is(
    (select count(*)::int from public.items where title = 'Nao deve existir'),
    0,
    'falha na associação não deixa item órfão (atomicidade)'
  );

  -- update item inexistente/sem dono
  return next throws_ok(
    $sql$
      select public.update_item_with_tags(
        '99999999-9999-4999-8999-999999999999',
        'prompt', 'X', null, null, 'conteudo', '{}'::uuid[]
      )
    $sql$,
    'P0002',
    'item_not_found',
    'update em item inexistente falha'
  );

  -- excluir item remove associações sem deixar referências órfãs
  delete from public.items where id = v_item_id;
  return next is(
    (select count(*)::int from public.item_tags where item_id = v_item_id),
    0,
    'exclusão do item remove suas associações'
  );
end $$;

select * from pg_temp.test_items_rpc();

select * from finish();
rollback;
