begin;
select plan(16);

insert into auth.users (id, email)
values
  ('11111111-1111-4111-8111-111111111111', 'a@example.com'),
  ('22222222-2222-4222-8222-222222222222', 'b@example.com');

create function pg_temp.test_import_rpc_batch() returns setof text language plpgsql as $$
declare
  v_session uuid;
  v_expired uuid;
  v_private uuid;
  v_deep_item uuid;
  v_existing_item uuid;
  v_result jsonb;
begin
  set local role authenticated;
  set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';

  insert into public.items (kind, title, url)
  values ('link', 'Existente', 'https://existing.example/Old')
  returning id into v_existing_item;

  insert into public.import_sessions (owner_id, parsed_tree, expires_at)
  values (
    '11111111-1111-4111-8111-111111111111',
    jsonb_build_object(
      'version', '1',
      'folders', jsonb_build_array(
        jsonb_build_object('key','f1','name','N1','parentKey',null,'depth',0),
        jsonb_build_object('key','f2','name','N2','parentKey','f1','depth',1),
        jsonb_build_object('key','f3','name','N3','parentKey','f2','depth',2),
        jsonb_build_object('key','f4','name','N4','parentKey','f3','depth',3),
        jsonb_build_object('key','f5','name','N5','parentKey','f4','depth',4),
        jsonb_build_object('key','f6','name','N6','parentKey','f5','depth',5)
      ),
      'links', jsonb_build_array(
        jsonb_build_object('title','Deep 1','url','https://deep.example/Path/?utm_source=x','folderKey','f6'),
        jsonb_build_object('title','Deep 2','url','https://deep.example/Path','folderKey','f1'),
        jsonb_build_object('title','Existing','url','https://existing.example/Old','folderKey','f1')
      ),
      'rejected', jsonb_build_array(jsonb_build_object('reason','unsafe_url'))
    ),
    now() + interval '10 minutes'
  )
  returning id into v_session;

  select public.import_bookmarks_batch(
    v_session,
    '[{"normalizedUrl":"https://deep.example/Path","decision":"associate"},{"normalizedUrl":"https://existing.example/Old","decision":"associate"}]'::jsonb
  ) into v_result;

  return next is((v_result->>'imported')::int, 1, 'importa 1 link novo único');
  return next is((v_result->>'associated')::int, 2, 'associa duplicata interna e existente');
  return next is((v_result->>'tagsCreated')::int, 6, 'cria 6 tags até profundidade 5');

  select id into v_deep_item
  from public.items
  where normalized_url = 'https://deep.example/Path';
  return next is(
    (select count(*)::int from public.item_tags where item_id = v_deep_item),
    2,
    'link com duplicata associada recebe as duas tags'
  );
  return next is(
    (select status from public.import_sessions where id = v_session),
    'consumed',
    'sessão é consumida atomicamente'
  );
  return next throws_ok(
    format('select public.import_bookmarks_batch(%L, ''[]''::jsonb)', v_session),
    'P0001',
    'import_session_invalid',
    'sessão consumida não pode ser reutilizada'
  );

  set local role postgres;
  insert into public.import_sessions (owner_id, parsed_tree, expires_at, created_at)
  values (
    '11111111-1111-4111-8111-111111111111',
    jsonb_build_object('version','1','folders','[]'::jsonb,'links','[]'::jsonb,'rejected','[]'::jsonb),
    now() - interval '1 minute',
    now() - interval '2 minutes'
  )
  returning id into v_expired;

  insert into public.import_sessions (owner_id, parsed_tree, expires_at)
  values (
    '11111111-1111-4111-8111-111111111111',
    jsonb_build_object(
      'version','1',
      'folders', jsonb_build_array(jsonb_build_object('key','f1','name','Privada','parentKey',null,'depth',0)),
      'links', jsonb_build_array(jsonb_build_object('title','Privado','url','https://private.example/','folderKey','f1')),
      'rejected','[]'::jsonb
    ),
    now() + interval '10 minutes'
  )
  returning id into v_private;

  set local role authenticated;
  set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
  return next throws_ok(
    format('select public.import_bookmarks_batch(%L, ''[]''::jsonb)', v_expired),
    'P0001',
    'import_session_invalid',
    'sessão expirada é rejeitada'
  );

  set local request.jwt.claim.sub = '22222222-2222-4222-8222-222222222222';
  return next is(
    (select count(*)::int from public.import_sessions where id = v_private),
    0,
    'usuário B não enxerga sessão de A'
  );
  return next throws_ok(
    format('select public.import_bookmarks_batch(%L, ''[]''::jsonb)', v_private),
    'P0001',
    'import_session_invalid',
    'usuário B não confirma sessão de A'
  );

  set local request.jwt.claim.sub = '11111111-1111-4111-8111-111111111111';
  insert into public.import_sessions (owner_id, parsed_tree, expires_at)
  values (
    '11111111-1111-4111-8111-111111111111',
    jsonb_build_object(
      'version','1',
      'folders', jsonb_build_array(
        jsonb_build_object('key','f1','name','Skip A','parentKey',null,'depth',0),
        jsonb_build_object('key','f2','name','Skip B','parentKey',null,'depth',0)
      ),
      'links', jsonb_build_array(
        jsonb_build_object('title','Novo 1','url','https://newdup.example/x','folderKey','f1'),
        jsonb_build_object('title','Novo 2','url','https://newdup.example/x/','folderKey','f2'),
        jsonb_build_object('title','Existente','url','https://existing.example/Old','folderKey','f2')
      ),
      'rejected','[]'::jsonb
    ),
    now() + interval '10 minutes'
  )
  returning id into v_session;

  select public.import_bookmarks_batch(v_session, '[]'::jsonb) into v_result;
  return next is((v_result->>'imported')::int, 1, 'decisão padrão importa apenas o primeiro link novo');
  return next is((v_result->>'skipped')::int, 2, 'decisão padrão pula duplicata interna e existente');
  return next is(
    (
      select count(*)::int
      from public.item_tags it
      join public.items i on i.id = it.item_id
      where i.normalized_url = 'https://newdup.example/x'
    ),
    1,
    'duplicata pulada não recebe nova tag'
  );

  set local role postgres;
