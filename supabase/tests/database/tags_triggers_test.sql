begin;
select plan(9);

insert into auth.users (id, email)
values
  ('11111111-1111-4111-8111-111111111111', 'a@example.com'),
  ('22222222-2222-4222-8222-222222222222', 'b@example.com');

do $$
declare
  v_root uuid;
  v_l1 uuid;
  v_l2 uuid;
  v_l3 uuid;
  v_l4 uuid;
  v_l5 uuid;
  v_alt uuid;
  v_item uuid;
  v_l3_path extensions.ltree;
begin
  set local role authenticated;
  set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';

  insert into public.tags (name) values ('Root') returning id into v_root;
  perform is(
    (select depth from public.tags where id = v_root),
    0,
    'raiz tem profundidade 0'
  );

  insert into public.tags (name, parent_id) values ('L1', v_root) returning id into v_l1;
  insert into public.tags (name, parent_id) values ('L2', v_l1) returning id into v_l2;
  insert into public.tags (name, parent_id) values ('L3', v_l2) returning id into v_l3;
  insert into public.tags (name, parent_id) values ('L4', v_l3) returning id into v_l4;
  insert into public.tags (name, parent_id) values ('L5', v_l4) returning id into v_l5;

  perform is(
    (select depth from public.tags where id = v_l5),
    5,
    'profundidade 5 é aceita'
  );
  perform throws_ok(
    $sql$
      insert into public.tags (name, parent_id)
      values ('L6', (select id from public.tags where name = 'L5'))
    $sql$,
    '23514',
    'profundidade 6 é rejeitada'
  );
  perform throws_ok(
    $sql$
      update public.tags set parent_id = (select id from public.tags where name = 'L5')
      where name = 'Root'
    $sql$,
    '23514',
    'ciclo é rejeitado'
  );

  insert into public.tags (name) values ('Outra raiz') returning id into v_alt;
  update public.tags set parent_id = v_alt where id = v_l2;

  perform is(
    (select depth from public.tags where id = v_l5),
    4,
    'reparenting recalcula profundidade dos descendentes'
  );
  perform ok(
    (select path <@ (select path from public.tags where id = v_alt) from public.tags where id = v_l5),
    'reparenting recalcula path dos netos'
  );

  insert into public.items (kind, title, prompt_content)
  values ('prompt', 'Prompt A', 'conteúdo')
  returning id into v_item;
  insert into public.item_tags (item_id, tag_id) values (v_item, v_l3), (v_item, v_l4);
  select path into v_l3_path from public.tags where id = v_l3;

  perform is(
    (
      select count(distinct item_id)
      from public.item_tags
      where tag_id in (select id from public.tags where path <@ v_l3_path)
    ),
    1,
    'rollup conta item com duas tags da subárvore uma única vez'
  );

  set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
  perform throws_ok(
    format(
      $sql$
        insert into public.tags (name, parent_id)
        values ('Filha B', '%s')
      $sql$,
      v_root
    ),
    '42501',
    'B não cria filha sob tag de A'
  );
  perform throws_ok(
    format(
      $sql$
        insert into public.item_tags (owner_id, item_id, tag_id)
        values (
          '11111111-1111-4111-8111-111111111111',
          '%s',
          '%s'
        )
      $sql$,
      v_item,
      v_l3
    ),
    '42501',
    'B não associa item de A à tag de A'
  );
end $$;

select * from finish();
rollback;
