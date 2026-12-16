# Decisoes — Etapa 0 (Alinhamento de Contrato e Fundacao Segura)

Data: 2026-12-14
Status: rascunho operacional para inicio da Etapa 0. Itens "PENDENTE" exigem confirmacao antes de implementar a etapa dependente.

## Fechadas (usar como contrato na implementacao)

| ID | Decisao | Impacto |
|---|---|---|
| I-01 | MVP sem thumbnail/favicon manual/remoto e sem nota curta separada. Card usa fallback monograma/dominio (16:10). `items` nao tera colunas de imagem/nota no MVP. | `img-src 'self' data:`; sem `<img>` remota; reintroducao so com revisao PRD+schema+CSP. |
| I-02 | Busca cobre titulo, descricao, dominio, conteudo de prompt e nome de tag; case/accent-insensitive. | `search_document` usa `immutable_unaccent`; busca por tag via join/CTE+UNION (nao embutir M:N em coluna gerada). |
| I-03 | `unaccent` direto nao entra em generated column (nao e IMMUTABLE). | Criar `public.immutable_unaccent(text)` na 0001 (`IMMUTABLE STRICT PARALLEL SAFE`, `search_path=public`, dicionario fixo). |
| I-04 | `tags.path` usa label ltree imutavel derivado do UUID. | Label `t_` + `replace(id::text,'-','_')`; raiz=`label`, filho=`parent.path||label`; nunca derivar path do name. |
| I-05a | Unicidade de tags raiz nao pode depender de NULL em UNIQUE simples. | `UNIQUE NULLS NOT DISTINCT (owner_id, parent_id, name)`. |
| I-06 | Preview de importacao nao fica em memoria de processo (serverless). | `public.import_sessions` (RLS/FORCE, TTL, payload validado/limitado, consumo atomico); sem payload assinado pelo cliente. |
| I-07 | Paginacao por cursor + ordenacao recente/titulo/atualizacao. | Indices compostos por visao/filtro+sort+desempate com `id`; keyset cursor com `id`; collation de titulo definida na Etapa 0. |
| I-10 | Versoes exatas, sem `^/~`. | `@latest` so no bootstrap e normalizado no mesmo commit; `packageManager` fixado; `pnpm-lock.yaml`; CI com `--frozen-lockfile`. |
| I-11 | `.env.example` deve ser rastreado. | `.gitignore`: manter `.env*` e adicionar `!.env.example` apos; validar `git check-ignore -v .env.example` sem saida. |
| PRD | `prompt_content` max 50.000 chars (Zod + CHECK DB). | Limite de payload e FTS controlado. |
| PRD | Importacao: profundidade de tag >5 achata no nivel 5 com aviso na previa. | Nao rejeitar ramo por profundidade de tag; parser tera cap estrutural separado (pendente). |
| PRD | Excluir tag pai remove subarvore de tags com confirmacao explicita, preservando itens (desassocia apenas). | FK/trigger de delete em cascata na arvore de tags; `items` intactos. |
| PRD | Arquivados fora da galeria principal, busca padrao e contadores ativos; acessiveis apenas na visao Arquivados. | Filtros default `archived_at IS NULL`. |
| P-05 (Etapa 1) | Provedor MVP confirmado: **magic link por e-mail**, PKCE via `@supabase/ssr`. Contas A/B reais sao credenciais externas, nao versionadas. | Login usa `signInWithOtp`; E2E real depende de `E2E_MAGIC_LINK_URL_A/B`. |
| P-06 (parcial) | `proxy.ts` confirmado como convencao Next 16 e gera nonce por request. Estrategia final para tema `system`/FOUC segue pendente para Etapa 2. | Sem `middleware.ts`; CSP por request. |

## Pendentes (confirmar antes da etapa indicada)

| ID | Pendencia | Bloqueia | Default proposto (nao presumido) |
|---|---|---|---|
| P-01 | Regra canonica de `normalized_url` (host case, http/https, porta padrao, userinfo, trailing slash, fragment, tracking params, ordem query) e uniqueness `(owner_id, normalized_url)` para links. | Etapas 2/5 | Canonicalizar: lowercase host, remover fragment, remover porta padrao, normalizar trailing slash, remover `utm_*`/fbclid/gclid conhecidos, ordenar query; UNIQUE parcial por owner para links ativos+arquivados. |
| P-02 | Duplicata na importacao quando URL ja existe arquivada. | Etapa 5 | Mostrar como duplicata sinalizada `arquivado`; default pular; opcao associar tags mantendo arquivado. |
| P-03 | Unicidade canonica de `tags.name` sob mesmo pai (texto cru vs normalizado trim/casefold/unaccent). | Etapa 2 | Comparar por nome normalizado (`trim` + casefold/unaccent) para evitar duplicatas visuais; armazenar display name original. |
| P-04 | Cap de profundidade estrutural do parser HTML (anti-DoS), independente do achatamento de tags. | Etapa 5 | 200 niveis de nos HTML / 25.000 nos max; rejeitar com erro seguro. |
| P-05 | Usuarios teste A/B e URLs de magic link para CI/E2E real. | Etapa 1 (E2E) | Provedor ja fechado como magic link; credenciais fornecidas via ambiente, nunca versionadas. |
| P-06 | Tema `system` sem FOUC (nome `proxy.ts` ja fechado). | Etapa 2 | Cookie `muvuca_theme=light|dark|system`; server aplica light/dark; `system` resolve no primeiro paint por script minimo com nonce. |
| P-07 | Limites e atomicidade de rate limit. | Etapa 5 | 10 previews/h e 5 confirmacoes/h por owner; reserva atomica em transacao (`rate_limit_events`) antes do parse/RPC; 429 + Retry-After. |
| P-08 | `sonner` aprovado ou feedback nativo/shadcn. | Etapa 2 | Sem `sonner` no MVP; usar feedback nativo/shadcn acessivel (evita dependencia extra). |
| P-09 | Sentry ligado ou nao. | Etapa 6 | Desligado por default; `SENTRY_DSN` opcional server-only, sem payload sensivel. |

## Ambiente / bloqueios operacionais

- `node v24.21.0` OK.
- `corepack 0.36.0` OK; `corepack prepare pnpm@10.15.0 --activate` executado, mas shim `pnpm` nao ficou no PATH (`corepack enable` falhou com EPERM em `D:\`). Workaround: usar `corepack pnpm ...` ate ajustar PATH/shim.
- Repositorio sem app scaffold ainda (somente docs/config basica).
- Correcao de versao (decisao do usuario): Next.js `16.3.3` foi substituido por `16.5.1` (exato) porque `pnpm audit --prod` reportou advisories em 16.3.3 (patched em >=16.4.5). `eslint-config-next` tambem fixado em `16.5.1`; `pnpm audit --prod` agora limpo.
- CSP permanece sem `unsafe-inline`/`unsafe-eval` tambem em desenvolvimento (sem excecao para React dev).
- Base shadcn/ui inicial criada via `components.json`, `src/lib/utils.ts` e `src/components/ui/button.tsx`, com dependencias exatas.
- Etapa 1 usa `@supabase/ssr@0.12.7`, `@supabase/supabase-js@2.120.0` e `@playwright/test@1.66.0` (exatos). E2E permanece `skip` sem `E2E_MAGIC_LINK_URL_A/B`; testes unitarios e smoke cobrem negacao sem sessao.
