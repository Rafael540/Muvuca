-- 0006_import_sessions_and_rpc.sql
-- Etapa 5: sessões temporárias de importação, rate limit e RPC transacional em lote.

-- O trigger item_tags_99_set_updated_at (0003) depende desta coluna.
alter table public.item_tags
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.import_sessions (
  id uuid primary key default extensions.gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending',
  parsed_tree jsonb not null,
  stats jsonb not null default '{}'::jsonb,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint import_sessions_status_check check (status in ('pending', 'consumed')),
  constraint import_sessions_parsed_tree_check check (jsonb_typeof(parsed_tree) = 'object'),
  constraint import_sessions_stats_check check (jsonb_typeof(stats) = 'object'),
  constraint import_sessions_size_check check (
    octet_length(parsed_tree::text) <= 20971520
    and octet_length(stats::text) <= 131072
  )
);

create index if not exists import_sessions_owner_created_idx
  on public.import_sessions (owner_id, created_at desc);

create table if not exists public.rate_limit_events (
  id uuid primary key default extensions.gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  action text not null,
  created_at timestamptz not null default now(),
  constraint rate_limit_events_action_check check (
    action in ('import.preview', 'import.confirm')
  )
);

create index if not exists rate_limit_events_owner_action_created_idx
  on public.rate_limit_events (owner_id, action, created_at desc);

alter table public.import_sessions enable row level security;
alter table public.import_sessions force row level security;
alter table public.rate_limit_events enable row level security;
alter table public.rate_limit_events force row level security;

revoke all on table public.import_sessions from public, anon, authenticated;
revoke all on table public.rate_limit_events from public, anon, authenticated;

grant select, insert, update on table public.import_sessions to authenticated;
grant select, insert on table public.rate_limit_events to authenticated;

drop policy if exists "owner reads own import sessions" on public.import_sessions;
create policy "owner reads own import sessions"
  on public.import_sessions
  for select
  to authenticated
  using (owner_id = auth.uid());

drop policy if exists "owner creates own import sessions" on public.import_sessions;
create policy "owner creates own import sessions"
  on public.import_sessions
  for insert
  to authenticated
  with check (owner_id = auth.uid() and status = 'pending');

drop policy if exists "owner consumes own import sessions" on public.import_sessions;
create policy "owner consumes own import sessions"
  on public.import_sessions
  for update
  to authenticated
  using (owner_id = auth.uid() and status = 'pending')
  with check (owner_id = auth.uid() and status = 'consumed');

drop policy if exists "owner reads own rate limit events" on public.rate_limit_events;
create policy "owner reads own rate limit events"
  on public.rate_limit_events
  for select
  to authenticated
  using (owner_id = auth.uid());

drop policy if exists "owner inserts own rate limit events" on public.rate_limit_events;
create policy "owner inserts own rate limit events"
  on public.rate_limit_events
  for insert
  to authenticated
  with check (owner_id = auth.uid());

drop trigger if exists import_sessions_01_enforce_owner on public.import_sessions;
create trigger import_sessions_01_enforce_owner
  before insert or update of owner_id on public.import_sessions
  for each row execute function public.enforce_owner();

drop trigger if exists rate_limit_events_01_enforce_owner on public.rate_limit_events;
create trigger rate_limit_events_01_enforce_owner
  before insert or update of owner_id on public.rate_limit_events
  for each row execute function public.enforce_owner();

create or replace function public.guard_import_session_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.id is distinct from old.id
    or new.owner_id is distinct from old.owner_id
    or new.parsed_tree is distinct from old.parsed_tree
    or new.stats is distinct from old.stats
    or new.created_at is distinct from old.created_at then
    raise exception 'import_session_immutable' using errcode = '42501';
  end if;

  if old.status <> 'pending' or new.status <> 'consumed' then
    raise exception 'import_session_status_invalid' using errcode = '42501';
  end if;

  return new;
end;
$$;

