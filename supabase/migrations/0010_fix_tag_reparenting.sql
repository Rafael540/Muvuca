-- Keep descendant paths and depths correct when a tag is moved.
create or replace function public.sync_tag_descendants()
returns trigger
language plpgsql
set search_path = public, extensions, pg_temp
as $$
begin
  if new.path is not distinct from old.path then
    return null;
  end if;
  if current_setting('muvuca.syncing_tag_path', true) = 'on' then
    return null;
  end if;

  begin
    perform set_config('muvuca.syncing_tag_path', 'on', true);

    with recursive descendants as (
      select
        child.id,
        (new.path || subpath(child.path, extensions.nlevel(old.path)))::extensions.ltree as new_path
      from public.tags child
      where child.parent_id = new.id
        and child.owner_id = new.owner_id
      union all
      select
        child.id,
        (descendant.new_path || subpath(child.path, extensions.nlevel(child.path) - 1))::extensions.ltree as new_path
      from public.tags child
      join descendants descendant on descendant.id = child.parent_id
      where child.owner_id = new.owner_id
    )
    update public.tags tag
    set path = descendant.new_path,
        depth = extensions.nlevel(descendant.new_path) - 1
    from descendants descendant
    where tag.id = descendant.id
      and tag.owner_id = new.owner_id;

    perform set_config('muvuca.syncing_tag_path', 'off', true);
  exception
    when others then
      perform set_config('muvuca.syncing_tag_path', 'off', true);
      raise;
  end;

  return null;
end;
$$;

-- The BEFORE trigger can change path while the original UPDATE only names parent_id.
drop trigger if exists tags_03_sync_descendants on public.tags;
create trigger tags_03_sync_descendants
  after update on public.tags
  for each row execute function public.sync_tag_descendants();
