begin;

select plan(11);

-- Todas as tabelas privadas têm RLS habilitada e forçada.
select is(
  (
    select count(*)::int
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and c.relname in (
        'items',
        'tags',
        'item_tags',
        'import_sessions',
        'rate_limit_events',
        'user_preferences'
      )
      and c.relrowsecurity
      and c.relforcerowsecurity
  ),
  6,
  'todas as tabelas privadas, incluindo user_preferences, têm FORCE RLS'
);

select is(
  (
    select count(*)::int
    from pg_tables
    where schemaname = 'public'
  ),
  6,
  'nenhuma tabela pública inesperada fora do conjunto auditado'
);

select is(
  (
    select count(*)::int
    from pg_policies
    where schemaname = 'public'
      and (
        'anon' = any(roles)
        or 'public' = any(roles)
      )
  ),
  0,
  'nenhuma policy concede acesso a anon ou PUBLIC'
);

select is(
  (
    select count(*)::int
    from pg_policies
    where schemaname = 'public'
      and (
        (qual is not null and qual ilike '%auth.uid()%')
        or (with_check is not null and with_check ilike '%auth.uid()%')
      )
  ),
  (
    select count(*)::int
    from pg_policies
    where schemaname = 'public'
  ),
  'todas as policies usam auth.uid()'
);

select is(
  (
    select count(*)::int
    from pg_policies
    where schemaname = 'public'
      and (
        (qual is not null and qual not ilike '%auth.uid()%')
        or (with_check is not null and with_check not ilike '%auth.uid()%')
      )
  ),
  0,
  'nenhuma cláusula de policy ignora auth.uid()'
);

select is(
  (
    select count(*)::int
    from pg_policies
    where schemaname = 'public'
      and tablename = 'import_sessions'
  ),
  3,
  'import_sessions tem policies separadas para select, insert e update'
);

select is(
  (
    select count(*)::int
    from pg_policies
    where schemaname = 'public'
      and tablename = 'rate_limit_events'
  ),
  2,
  'rate_limit_events tem policies de select e insert sem delete'
);

select is(
  (
    select count(*)::int
    from pg_policies
    where schemaname = 'public'
      and tablename = 'import_sessions'
      and cmd in ('SELECT', 'INSERT', 'UPDATE')
  ),
  3,
  'import_sessions não concede DELETE a authenticated'
);

select ok(
  not (
    select p.prosecdef
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = 'import_bookmarks_batch'
  ),
  'RPC import_bookmarks_batch é SECURITY INVOKER'
);

select ok(
  (
    select exists (
      select 1
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
      cross join lateral unnest(coalesce(p.proconfig, '{}'::text[])) cfg
      where n.nspname = 'public'
        and p.proname = 'import_bookmarks_batch'
        and cfg ilike 'search_path=%public%'
    )
  ),
  'RPC import_bookmarks_batch fixa search_path = public'
);

select ok(
  has_function_privilege(
    'authenticated',
    'public.import_bookmarks_batch(uuid, jsonb)',
    'EXECUTE'
  )
  and not has_function_privilege(
    'anon',
    'public.import_bookmarks_batch(uuid, jsonb)',
    'EXECUTE'
  ),
  'EXECUTE da RPC restrito a authenticated'
);

select * from finish();
rollback;
