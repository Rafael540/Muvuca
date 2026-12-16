-- 0005_search_fts_and_indexes.sql
-- Busca instantanea (FTS + trigram + unaccent), filtros combinados e paginacao por cursor.

create or replace function public.immutable_unaccent(value text)
returns text
language sql
immutable
strict
parallel safe
set search_path = public
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, value);
$$;

do $$
begin
  if not exists (
    select 1
    from pg_type
    where typname = 'search_sort'
      and typnamespace = 'public'::regnamespace
  ) then
    create type public.search_sort as enum ('recent', 'updated', 'title');
  end if;

  if not exists (
    select 1
    from pg_type
    where typname = 'search_query_text'
      and typnamespace = 'public'::regnamespace
  ) then
    create domain public.search_query_text as text
      check (char_length(value) <= 120);
  end if;
end $$;

create or replace function public.normalize_search_query(value text)
returns text
language sql
immutable
strict
parallel safe
set search_path = public
as $$
  select nullif(
    btrim(
      regexp_replace(
        regexp_replace(value, '[[:cntrl:]]', ' ', 'g'),
        '[[:space:]]+',
        ' ',
        'g'
      )
    ),
    ''
  );
$$;

create or replace function public.search_unaccented_query(value text)
returns text
language sql
immutable
strict
parallel safe
set search_path = public
as $$
  select public.immutable_unaccent(public.normalize_search_query(value));
$$;

