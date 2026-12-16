-- synthetic_10k.sql
-- Carga sintetica de 10.000 itens para benchmark local da busca (nao executar em producao).
-- Uso: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/seeds/synthetic_10k.sql

begin;

select set_config(
  'request.jwt.claim.sub',
  '99999999-9999-4999-8999-999999999999',
  true
);

insert into auth.users (id, email)
values (
  '99999999-9999-4999-8999-999999999999',
  'benchmark@muvuca.local'
)
on conflict (id) do nothing;

delete from public.item_tags
where owner_id = '99999999-9999-4999-8999-999999999999';

delete from public.items
where owner_id = '99999999-9999-4999-8999-999999999999';

delete from public.tags
where owner_id = '99999999-9999-4999-8999-999999999999';

insert into public.items (
  owner_id,
  kind,
  title,
  description,
  url,
  prompt_content,
  favorite,
  created_at,
  updated_at,
  archived_at
)
select
  '99999999-9999-4999-8999-999999999999'::uuid,
  case
    when g % 5 = 0 then 'prompt'::public.item_kind
    else 'link'::public.item_kind
  end,
  'Item sintetico ' || g || ' '
    || (array['Café', 'Pão', 'Viagem', 'Receita', 'Design', 'Código'])[1 + (g % 6)],
  'Descrição sintética para benchmark ' || g,
  case
    when g % 5 = 0 then null
    else 'https://site' || (g % 200) || '.example.com/item/' || g
  end,
  case
    when g % 5 = 0 then
      'Prompt sintético de benchmark número ' || g
      || ' com instruções detalhadas para Viagem, Receita e Design.'
    else null
  end,
  (g % 17 = 0),
  now() - (g || ' minutes')::interval,
  now() - (g || ' minutes')::interval,
  case when g % 23 = 0 then now() else null end
from generate_series(1, 10000) as g;

insert into public.tags (owner_id, parent_id, name, color)
select
  '99999999-9999-4999-8999-999999999999'::uuid,
  null,
  'Categoria ' || lpad(g::text, 3, '0'),
  'slate'::public.tag_color
from generate_series(1, 100) as g;

insert into public.tags (owner_id, parent_id, name, color)
values (
  '99999999-9999-4999-8999-999999999999',
  null,
  'Especial Único',
  'indigo'
);

with numbered_items as (
  select
    id,
    row_number() over (order by created_at desc, id desc) as rn
  from public.items
  where owner_id = '99999999-9999-4999-8999-999999999999'
),
numbered_tags as (
  select
    id,
    row_number() over (order by name) as rn
  from public.tags
  where owner_id = '99999999-9999-4999-8999-999999999999'
    and name like 'Categoria %'
)
insert into public.item_tags (item_id, tag_id, owner_id)
select
  ni.id,
  nt.id,
  '99999999-9999-4999-8999-999999999999'::uuid
from numbered_items ni
join numbered_tags nt on nt.rn = ((ni.rn - 1) % 100) + 1
where ni.rn <= 10000;

insert into public.item_tags (item_id, tag_id, owner_id)
select
  ni.id,
  special.id,
  '99999999-9999-4999-8999-999999999999'::uuid
from (
  select
    id,
    row_number() over (order by created_at desc, id desc) as rn
  from public.items
  where owner_id = '99999999-9999-4999-8999-999999999999'
) ni
cross join (
  select id
  from public.tags
  where owner_id = '99999999-9999-4999-8999-999999999999'
    and name = 'Especial Único'
) special
where ni.rn = 7777
on conflict (item_id, tag_id) do nothing;

analyze public.items;
analyze public.tags;
analyze public.item_tags;

commit;
