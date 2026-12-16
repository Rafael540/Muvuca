create schema if not exists extensions;
grant usage on schema extensions to public;

create extension if not exists pgcrypto with schema extensions;
create extension if not exists ltree with schema extensions;
create extension if not exists unaccent with schema extensions;
create extension if not exists pg_trgm with schema extensions;

do $$
begin
  if not exists (
    select 1
    from pg_type
    where typname = 'item_kind'
      and typnamespace = 'public'::regnamespace
  ) then
    create type public.item_kind as enum ('link', 'prompt');
  end if;

  if not exists (
    select 1
    from pg_type
    where typname = 'tag_color'
      and typnamespace = 'public'::regnamespace
  ) then
    create type public.tag_color as enum (
      'slate',
      'indigo',
      'teal',
      'amber',
      'rose',
      'violet'
    );
  end if;
end $$;

create or replace function public.immutable_unaccent(value text)
returns text
language sql
immutable
strict
parallel safe
set search_path = public, extensions, pg_temp
as $$
  select extensions.unaccent('extensions.unaccent'::regdictionary, value);
$$;

create or replace function public.normalize_tag_name(value text)
returns text
language sql
immutable
strict
parallel safe
set search_path = public, extensions, pg_temp
as $$
  select public.immutable_unaccent(lower(btrim(value)));
$$;

create or replace function public.extract_domain(input_url text)
returns text
language sql
immutable
strict
parallel safe
set search_path = public, extensions, pg_temp
as $$
  select case
    when input_url ~* '^https?://' then
      lower(
        split_part(
          split_part(
            split_part(
              split_part(input_url, '://', 2),
              '/',
              1
            ),
            '?',
            1
          ),
          '#',
          1
        )
      )
    else null
  end;
$$;

create or replace function public.normalize_url(input_url text)
returns text
language plpgsql
immutable
strict
parallel safe
set search_path = public, extensions, pg_temp
as $$
declare
  v_scheme text;
  v_authority text;
  v_hostport text;
  v_host text;
  v_port text;
  v_path text;
  v_query text;
  v_pair text;
  v_key text;
  v_pairs text[] := '{}';
  v_result text;
begin
  if input_url !~* '^https?://' then
    return input_url;
  end if;

  v_scheme := lower(substring(input_url from '^([A-Za-z]+)://'));
  v_authority := substring(input_url from '^[A-Za-z]+://([^/?#]*)');
  v_hostport := split_part(v_authority, '@', -1);
  v_host := lower(split_part(v_hostport, ':', 1));
  v_port := case
    when position(':' in v_hostport) > 0 then split_part(v_hostport, ':', 2)
    else ''
  end;

  if (v_scheme = 'http' and v_port = '80')
    or (v_scheme = 'https' and v_port = '443') then
    v_port := '';
  end if;

  v_path := substring(input_url from '^[A-Za-z]+://[^/?#]*([^?#]*)');
  if v_path is null or v_path = '' then
    v_path := '/';
  end if;
  if length(v_path) > 1 and right(v_path, 1) = '/' then
    v_path := rtrim(v_path, '/');
  end if;

  v_query := substring(input_url from '\?([^#]*)');
  if v_query is not null and v_query <> '' then
    for v_pair in select p from regexp_split_to_table(v_query, '&') as p loop
      v_key := split_part(v_pair, '=', 1);
      if v_key !~* '^(utm_|fbclid$|gclid$)' then
        v_pairs := array_append(v_pairs, v_pair);
      end if;
    end loop;
  end if;

  select array_agg(p order by p) into v_pairs from unnest(v_pairs) as p;

  v_result := v_scheme || '://' || v_host
    || case when v_port <> '' then ':' || v_port else '' end
    || v_path;

  if coalesce(array_length(v_pairs, 1), 0) > 0 then
    v_result := v_result || '?' || array_to_string(v_pairs, '&');
  end if;

  return v_result;
end;
$$;
