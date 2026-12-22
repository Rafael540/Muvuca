begin;
select plan(19);

insert into auth.users (id, email)
values
  ('11111111-1111-4111-8111-111111111111', 'a@example.com'),
  ('22222222-2222-4222-8222-222222222222', 'b@example.com');

create function pg_temp.test_search_rls() returns setof text language plpgsql as $$
declare
  v_link uuid;
  v_prompt uuid;
  v_root_tag uuid;
  v_child_tag uuid;
begin
  set local role authenticated;
  set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';

  insert into public.items (kind, title, description, url)
  values (
    'link',
    'Café com Pão',
    'Receitas da avó',
    'https://Arquivo.Example.com/receita'
  )
  returning id into v_link;

  insert into public.items (kind, title, prompt_content)
  values (
    'prompt',
    'Prompt de Viagem',
    'Crie um roteiro para Lisboa com foco em gastronomia.'
  )
  returning id into v_prompt;

  insert into public.tags (name, color)
  values ('Culinária', 'amber')
  returning id into v_root_tag;

  insert into public.tags (name, color, parent_id)
  values ('Pães', 'amber', v_root_tag)
  returning id into v_child_tag;

  insert into public.item_tags (item_id, tag_id)
  values
    (v_link, v_child_tag),
    (v_prompt, v_root_tag);

  -- 1-2: acento-insensitive e case-insensitive.
  return next is(
    (select total_count::int from public.search_items(p_query => 'cafe') limit 1),
    1,
    'busca sem acento encontra título acentuado'
  );
  return next is(
    (select total_count::int from public.search_items(p_query => 'CAFÉ') limit 1),
    1,
    'busca com acento e maiúsculas encontra o item'
  );

  -- 3-8: trechos de título, descrição, domínio, prompt e nome de tag.
  return next is(
    (select total_count::int from public.search_items(p_query => 'pao') limit 1),
    1,
    'busca encontra trecho do título'
  );
  return next is(
    (select total_count::int from public.search_items(p_query => 'avo') limit 1),
    1,
    'busca encontra trecho acentuado da descrição'
  );
  return next is(
    (select total_count::int from public.search_items(p_query => 'example.com') limit 1),
    1,
    'busca encontra pelo domínio'
  );
  return next is(
    (select total_count::int from public.search_items(p_query => 'lisboa') limit 1),
    1,
    'busca encontra pelo conteúdo do prompt'
  );
  return next is(
    (select total_count::int from public.search_items(p_query => 'paes') limit 1),
    1,
    'busca encontra pelo nome de tag associada'
  );
  return next is(
    (select total_count::int from public.search_items(p_query => 'culinaria') limit 1),
    1,
    'busca por nome de tag sem acento encontra tag acentuada'
  );

  -- 9: filtro favoritos.
  update public.items set favorite = true where id = v_link;
  return next is(
    (select total_count::int from public.search_items(p_favorite => true) limit 1),
    1,
    'filtro de favoritos restringe resultados'
  );

  -- 10-11: rollup de tag vs tag exata.
  return next is(
    (select total_count::int from public.search_items(p_tag_id => v_root_tag) limit 1),
    2,
    'rollup da tag pai inclui itens da descendência sem duplicar'
  );
  return next is(
    (select total_count::int from public.search_items(
      p_tag_id => v_root_tag,
      p_tag_exact => true
    ) limit 1),
    1,
    'filtro exato restringe à tag selecionada'
  );

  -- 12-13: arquivados fora da busca padrão e acessíveis no filtro arquivados.
  update public.items set archived_at = now() where id = v_prompt;
  return next is(
    (select total_count::int from public.search_items(p_query => 'lisboa') limit 1),
    0,
    'busca padrão exclui itens arquivados'
  );
  return next is(
    (select total_count::int from public.search_items(
      p_query => 'lisboa',
      p_archived => true
    ) limit 1),
    1,
    'busca no filtro de arquivados encontra o item'
  );

  -- 14: tamanho máximo do termo validado no banco.
  return next throws_ok(
    $sql$ select * from public.search_items(p_query => repeat('a', 121)) $sql$,
    '23514',
    null,
    'termo de busca acima de 120 caracteres é rejeitado'
  );

  -- 15-18: isolamento A/B na busca (0 vazamentos).
  set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';

  return next is(
    (select total_count::int from public.search_items(p_query => 'cafe') limit 1),
    0,
    'B não encontra por texto itens de A'
  );
  return next is(
    (select count(*)::integer from public.search_items(p_query => 'cafe') where id is not null),
    0,
    'B não recebe linhas de itens de A na busca'
  );
  return next is(
    (select total_count::int from public.search_items(p_query => null) limit 1),
    0,
    'B não lista itens ativos de A'
  );
  return next is(
    (select total_count::int from public.search_items(p_archived => true) limit 1),
    0,
    'B não lista itens arquivados de A'
  );

  -- 19: anon sem permissão de execução.
  set local role anon;
  set local request.jwt.claim.sub = '';

  return next throws_ok(
    $sql$ select * from public.search_items(p_query => 'cafe') $sql$,
    '42501',
    null,
    'anon não executa a busca'
  );
end $$;

select * from pg_temp.test_search_rls();

select * from finish();
rollback;
