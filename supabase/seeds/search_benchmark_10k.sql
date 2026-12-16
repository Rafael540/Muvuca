-- search_benchmark_10k.sql
-- Executa EXPLAIN (ANALYZE, BUFFERS) e mede p95 sobre a carga de 10.000 itens.
-- Pre-requisito: rodar supabase/seeds/synthetic_10k.sql no banco alvo.
-- Uso: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/seeds/search_benchmark_10k.sql

begin;

set local role authenticated;
select set_config(
  'request.jwt.claim.sub',
  '99999999-9999-4999-8999-999999999999',
  true
);

\echo '=== EXPLAIN 1: busca textual (acento-insensitive) ==='
explain (analyze, buffers, format text)
select *
from public.search_items(
  p_query => 'sintetico 7777',
  p_sort => 'recent',
  p_limit => 20
);

\echo '=== EXPLAIN 2: busca por dominio ==='
explain (analyze, buffers, format text)
select *
from public.search_items(
  p_query => 'site42.example.com',
  p_sort => 'recent',
  p_limit => 20
);

\echo '=== EXPLAIN 3: busca por nome de tag (combinada com filtro de tag) ==='
explain (analyze, buffers, format text)
select *
from public.search_items(
  p_query => 'especial unico',
  p_tag_id => (
    select id
    from public.tags
    where name = 'Especial Único'
    limit 1
  ),
  p_sort => 'title',
  p_limit => 20
);

\echo '=== EXPLAIN 4: filtros combinados + paginacao por cursor ==='
explain (analyze, buffers, format text)
select *
from public.search_items(
  p_kind => 'link',
  p_favorite => true,
  p_archived => false,
  p_sort => 'updated',
  p_limit => 20
);

-- A funcao search_items e SECURITY DEFINER em PL/pgSQL: o EXPLAIN externo
-- mostra apenas Function Scan. Para comprovar o uso dos indices internamente,
-- repetimos abaixo as predicates principais com o mesmo owner_id fixo.
reset role;
\echo '=== PLANO INTERNO 1a: FTS (GIN em search_document) ==='
explain (analyze, buffers, format text)
select i.id
from public.items i
where i.owner_id = '99999999-9999-4999-8999-999999999999'::uuid
  and i.search_document @@ public.search_tsquery('sintetico 7777')
limit 20;

\echo '=== PLANO INTERNO 1b: trigram em titulo ==='
explain (analyze, buffers, format text)
select i.id
from public.items i
where i.owner_id = '99999999-9999-4999-8999-999999999999'::uuid
  and public.immutable_unaccent(i.title)
    ilike public.search_like_pattern('sintetico 7777')
limit 20;

\echo '=== PLANO INTERNO 2: trigram em dominio ==='
explain (analyze, buffers, format text)
select i.id
from public.items i
where i.owner_id = '99999999-9999-4999-8999-999999999999'::uuid
  and i.domain ilike public.search_like_pattern('site42.example.com')
limit 20;

\echo '=== PLANO INTERNO 3: trigram em tags.name (indice forcado; 101 tags usam seq scan por custo) ==='
set local enable_seqscan = off;
explain (analyze, buffers, format text)
select t.id
from public.tags t
where public.immutable_unaccent(t.name)
    ilike public.search_like_pattern('especial unico')
limit 20;
reset enable_seqscan;

\echo '=== PLANO INTERNO 4: ordenacao composta (updated_at) ==='
explain (analyze, buffers, format text)
select i.id
from public.items i
where i.owner_id = '99999999-9999-4999-8999-999999999999'::uuid
  and i.archived_at is null
  and i.kind = 'link'
  and i.favorite = true
order by i.updated_at desc, i.id desc
limit 20;

\echo '=== INDICES DE BUSCA PRESENTES ==='
select indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and (
    indexname like '%search_document%'
    or indexname like '%trgm%'
    or indexname like '%archived%'
    or indexname like '%kind%'
  )
order by indexname;

set local role authenticated;

create temp table benchmark_timings (
  workload text not null,
  elapsed_ms double precision not null
) on commit drop;

do $$
declare
  v_iterations integer := 30;
  v_iteration integer;
  v_started timestamptz;
  v_elapsed double precision;
  v_workload text;
  v_query text;
  v_kind public.item_kind;
  v_favorite boolean;
  v_sort public.search_sort;
  v_tag_id uuid;
begin
  select id into v_tag_id
  from public.tags
  where name = 'Especial Único'
  limit 1;

  for v_iteration in 1..v_iterations loop
    v_started := clock_timestamp();
    perform count(*)
    from public.search_items(
      p_query => 'sintetico 7777',
      p_sort => 'recent',
      p_limit => 20
    );
    v_elapsed := extract(epoch from clock_timestamp() - v_started) * 1000;
    insert into benchmark_timings values ('texto_acento_insensitive', v_elapsed);

    v_started := clock_timestamp();
    perform count(*)
    from public.search_items(
      p_query => 'site42.example.com',
      p_sort => 'recent',
      p_limit => 20
    );
    v_elapsed := extract(epoch from clock_timestamp() - v_started) * 1000;
    insert into benchmark_timings values ('dominio', v_elapsed);

    v_started := clock_timestamp();
    perform count(*)
    from public.search_items(
      p_query => 'especial unico',
      p_tag_id => v_tag_id,
      p_sort => 'title',
      p_limit => 20
    );
    v_elapsed := extract(epoch from clock_timestamp() - v_started) * 1000;
    insert into benchmark_timings values ('tag_nome_com_filtro', v_elapsed);

    v_started := clock_timestamp();
    perform count(*)
    from public.search_items(
      p_kind => 'link',
      p_favorite => true,
      p_archived => false,
      p_sort => 'updated',
      p_limit => 20
    );
    v_elapsed := extract(epoch from clock_timestamp() - v_started) * 1000;
    insert into benchmark_timings values ('filtros_combinados', v_elapsed);
  end loop;
end $$;

\echo '=== p95 (ms) por workload em 10.000 itens ==='
select
  workload,
  count(*) as samples,
  round(percentile_cont(0.95) within group (order by elapsed_ms)::numeric, 2) as p95_ms,
  round(max(elapsed_ms)::numeric, 2) as max_ms
from benchmark_timings
group by workload
order by workload;

rollback;
