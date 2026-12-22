-- 0008_tag_tree_rpc.sql
-- Árvore de tags com contadores de itens ativos: contagem exata e rollup
-- deduplicado sobre toda a descendência (ltree <@), excluindo arquivados.

create or replace function public.list_tag_tree()
returns table (
  id uuid,
  name text,
  color public.tag_color,
  description text,
  parent_id uuid,
  depth smallint,
  exact_count integer,
  rollup_count integer
)
language sql
stable
security definer
set search_path = public, extensions, pg_temp
as $$
  with exact_counts as (
    select it.tag_id, count(distinct it.item_id)::integer as item_count
    from public.item_tags it
    join public.items i
      on i.id = it.item_id
      and i.owner_id = auth.uid()
      and i.archived_at is null
    where it.owner_id = auth.uid()
    group by it.tag_id
  ),
  rollup_counts as (
    select ancestor.id as tag_id, count(distinct it.item_id)::integer as item_count
    from public.tags ancestor
    join public.tags descendant
      on descendant.owner_id = auth.uid()
      and descendant.path operator(extensions.<@) ancestor.path
    join public.item_tags it
      on it.tag_id = descendant.id
      and it.owner_id = auth.uid()
    join public.items i
      on i.id = it.item_id
      and i.owner_id = auth.uid()
      and i.archived_at is null
    where ancestor.owner_id = auth.uid()
    group by ancestor.id
  )
  select
    t.id,
    t.name,
    t.color,
    t.description,
    t.parent_id,
    t.depth,
    coalesce(e.item_count, 0) as exact_count,
    coalesce(r.item_count, 0) as rollup_count
  from public.tags t
  left join exact_counts e on e.tag_id = t.id
  left join rollup_counts r on r.tag_id = t.id
  where t.owner_id = auth.uid()
  order by t.depth, t.name;
$$;

revoke all on function public.list_tag_tree() from public, anon;
grant execute on function public.list_tag_tree() to authenticated;
