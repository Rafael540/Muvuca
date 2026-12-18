-- 0007_item_write_rpc.sql
-- Atomic create/update for items + item_tags (single transaction).

create or replace function public.create_item_with_tags(
  p_kind public.item_kind,
  p_title text,
  p_description text,
  p_url text,
  p_prompt_content text,
  p_tag_ids uuid[] default '{}'::uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_tag_ids uuid[] := coalesce(p_tag_ids, '{}'::uuid[]);
begin
  if v_uid is null then
    raise exception 'authentication_required' using errcode = '42501';
  end if;

  if coalesce(array_length(v_tag_ids, 1), 0) > 50 then
    raise exception 'too_many_tags' using errcode = '22023';
  end if;

  insert into public.items (kind, title, description, url, prompt_content)
  values (p_kind, p_title, p_description, p_url, p_prompt_content)
  returning id into v_id;

  if coalesce(array_length(v_tag_ids, 1), 0) > 0 then
    insert into public.item_tags (item_id, tag_id)
    select v_id, t.id
    from (select distinct unnest(v_tag_ids) as id) t
    where t.id is not null;
  end if;

  return v_id;
end;
$$;

create or replace function public.update_item_with_tags(
  p_id uuid,
  p_kind public.item_kind,
  p_title text,
  p_description text,
  p_url text,
  p_prompt_content text,
  p_tag_ids uuid[] default '{}'::uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_tag_ids uuid[] := coalesce(p_tag_ids, '{}'::uuid[]);
begin
  if v_uid is null then
    raise exception 'authentication_required' using errcode = '42501';
  end if;

  if p_id is null then
    raise exception 'item_not_found' using errcode = 'P0002';
  end if;

  if coalesce(array_length(v_tag_ids, 1), 0) > 50 then
    raise exception 'too_many_tags' using errcode = '22023';
  end if;

  update public.items
  set kind = p_kind,
      title = p_title,
      description = p_description,
      url = p_url,
      prompt_content = p_prompt_content
  where id = p_id
  returning id into v_id;

  if v_id is null then
    raise exception 'item_not_found' using errcode = 'P0002';
  end if;

  delete from public.item_tags where item_id = v_id;

  if coalesce(array_length(v_tag_ids, 1), 0) > 0 then
    insert into public.item_tags (item_id, tag_id)
    select v_id, t.id
    from (select distinct unnest(v_tag_ids) as id) t
    where t.id is not null;
  end if;

  return v_id;
end;
$$;

revoke all on function public.create_item_with_tags(public.item_kind, text, text, text, text, uuid[]) from public, anon;
grant execute on function public.create_item_with_tags(public.item_kind, text, text, text, text, uuid[]) to authenticated;

revoke all on function public.update_item_with_tags(uuid, public.item_kind, text, text, text, text, uuid[]) from public, anon;
grant execute on function public.update_item_with_tags(uuid, public.item_kind, text, text, text, text, uuid[]) to authenticated;