create or replace function public.search_like_pattern(value text)
returns text
language sql
immutable
strict
parallel safe
set search_path = public
as $$
  select case
    when public.search_unaccented_query(value) is null then null
    else '%' || replace(
      replace(
        replace(public.search_unaccented_query(value), '\', '\\'),
        '%',
        '\%'
      ),
      '_',
      '\_'
    ) || '%'
  end;
$$;

create or replace function public.search_tsquery(value text)
returns tsquery
language sql
immutable
strict
parallel safe
set search_path = public
as $$
  select websearch_to_tsquery(
    'simple'::regconfig,
    public.search_unaccented_query(value)
  );
$$;

alter table public.items
  add column if not exists search_document tsvector
  generated always as (
    to_tsvector(
      'simple'::regconfig,
      public.immutable_unaccent(
        coalesce(title, '') || ' ' ||
        coalesce(description, '') || ' ' ||
        coalesce(domain, '') || ' ' ||
        coalesce(prompt_content, '')
      )
    )
  ) stored;

create index if not exists items_search_document_gin_idx
  on public.items using gin (search_document);

create index if not exists items_title_trgm_idx
  on public.items using gin (public.immutable_unaccent(title) extensions.gin_trgm_ops);

create index if not exists items_description_trgm_idx
  on public.items using gin (public.immutable_unaccent(description) extensions.gin_trgm_ops);

create index if not exists items_domain_trgm_idx
  on public.items using gin (domain extensions.gin_trgm_ops);

create index if not exists items_prompt_content_trgm_idx
  on public.items using gin (public.immutable_unaccent(prompt_content) extensions.gin_trgm_ops);

create index if not exists tags_name_trgm_idx
  on public.tags using gin (public.immutable_unaccent(name) extensions.gin_trgm_ops);

-- Indices compostos para ordenacoes combinadas com filtros de visao/arquivo/tipo.
create index if not exists items_owner_archived_created_idx
  on public.items (owner_id, created_at desc, id desc)
  where archived_at is not null;

create index if not exists items_owner_archived_updated_idx
  on public.items (owner_id, updated_at desc, id desc)
  where archived_at is not null;

create index if not exists items_owner_archived_title_idx
  on public.items (owner_id, title, id)
  where archived_at is not null;

create index if not exists items_owner_kind_created_idx
  on public.items (owner_id, kind, created_at desc, id desc)
  where archived_at is null;

create index if not exists items_owner_archived_kind_created_idx
  on public.items (owner_id, kind, created_at desc, id desc)
  where archived_at is not null;

create or replace function public.search_items(
  p_query public.search_query_text default null,
  p_kind public.item_kind default null,
  p_favorite boolean default null,
  p_archived boolean default false,
  p_tag_id uuid default null,
  p_tag_exact boolean default false,
  p_sort public.search_sort default 'recent',
  p_limit integer default 20,
  p_cursor_created_at timestamptz default null,
  p_cursor_updated_at timestamptz default null,
  p_cursor_title text default null,
  p_cursor_id uuid default null
)
returns table (
  id uuid,
  kind public.item_kind,
  title text,
  description text,
  url text,
  domain text,
  favorite boolean,
  archived_at timestamptz,
  created_at timestamptz,
  updated_at timestamptz,
  prompt_preview text,
  tags jsonb,
  total_count integer
)
language plpgsql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_query_text text := p_query::text;
  v_unaccented text;
  v_pattern text;
  v_tsquery tsquery;
begin
  if v_query_text is not null then
    v_unaccented := public.search_unaccented_query(v_query_text);
    if v_unaccented is not null then
      v_pattern := public.search_like_pattern(v_query_text);
      v_tsquery := public.search_tsquery(v_query_text);
    end if;
  end if;

  -- Security definer e necessario porque operadores @@ e ILIKE nao sao
  -- LEAKPROOF e o RLS impede o uso de GIN/trgm em consultas diretas.
  -- O isolamento e garantido explicitamente por owner_id = auth.uid()
  -- em todos os ramos abaixo; policies RLS continuam ativas para acesso direto.
  return query
  with matched_ids as (
    select i.id
    from public.items i
    where v_unaccented is not null
      and i.owner_id = auth.uid()
      and i.search_document @@ v_tsquery
    union
    select i.id
    from public.items i
    where v_unaccented is not null
      and i.owner_id = auth.uid()
      and public.immutable_unaccent(i.title) ilike v_pattern
    union
    select i.id
    from public.items i
    where v_unaccented is not null
      and i.owner_id = auth.uid()
      and public.immutable_unaccent(i.description) ilike v_pattern
    union
    select i.id
    from public.items i
    where v_unaccented is not null
      and i.owner_id = auth.uid()
      and i.domain ilike v_pattern
    union
    select i.id
    from public.items i
    where v_unaccented is not null
      and i.owner_id = auth.uid()
      and public.immutable_unaccent(i.prompt_content) ilike v_pattern
    union
    select it.item_id as id
    from public.item_tags it
    join public.tags t
      on t.id = it.tag_id
      and t.owner_id = auth.uid()
    where v_unaccented is not null
      and it.owner_id = auth.uid()
      and public.immutable_unaccent(t.name) ilike v_pattern
  ),
  filtered as (
    select
      i.id,
      i.kind,
      i.title,
      i.description,
      i.url,
      i.domain,
      i.favorite,
      i.archived_at,
      i.created_at,
      i.updated_at,
      left(coalesce(i.prompt_content, ''), 280) as prompt_preview
    from public.items i
    where i.owner_id = auth.uid()
      and (
        (p_archived and i.archived_at is not null)
        or (not p_archived and i.archived_at is null)
      )
      and (p_kind is null or i.kind = p_kind)
      and (p_favorite is null or i.favorite = p_favorite)
      and (
        p_tag_id is null
        or exists (
          select 1
          from public.item_tags it
          join public.tags t
            on t.id = it.tag_id
            and t.owner_id = auth.uid()
          where it.item_id = i.id
            and it.owner_id = auth.uid()
            and (
              (p_tag_exact and t.id = p_tag_id)
              or (
                not p_tag_exact
                and t.path operator(extensions.<@) (
                  select parent_tag.path
                  from public.tags parent_tag
                  where parent_tag.id = p_tag_id
                    and parent_tag.owner_id = auth.uid()
                )
              )
            )
        )
      )
      and (
        v_unaccented is null
        or exists (select 1 from matched_ids m where m.id = i.id)
      )
  ),
  counted as (
    select count(*)::integer as total_count
    from filtered
  ),
  paged as (
    select f.*
    from filtered f
    where p_cursor_id is null
      or (
        p_sort = 'recent'::public.search_sort
        and (f.created_at, f.id) < (p_cursor_created_at, p_cursor_id)
      )
      or (
        p_sort = 'updated'::public.search_sort
        and (f.updated_at, f.id) < (p_cursor_updated_at, p_cursor_id)
      )
      or (
        p_sort = 'title'::public.search_sort
        and (f.title, f.id) > (p_cursor_title, p_cursor_id)
      )
    order by
      case when p_sort = 'recent'::public.search_sort then f.created_at end desc nulls last,
      case when p_sort = 'updated'::public.search_sort then f.updated_at end desc nulls last,
      case when p_sort = 'title'::public.search_sort then f.title end asc nulls last,
      case when p_sort = 'title'::public.search_sort then f.id end asc nulls last,
      case when p_sort <> 'title'::public.search_sort then f.id end desc nulls last
    limit least(greatest(coalesce(p_limit, 20), 1), 100)
  )
  select
    pg.id,
    pg.kind,
    pg.title,
    pg.description,
    pg.url,
    pg.domain,
    pg.favorite,
    pg.archived_at,
    pg.created_at,
    pg.updated_at,
    pg.prompt_preview,
    coalesce(
      (
        select jsonb_agg(
          jsonb_build_object('id', t.id, 'name', t.name)
          order by t.name
        )
        from public.item_tags it
        join public.tags t
          on t.id = it.tag_id
          and t.owner_id = auth.uid()
        where it.item_id = pg.id
          and it.owner_id = auth.uid()
      ),
      '[]'::jsonb
    ) as tags,
    c.total_count
  from counted c
  left join paged pg on true
  order by
    case when p_sort = 'recent'::public.search_sort then pg.created_at end desc nulls last,
    case when p_sort = 'updated'::public.search_sort then pg.updated_at end desc nulls last,
    case when p_sort = 'title'::public.search_sort then pg.title end asc nulls last,
    case when p_sort = 'title'::public.search_sort then pg.id end asc nulls last,
    case when p_sort <> 'title'::public.search_sort then pg.id end desc nulls last;
end;
$$;

revoke all on function public.search_items(
  public.search_query_text,
  public.item_kind,
  boolean,
  boolean,
  uuid,
  boolean,
  public.search_sort,
  integer,
  timestamptz,
  timestamptz,
  text,
  uuid
) from public, anon;

grant execute on function public.search_items(
  public.search_query_text,
  public.item_kind,
  boolean,
  boolean,
  uuid,
  boolean,
  public.search_sort,
  integer,
  timestamptz,
  timestamptz,
  text,
  uuid
) to authenticated;
