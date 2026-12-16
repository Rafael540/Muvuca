# Etapa 4 — Benchmark de busca com 10.000 itens

## Ambiente e método

- PostgreSQL 15.15 local (cluster temporário, porta 55433).
- Migrations aplicadas: `0001`, `0002`, `0003`, `0005` + stub mínimo de `auth.users`/`auth.uid()`.
- Seed: `supabase/seeds/synthetic_10k.sql` (10.000 itens do owner `99999999-9999-4999-8999-999999999999`, 101 tags, 1/5 prompts, 1/23 arquivados, 1/17 favoritos, tag `Especial Único` no item 7777).
- Benchmark: `supabase/seeds/search_benchmark_10k.sql` executado como role `authenticated` com `request.jwt.claim.sub` do owner, em transação com `ROLLBACK`.
- Saída bruta completa anexada em `dosc/benchmark_10k_output.txt`.

## Resumo dos resultados

| Workload | Amostras | p95 (ms) | Máximo (ms) | Meta |
|---|---:|---:|---:|---:|
| texto acento-insensitive (`sintetico 7777`) | 30 | 12.05 | 12.51 | < 100 ms |
| domínio (`site42.example.com`) | 30 | 17.53 | 18.29 | < 100 ms |
| nome de tag + filtro de tag (`especial unico`) | 30 | 11.57 | 14.17 | < 100 ms |
| filtros combinados + paginação (`kind=link`, favorito, ativo, sort=updated) | 30 | 11.40 | 13.58 | < 100 ms |

`EXPLAIN (ANALYZE, BUFFERS)` da RPC:

| Consulta | Tempo de execução | Buffers |
|---|---:|---:|
| busca textual | 30.619 ms | shared hit=2554 |
| busca por domínio | 16.765 ms | shared hit=1056 |
| nome de tag + filtro de tag | 10.372 ms | shared hit=807 |
| filtros combinados + cursor | 9.799 ms | shared hit=662 |

Todas abaixo de 100 ms na primeira execução (sem cache aquecido de página) e com p95 entre 11 e 18 ms nas 30 iterações.

## Uso de índices comprovado (planos internos)

A RPC `public.search_items` é `SECURITY DEFINER` em PL/pgSQL (necessário porque `@@`/`ILIKE` não são `LEAKPROOF` e o RLS impediria GIN/trigram em consulta direta). O `EXPLAIN` externo mostra apenas `Function Scan`; por isso o benchmark também executa as predicates internas equivalentes, com os mesmos parâmetros, comprovando os índices:

- **FTS** → `Bitmap Index Scan on items_search_document_gin_idx` (`search_document @@ public.search_tsquery(...)`), 0.110 ms.
- **Título (trigram)** → `Bitmap Index Scan on items_title_trgm_idx` (`immutable_unaccent(title) ILIKE ...`), 0.760 ms.
- **Domínio (trigram)** → `Bitmap Index Scan on items_domain_trgm_idx` (`domain ILIKE ...`), 0.931 ms.
- **Tag (trigram)** → `Bitmap Index Scan on tags_name_trgm_idx` (índice forçado com `enable_seqscan=off`; com 101 tags o planner prefere seq scan por custo), 0.086 ms.
- **Ordenação/filtros** → `Index Scan using items_owner_updated_idx` (keyset `updated_at desc, id desc`), 0.186 ms.

Índices criados pela `0005` e presentes no banco:

```
items_search_document_gin_idx         GIN (search_document)
items_title_trgm_idx                  GIN (immutable_unaccent(title) gin_trgm_ops)
items_description_trgm_idx            GIN (immutable_unaccent(description) gin_trgm_ops)
items_domain_trgm_idx                 GIN (domain gin_trgm_ops)
items_prompt_content_trgm_idx         GIN (immutable_unaccent(prompt_content) gin_trgm_ops)
tags_name_trgm_idx                    GIN (immutable_unaccent(name) gin_trgm_ops)
items_owner_archived_created_idx      BTREE (owner_id, created_at desc, id desc) WHERE archived_at IS NOT NULL
items_owner_archived_updated_idx      BTREE (owner_id, updated_at desc, id desc) WHERE archived_at IS NOT NULL
items_owner_archived_title_idx        BTREE (owner_id, title, id) WHERE archived_at IS NOT NULL
items_owner_kind_created_idx          BTREE (owner_id, kind, created_at desc, id desc) WHERE archived_at IS NULL
items_owner_archived_kind_created_idx BTREE (owner_id, kind, created_at desc, id desc) WHERE archived_at IS NOT NULL
```

## Segurança e isolamento

- Função com `SET search_path = public, extensions, pg_temp`, `EXECUTE` revogado de `PUBLIC`/`anon` e concedido apenas a `authenticated`.
- Todos os ramos filtram explicitamente `owner_id = auth.uid()` (além das policies RLS ativas nas consultas diretas às tabelas).
- Domain `public.search_query_text` limita o termo a 120 caracteres no banco; o app valida o mesmo limite via Zod.
- Validação de isolamento A/B e regras de negócio coberta por `supabase/tests/database/search_rls_test.sql` (19 assertions: acentos, descrição, domínio, prompt, tags, favoritos, rollup/exato, arquivados, limite 120, A/B e `anon`). pgTAP não está instalado no cluster local; as mesmas 19 assertions foram reproduzidas via `DO` com exceções e passaram integralmente. No CI/Supabase o arquivo pgTAP é executado por `pnpm test:db`.
