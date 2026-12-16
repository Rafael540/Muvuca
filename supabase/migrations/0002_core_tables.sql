create table if not exists public.tags (
  id uuid primary key default extensions.gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  parent_id uuid,
  name text not null,
  normalized_name text not null,
  color public.tag_color not null default 'slate',
  description text,
  path extensions.ltree not null,
  depth smallint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tags_owner_id_id_key unique (owner_id, id),
  constraint tags_name_length_check check (char_length(btrim(name)) between 1 and 80),
  constraint tags_description_length_check check (
    description is null or char_length(btrim(description)) <= 280
  ),
  constraint tags_depth_check check (depth between 0 and 5),
  constraint tags_parent_not_self_check check (parent_id is null or parent_id <> id),
  constraint tags_owner_parent_fkey
    foreign key (owner_id, parent_id)
    references public.tags (owner_id, id)
    on delete cascade
    on update cascade
);

create unique index if not exists tags_owner_parent_name_key
  on public.tags (owner_id, parent_id, normalized_name) nulls not distinct;

create index if not exists tags_owner_parent_idx
  on public.tags (owner_id, parent_id);

create index if not exists tags_path_gist_idx
  on public.tags using gist (path);

create table if not exists public.items (
  id uuid primary key default extensions.gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  kind public.item_kind not null,
  title text collate "C" not null,
  description text,
  url text,
  domain text,
  normalized_url text,
  prompt_content text,
  favorite boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint items_owner_id_id_key unique (owner_id, id),
  constraint items_title_length_check check (char_length(btrim(title)) between 1 and 200),
  constraint items_description_length_check check (
    description is null or char_length(btrim(description)) <= 500
  ),
  constraint items_prompt_length_check check (
    prompt_content is null or char_length(prompt_content) <= 50000
  ),
  constraint items_url_format_check check (
    url is null or url ~* '^https?://'
  ),
  constraint items_modality_check check (
    (
      kind = 'link'
      and url is not null
      and prompt_content is null
      and domain is not null
      and normalized_url is not null
    )
    or
    (
      kind = 'prompt'
      and prompt_content is not null
      and url is null
      and domain is null
      and normalized_url is null
    )
  )
);

create unique index if not exists items_owner_normalized_url_key
  on public.items (owner_id, normalized_url)
  where kind = 'link';

create index if not exists items_owner_created_idx
  on public.items (owner_id, created_at desc, id desc)
  where archived_at is null;

create index if not exists items_owner_updated_idx
  on public.items (owner_id, updated_at desc, id desc)
  where archived_at is null;

create index if not exists items_owner_title_idx
  on public.items (owner_id, title, id)
  where archived_at is null;

create index if not exists items_owner_favorites_idx
  on public.items (owner_id, created_at desc, id desc)
  where archived_at is null and favorite;

create table if not exists public.item_tags (
  item_id uuid not null references public.items (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  owner_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (item_id, tag_id),
  constraint item_tags_owner_item_fkey
    foreign key (owner_id, item_id)
    references public.items (owner_id, id)
    on delete cascade
    on update cascade,
  constraint item_tags_owner_tag_fkey
    foreign key (owner_id, tag_id)
    references public.tags (owner_id, id)
    on delete cascade
    on update cascade
);

create index if not exists item_tags_tag_item_idx
  on public.item_tags (tag_id, item_id);

create index if not exists item_tags_owner_tag_idx
  on public.item_tags (owner_id, tag_id);

alter table public.tags enable row level security;
alter table public.tags force row level security;
alter table public.items enable row level security;
alter table public.items force row level security;
alter table public.item_tags enable row level security;
alter table public.item_tags force row level security;

drop policy if exists "owner manages own tags" on public.tags;
create policy "owner manages own tags"
  on public.tags
  for all
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "owner manages own items" on public.items;
create policy "owner manages own items"
  on public.items
  for all
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

drop policy if exists "owner manages own item_tags" on public.item_tags;
create policy "owner manages own item_tags"
  on public.item_tags
  for all
  to authenticated
  using (
    owner_id = auth.uid()
    and exists (
      select 1
      from public.items
      where items.id = item_tags.item_id
        and items.owner_id = auth.uid()
    )
    and exists (
      select 1
      from public.tags
      where tags.id = item_tags.tag_id
        and tags.owner_id = auth.uid()
    )
  )
  with check (
    owner_id = auth.uid()
    and exists (
      select 1
      from public.items
      where items.id = item_tags.item_id
        and items.owner_id = auth.uid()
    )
    and exists (
      select 1
      from public.tags
      where tags.id = item_tags.tag_id
        and tags.owner_id = auth.uid()
    )
  );
