begin;
select plan(14);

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
  v_branch uuid;
  v_item_a uuid;
  v_item_b uuid;
  v_item_c uuid;
  v_item_archived uuid;
  v_tag_b uuid;
  v_item_b_owner uuid;
begin
  set local role authenticated;
  set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';

  -- Hierarquia real com profundidade máxima (0..5) e ramificação.
  insert into public.tags (name) values ('Root') returning id into v_root;
  insert into public.tags (name, parent_id) values ('L1', v_root) returning id into v_l1;
  insert into public.tags (name, parent_id) values ('L2', v_l1) returning id into v_l2;
  insert into public.tags (name, parent_id) values ('L3', v_l2) returning id into v_l3;
  insert into public.tags (name, parent_id) values ('L4', v_l3) returning id into v_l4;
  insert into public.tags (name, parent_id) values ('L5', v_l4) returning id into v_l5;
  insert into public.tags (name, parent_id) values ('Branch', v_root) returning id into v_branch;

  insert into public.items (kind, title, prompt_content)
  values ('prompt', 'Item A', 'conteudo A') returning id into v_item_a;
  insert into public.items (kind, title, prompt_content)
  values ('prompt', 'Item B', 'conteudo B') returning id into v_item_b;
  insert into public.items (kind, title, prompt_content)
  values ('prompt', 'Item C', 'conteudo C') returning id into v_item_c;
  insert into public.items (kind, title, prompt_content)
  values ('prompt', 'Item Arquivado', 'conteudo arquivado') returning id into v_item_archived;

  -- Item A pertence a duas tags da mesma subárvore (L3 e L5).
  insert into public.item_tags (item_id, tag_id)
  values (v_item_a, v_l3), (v_item_a, v_l5);
  -- Item B pertence à raiz e a L1 (mesma subárvore).
  insert into public.item_tags (item_id, tag_id)
  values (v_item_b, v_root), (v_item_b, v_l1);
  -- Item C pertence ao ramo paralelo.
  insert into public.item_tags (item_id, tag_id)
  values (v_item_c, v_branch);
  -- Item arquivado não entra nos contadores ativos.
  insert into public.item_tags (item_id, tag_id)
  values (v_item_archived, v_l2);
  update public.items set archived_at = now() where id = v_item_archived;

  -- 1-2: raiz conta itens diretos e rollup deduplicado de toda a árvore.
  perform is(
    (select exact_count from public.list_tag_tree() where id = v_root),
    1,
    'contagem exata da raiz considera apenas associações diretas'
  );
  perform is(
    (select rollup_count from public.list_tag_tree() where id = v_root),
    3,
    'rollup da raiz deduplica itens em múltiplas tags e exclui arquivados'
  );

  -- 3-6: deduplicação ao longo de 5 níveis.
  perform is(
    (select exact_count from public.list_tag_tree() where id = v_l3),
    1,
    'contagem exata de tag intermediária'
  );
  perform is(
    (select rollup_count from public.list_tag_tree() where id = v_l3),
    1,
    'item associado a L3 e L5 é contado uma única vez no rollup de L3'
  );
  perform is(
    (select rollup_count from public.list_tag_tree() where id = v_l2),
    1,
    'rollup de L2 inclui descendência profunda sem duplicar'
  );
  perform is(
    (select rollup_count from public.list_tag_tree() where id = v_l5),
    1,
    'rollup da folha L5 equivale à contagem exata'
  );

  -- 7-9: ramo paralelo e metadados da árvore.
  perform is(
    (select rollup_count from public.list_tag_tree() where id = v_branch),
    1,
    'rollup de ramo paralelo não inclui itens de outro ramo'
  );
  perform is(
    (select depth from public.list_tag_tree() where id = v_l5),
    5::smallint,
    'profundidade 5 é devolvida na árvore'
  );
  perform is(
    (select parent_id from public.list_tag_tree() where id = v_l5),
    v_l4,
    'relação pai-filha é devolvida na árvore'
  );

  -- 10: consistência entre rollup de tag pai e busca com rollup.
  perform is(
    (select rollup_count from public.list_tag_tree() where id = v_root),
    (select total_count from public.search_items(p_tag_id => v_root) limit 1),
    'contador de rollup coincide com resultados da busca em rollup'
  );

  -- 11-13: isolamento entre proprietários.
  set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
  insert into public.tags (name) values ('Tag B') returning id into v_tag_b;
  insert into public.items (kind, title, prompt_content)
  values ('prompt', 'Item B owner', 'conteudo B owner') returning id into v_item_b_owner;
  insert into public.item_tags (item_id, tag_id) values (v_item_b_owner, v_tag_b);

  perform is(
    (select count(*)::integer from public.list_tag_tree()),
    1,
    'B recebe somente suas próprias tags'
  );
  perform is(
    (select rollup_count from public.list_tag_tree() where id = v_tag_b),
    1,
    'B vê contador próprio'
  );
  perform is(
    (select count(*)::integer from public.list_tag_tree() where id = v_root),
    0,
    'B não recebe tags de A'
  );

  -- 14: anon não executa a RPC.
  set local role anon;
  set local request.jwt.claim.sub = '';
  perform throws_ok(
    $sql$ select * from public.list_tag_tree() $sql$,
    '42501',
    'anon não executa list_tag_tree'
  );
end $$;

select * from finish();
rollback;