end $$;

select * from pg_temp.test_import_rpc_batch();

create or replace function public.test_force_import_failure()
returns trigger
language plpgsql
as $$
begin
  raise exception 'forced_batch_failure';
end;
$$;

create trigger test_force_import_failure_trg
  before insert on public.item_tags
  for each row execute function public.test_force_import_failure();

create function pg_temp.test_import_rpc_atomicity() returns setof text language plpgsql as $$
declare
  v_session uuid;
  v_before_tags integer;
  v_before_items integer;
begin
  perform set_config('request.jwt.claim.sub', '11111111-1111-4111-8111-111111111111', true);
  select count(*) into v_before_tags from public.tags where owner_id = '11111111-1111-4111-8111-111111111111';
  select count(*) into v_before_items from public.items where owner_id = '11111111-1111-4111-8111-111111111111';

  insert into public.import_sessions (owner_id, parsed_tree, expires_at)
  values (
    '11111111-1111-4111-8111-111111111111',
    jsonb_build_object(
      'version','1',
      'folders', jsonb_build_array(
        jsonb_build_object('key','f1','name','Rollback 1','parentKey',null,'depth',0),
        jsonb_build_object('key','f2','name','Rollback 2','parentKey','f1','depth',1)
      ),
      'links', jsonb_build_array(
        jsonb_build_object('title','Rollback link','url','https://rollback.example/','folderKey','f2')
      ),
      'rejected','[]'::jsonb
    ),
    now() + interval '10 minutes'
  )
  returning id into v_session;

  begin
    perform public.import_bookmarks_batch(v_session, '[]'::jsonb);
    raise exception 'falha forçada deveria abortar o lote';
  exception
    when others then
      if sqlerrm not like '%forced_batch_failure%' then
        raise;
      end if;
  end;

  return next is(
    (select count(*)::int from public.tags where owner_id = '11111111-1111-4111-8111-111111111111'),
    v_before_tags,
    'rollback não deixa tags parciais'
  );
  return next is(
    (select count(*)::int from public.items where owner_id = '11111111-1111-4111-8111-111111111111'),
    v_before_items,
    'rollback não deixa itens parciais'
  );
  return next is(
    (select status from public.import_sessions where id = v_session),
    'pending',
    'rollback mantém sessão pendente'
  );
  return next is(
    (select count(*)::int from public.items where normalized_url = 'https://rollback.example/'),
    0,
    'item do lote com falha não foi gravado'
  );
end $$;

select * from pg_temp.test_import_rpc_atomicity();

select * from finish();
rollback;