drop trigger if exists import_sessions_02_guard_update on public.import_sessions;
create trigger import_sessions_02_guard_update
  before update on public.import_sessions
  for each row execute function public.guard_import_session_update();

create or replace function public.import_bookmarks_batch(
  p_session_id uuid,
  p_duplicate_decisions jsonb default '[]'::jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_session public.import_sessions%rowtype;
  v_tree jsonb;
  v_decisions jsonb := coalesce(p_duplicate_decisions, '[]'::jsonb);
  v_depth integer;
  v_step_count integer;
  v_tag_count integer := 0;
  v_imported integer := 0;
  v_skipped integer := 0;
  v_associated integer := 0;
  v_rejected integer := 0;
  v_total integer;
begin
  if v_uid is null then
    raise exception 'authentication_required' using errcode = '42501';
  end if;

  if p_session_id is null then
    raise exception 'invalid_import_payload' using errcode = '22023';
  end if;

  select * into v_session
  from public.import_sessions
  where id = p_session_id
    and owner_id = v_uid
  for update;

  if not found
    or v_session.status <> 'pending'
    or v_session.expires_at <= now() then
    raise exception 'import_session_invalid' using errcode = 'P0001';
  end if;

  v_tree := v_session.parsed_tree;

  if jsonb_typeof(v_tree) is distinct from 'object'
    or (v_tree->>'version') is distinct from '1'
    or jsonb_typeof(v_tree->'folders') is distinct from 'array'
    or jsonb_typeof(v_tree->'links') is distinct from 'array' then
    raise exception 'invalid_import_payload' using errcode = '22023';
  end if;

  if jsonb_typeof(v_tree->'rejected') is null then
    v_tree := jsonb_set(v_tree, '{rejected}', '[]'::jsonb, true);
  elsif jsonb_typeof(v_tree->'rejected') is distinct from 'array' then
    raise exception 'invalid_import_payload' using errcode = '22023';
  end if;

  if jsonb_typeof(v_decisions) is distinct from 'array'
    or jsonb_array_length(v_decisions) > 25000 then
    raise exception 'invalid_duplicate_decisions' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(v_decisions) d
    where jsonb_typeof(d) is distinct from 'object'
      or jsonb_typeof(d->'normalizedUrl') is distinct from 'string'
      or char_length(coalesce(d->>'normalizedUrl', '')) not between 1 and 4096
      or coalesce(d->>'decision', '') not in ('skip', 'associate')
  ) then
    raise exception 'invalid_duplicate_decisions' using errcode = '22023';
  end if;

  v_total := jsonb_array_length(v_tree->'folders')
    + jsonb_array_length(v_tree->'links')
    + jsonb_array_length(v_tree->'rejected');

  if v_total > 25000 then
    raise exception 'import_node_limit_exceeded' using errcode = '54000';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(v_tree->'folders') f
    where jsonb_typeof(f) is distinct from 'object'
      or jsonb_typeof(f->'key') is distinct from 'string'
      or char_length(coalesce(f->>'key', '')) not between 1 and 64
      or jsonb_typeof(f->'name') is distinct from 'string'
      or char_length(btrim(coalesce(f->>'name', ''))) not between 1 and 80
      or (f->>'depth') !~ '^[0-5]$'
      or (
        f->'parentKey' is not null
        and jsonb_typeof(f->'parentKey') is distinct from 'null'
        and jsonb_typeof(f->'parentKey') is distinct from 'string'
      )
      or (
        f->'parentKey' is not null
        and jsonb_typeof(f->'parentKey') is distinct from 'null'
        and char_length(coalesce(f->>'parentKey', '')) not between 1 and 64
      )
  ) then
    raise exception 'invalid_import_payload' using errcode = '22023';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(v_tree->'links') l
    where jsonb_typeof(l) is distinct from 'object'
      or jsonb_typeof(l->'title') is distinct from 'string'
      or char_length(btrim(coalesce(l->>'title', ''))) not between 1 and 200
      or jsonb_typeof(l->'url') is distinct from 'string'
      or char_length(coalesce(l->>'url', '')) not between 1 and 2048
      or (l->>'url') !~* '^https?://'
      or (l->>'url') ~ '[[:space:][:cntrl:]]'
      or (
        l->'folderKey' is not null
        and jsonb_typeof(l->'folderKey') is distinct from 'null'
        and jsonb_typeof(l->'folderKey') is distinct from 'string'
      )
      or (
        l->'folderKey' is not null
        and jsonb_typeof(l->'folderKey') is distinct from 'null'
        and char_length(coalesce(l->>'folderKey', '')) not between 1 and 64
      )
  ) then
    raise exception 'invalid_import_payload' using errcode = '22023';
  end if;

  drop table if exists pg_temp.import_decisions_tmp;
  drop table if exists pg_temp.import_folders_tmp;
  drop table if exists pg_temp.import_links_tmp;

  create temp table pg_temp.import_decisions_tmp (
    normalized_url text primary key,
    decision text not null
  ) on commit drop;

  create temp table pg_temp.import_folders_tmp (
    key text primary key,
    parent_key text,
    depth integer not null,
    name text not null,
    normalized_name text not null,
    tag_id uuid
  ) on commit drop;

  create temp table pg_temp.import_links_tmp (
    idx integer primary key,
    folder_key text,
    title text not null,
    url text not null,
    normalized_url text not null,
    domain text,
    folder_tag_id uuid,
    item_id uuid,
    action text
  ) on commit drop;

  insert into pg_temp.import_decisions_tmp (normalized_url, decision)
  select d->>'normalizedUrl', d->>'decision'
  from jsonb_array_elements(v_decisions) d
  on conflict (normalized_url) do update
    set decision = excluded.decision;

  insert into pg_temp.import_folders_tmp (
    key,
    parent_key,
    depth,
    name,
    normalized_name
  )
  select
    f->>'key',
    nullif(f->>'parentKey', ''),
    (f->>'depth')::integer,
    btrim(f->>'name'),
    public.normalize_tag_name(btrim(f->>'name'))
  from jsonb_array_elements(v_tree->'folders') f;

  if exists (
    select 1
    from pg_temp.import_folders_tmp f
    left join pg_temp.import_folders_tmp p on p.key = f.parent_key
    where (f.depth = 0 and f.parent_key is not null)
      or (
        f.depth > 0
        and (p.key is null or p.depth <> f.depth - 1)
      )
  ) then
    raise exception 'invalid_import_payload' using errcode = '22023';
  end if;

  insert into pg_temp.import_links_tmp (
    idx,
    folder_key,
    title,
    url,
    normalized_url,
    domain
  )
  select
    ord::integer,
    nullif(l->>'folderKey', ''),
    btrim(l->>'title'),
    btrim(l->>'url'),
    public.normalize_url(btrim(l->>'url')),
    public.extract_domain(btrim(l->>'url'))
  from jsonb_array_elements(v_tree->'links') with ordinality as x(l, ord);

  if exists (
    select 1
    from pg_temp.import_links_tmp l
    where l.folder_key is not null
      and not exists (
        select 1
        from pg_temp.import_folders_tmp f
        where f.key = l.folder_key
      )
  ) or exists (
    select 1
    from pg_temp.import_links_tmp l
    where l.normalized_url is null
      or l.normalized_url = ''
      or l.domain is null
      or l.domain = ''
  ) then
    raise exception 'invalid_import_payload' using errcode = '22023';
  end if;

  -- Cria tags faltantes nível a nível; conflitos reaproveitam tags existentes.
  for v_depth in 0..5 loop
    if v_depth = 0 then
      insert into public.tags (owner_id, name, parent_id)
      select v_uid, f.name, null
      from pg_temp.import_folders_tmp f
      where f.depth = 0
      on conflict do nothing;
      get diagnostics v_step_count = row_count;
      v_tag_count := v_tag_count + v_step_count;

      update pg_temp.import_folders_tmp f
      set tag_id = t.id
      from public.tags t
      where f.depth = 0
        and t.owner_id = v_uid
        and t.parent_id is null
        and t.normalized_name = f.normalized_name;
    else
      insert into public.tags (owner_id, name, parent_id)
      select v_uid, f.name, p.tag_id
      from pg_temp.import_folders_tmp f
      join pg_temp.import_folders_tmp p on p.key = f.parent_key
      where f.depth = v_depth
        and p.tag_id is not null
      on conflict do nothing;
      get diagnostics v_step_count = row_count;
      v_tag_count := v_tag_count + v_step_count;

      update pg_temp.import_folders_tmp f
      set tag_id = t.id
      from pg_temp.import_folders_tmp p, public.tags t
      where p.key = f.parent_key
        and f.depth = v_depth
        and p.tag_id is not null
        and t.owner_id = v_uid
        and t.parent_id = p.tag_id
        and t.normalized_name = f.normalized_name;
    end if;
  end loop;

  if exists (
    select 1 from pg_temp.import_folders_tmp where tag_id is null
  ) then
    raise exception 'import_tag_failed' using errcode = 'P0001';
  end if;

  update pg_temp.import_links_tmp l
  set folder_tag_id = f.tag_id
  from pg_temp.import_folders_tmp f
  where l.folder_key = f.key;

  update pg_temp.import_links_tmp l
  set item_id = i.id
  from public.items i
  where i.owner_id = v_uid
    and i.kind = 'link'
    and i.normalized_url = l.normalized_url;

  update pg_temp.import_links_tmp l
  set action = case
    when l.item_id is null and l.idx = first_link.first_idx then 'insert'
    when exists (
      select 1
      from pg_temp.import_decisions_tmp d
      where d.normalized_url = l.normalized_url
        and d.decision = 'associate'
    ) then 'associate'
    else 'skip'
  end
  from (
    select normalized_url, min(idx) as first_idx
    from pg_temp.import_links_tmp
    group by normalized_url
  ) first_link
  where first_link.normalized_url = l.normalized_url;

  insert into public.items (owner_id, kind, title, url, favorite)
  select v_uid, 'link', l.title, l.url, true
  from pg_temp.import_links_tmp l
  where l.action = 'insert'
  on conflict do nothing;
  get diagnostics v_imported = row_count;

  update pg_temp.import_links_tmp l
  set item_id = i.id
  from public.items i
  where i.owner_id = v_uid
    and i.kind = 'link'
    and i.normalized_url = l.normalized_url;

  if exists (
    select 1
    from pg_temp.import_links_tmp l
    where l.action in ('insert', 'associate')
      and l.item_id is null
  ) then
    raise exception 'import_item_failed' using errcode = 'P0001';
  end if;

  insert into public.item_tags (item_id, tag_id, owner_id)
  select distinct l.item_id, l.folder_tag_id, v_uid
  from pg_temp.import_links_tmp l
  where l.action in ('insert', 'associate')
    and l.folder_tag_id is not null
    and l.item_id is not null
  on conflict do nothing;

  select
    count(*) filter (where l.action = 'skip'),
    count(*) filter (where l.action = 'associate')
  into v_skipped, v_associated
  from pg_temp.import_links_tmp l;

  v_rejected := jsonb_array_length(v_tree->'rejected');

  update public.import_sessions
  set status = 'consumed'
  where id = v_session.id
    and owner_id = v_uid;
  if not found then
    raise exception 'import_session_invalid' using errcode = 'P0001';
  end if;

  drop table if exists pg_temp.import_links_tmp;
  drop table if exists pg_temp.import_folders_tmp;
  drop table if exists pg_temp.import_decisions_tmp;

  return jsonb_build_object(
    'sessionId', v_session.id,
    'imported', v_imported,
    'skipped', v_skipped,
    'associated', v_associated,
    'rejected', v_rejected,
    'tagsCreated', v_tag_count
  );
end;
$$;

revoke all on function public.import_bookmarks_batch(uuid, jsonb) from public, anon;
grant execute on function public.import_bookmarks_batch(uuid, jsonb) to authenticated;
