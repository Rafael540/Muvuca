create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public, extensions, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.enforce_owner()
returns trigger
language plpgsql
set search_path = public, extensions, pg_temp
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'autenticacao_required' using errcode = '42501';
  end if;

  if tg_op = 'INSERT' then
    if new.owner_id is null then
      new.owner_id := v_uid;
    elsif new.owner_id <> v_uid then
      raise exception 'owner_forbidden' using errcode = '42501';
    end if;
  elsif new.owner_id is distinct from old.owner_id then
    raise exception 'owner_immutable' using errcode = '42501';
  end if;

  return new;
end;
$$;

create or replace function public.set_item_derived_fields()
returns trigger
language plpgsql
set search_path = public, extensions, pg_temp
as $$
begin
  if tg_op = 'UPDATE' and new.created_at is distinct from old.created_at then
    raise exception 'created_at_immutable' using errcode = '42501';
  end if;

  if new.kind = 'link' then
    new.domain := public.extract_domain(new.url);
    new.normalized_url := public.normalize_url(new.url);
  else
    new.domain := null;
    new.normalized_url := null;
  end if;

  return new;
end;
$$;

create or replace function public.set_tag_path()
returns trigger
language plpgsql
set search_path = public, extensions, pg_temp
as $$
declare
  v_label extensions.ltree;
  v_parent public.tags%rowtype;
  v_subtree_height integer;
begin
  new.normalized_name := public.normalize_tag_name(new.name);
  v_label := ('t_' || replace(new.id::text, '-', '_'))::extensions.ltree;

  if tg_op = 'INSERT' then
    if new.parent_id is null then
      new.path := v_label;
      new.depth := 0;
      return new;
    end if;

    select * into v_parent
    from public.tags
    where id = new.parent_id
      and owner_id = new.owner_id;

    if not found then
      raise exception 'parent_forbidden' using errcode = '42501';
    end if;
    if v_parent.depth >= 5 then
      raise exception 'tag_depth_exceeded' using errcode = '23514';
    end if;

    new.path := v_parent.path || v_label;
    new.depth := v_parent.depth + 1;
    return new;
  end if;

  if new.parent_id is distinct from old.parent_id then
    if new.parent_id is not null
      and exists (
        select 1
        from public.tags
        where id = new.parent_id
          and path <@ old.path
      ) then
      raise exception 'tag_cycle_forbidden' using errcode = '23514';
    end if;

    select coalesce(max(depth - old.depth), 0) into v_subtree_height
    from public.tags
    where path <@ old.path;

    if new.parent_id is null then
      new.path := v_label;
      new.depth := 0;
    else
      select * into v_parent
      from public.tags
      where id = new.parent_id
        and owner_id = new.owner_id;

      if not found then
        raise exception 'parent_forbidden' using errcode = '42501';
      end if;

      new.path := v_parent.path || v_label;
      new.depth := v_parent.depth + 1;
    end if;

    if new.depth + v_subtree_height > 5 then
      raise exception 'tag_depth_exceeded' using errcode = '23514';
    end if;
  end if;

  return new;
end;
$$;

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
      union all
      select
        child.id,
        (descendant.new_path || subpath(child.path, extensions.nlevel(old.path)))::extensions.ltree as new_path
      from public.tags child
      join descendants descendant on descendant.id = child.parent_id
    )
    update public.tags tag
    set path = descendant.new_path,
        depth = extensions.nlevel(descendant.new_path) - 1
    from descendants
    where tag.id = descendant.id;

    perform set_config('muvuca.syncing_tag_path', 'off', true);
  exception
    when others then
      perform set_config('muvuca.syncing_tag_path', 'off', true);
      raise;
  end;

  return null;
end;
$$;

drop trigger if exists tags_01_enforce_owner on public.tags;
create trigger tags_01_enforce_owner
  before insert or update of owner_id on public.tags
  for each row execute function public.enforce_owner();

drop trigger if exists tags_02_set_path on public.tags;
create trigger tags_02_set_path
  before insert or update of parent_id, owner_id, name on public.tags
  for each row execute function public.set_tag_path();

drop trigger if exists tags_03_sync_descendants on public.tags;
create trigger tags_03_sync_descendants
  after update of path on public.tags
  for each row execute function public.sync_tag_descendants();

drop trigger if exists items_01_enforce_owner on public.items;
create trigger items_01_enforce_owner
  before insert or update of owner_id on public.items
  for each row execute function public.enforce_owner();

drop trigger if exists items_02_derived_fields on public.items;
create trigger items_02_derived_fields
  before insert or update of url, kind, created_at on public.items
  for each row execute function public.set_item_derived_fields();

drop trigger if exists item_tags_01_enforce_owner on public.item_tags;
create trigger item_tags_01_enforce_owner
  before insert or update of owner_id on public.item_tags
  for each row execute function public.enforce_owner();

drop trigger if exists tags_99_set_updated_at on public.tags;
create trigger tags_99_set_updated_at
  before update on public.tags
  for each row execute function public.set_updated_at();

drop trigger if exists items_99_set_updated_at on public.items;
create trigger items_99_set_updated_at
  before update on public.items
  for each row execute function public.set_updated_at();

drop trigger if exists item_tags_99_set_updated_at on public.item_tags;
create trigger item_tags_99_set_updated_at
  before update on public.item_tags
  for each row execute function public.set_updated_at();
