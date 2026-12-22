-- 0009_hardening_fixes.sql
-- Correções encontradas na auditoria de QA/hardening (Prompt 12):
-- 1. Corrige alias ausente em sync_tag_descendants() ("from descendants descendant"),
--    que quebraria o reparenting de tags com descendentes no PostgreSQL.
-- 2. Remove userinfo e portas da origem em extract_domain() para evitar spoofing visual e alinhar com URL.hostname.
-- 3. Reforça filtro owner_id = new.owner_id na checagem de ciclo em set_tag_path().

create or replace function public.extract_domain(input_url text)
returns text
language plpgsql
immutable
strict
parallel safe
set search_path = public, extensions, pg_temp
as $$
declare
  v_authority text;
  v_hostport text;
  v_host text;
begin
  if input_url !~* '^https?://' then
    return null;
  end if;

  v_authority := split_part(
    split_part(split_part(input_url, '://', 2), '/', 1),
    '?',
    1
  );
  v_authority := split_part(v_authority, '#', 1);
  v_hostport := split_part(v_authority, '@', -1);

  if left(v_hostport, 1) = '[' then
    v_host := substring(v_hostport from '^(\[[^]]+\])');
  else
    v_host := split_part(v_hostport, ':', 1);
  end if;

  return nullif(lower(v_host), '');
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
          and owner_id = new.owner_id
          and path <@ old.path
      ) then
      raise exception 'tag_cycle_forbidden' using errcode = '23514';
    end if;

    select coalesce(max(depth - old.depth), 0) into v_subtree_height
    from public.tags
    where owner_id = new.owner_id
      and path <@ old.path;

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
        and child.owner_id = new.owner_id
      union all
      select
        child.id,
        (descendant.new_path || subpath(child.path, extensions.nlevel(old.path)))::extensions.ltree as new_path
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


