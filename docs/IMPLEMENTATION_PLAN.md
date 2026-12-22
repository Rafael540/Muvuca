# Plano de implementação — Muvuca

## Etapa 1 — Fundação técnica

Status: concluída (base já existente no repositório; esta execução validou e completou setup agentic do Storybook).

### Escopo aplicado
- Next.js (App Router) + TypeScript estrito.
- Tailwind CSS v4 + tokens em `src/app/globals.css`.
- shadcn/ui base (`components.json`, `src/components/ui/*`).
- Geist Sans/Mono no layout da app e no preview do Storybook.
- Estrutura `src/app`, `src/components`, `src/features`, `src/lib`.
- Alias `@/*`.
- ESLint + Prettier.
- Vitest (unit) e Playwright (e2e) configurados.
- `.env.example` com variáveis públicas/servidor Supabase.
- Integração base Supabase (`client/server/middleware/route`) sem lógica de domínio.
- Scripts de dev/CI (`lint`, `typecheck`, `test`, `build`, checks).
- Storybook (`@storybook/nextjs-vite`) com docs/a11y/MCP addon, estilos globais e story mínima de validação.

### Decisões técnicas registradas
- Setup agentic oficial aplicado via `storybook automigrate skills` (Storybook 11), gerando seção de skills em `AGENTS.md`/`CLAUDE.md` e skills locais em `.claude/skills/`.
- MCP do Storybook habilitado com `@storybook/addon-mcp` no `.storybook/main.ts`; registro local de agente em `.mcp.json` (`http://localhost:6006/mcp`).
- Preview do Storybook carrega Geist via `next/font/google` para paridade visual com a app.

### Fora de escopo (não avançar nesta etapa)
- Funcionalidades de negócio (itens, tags, busca, importação, auth flows de produto).
- Design System completo.

## Etapa 2 — Modelo de dados (primeira versão)

Status: concluída (modelo base já existia em migrations 0001-0003/0005-0006; adicionada lacuna de preferências).

### Escopo aplicado
- `auth.users` (Supabase Auth) como identidade de usuário; dados de domínio referenciam `owner_id`.
- `public.tags`: hierarquia (`parent_id` auto-FK composta por owner), `path ltree`, `depth`, cor, descrição, timestamps.
- `public.items`: `kind` (`link|prompt`), campos por modalidade, `favorite`, `archived_at`, `domain`/`normalized_url` derivados, timestamps.
- `public.item_tags`: N:N item-tag com `owner_id` e FKs compostas por owner.
- `public.user_preferences`: preferência de tema por usuário (`light|dark|system`), 1 linha por owner.
- Integridade: PKs, FKs, UNIQUE (incl. URL normalizada por owner para links; nome de tag por pai/owner), CHECKs (comprimentos, modalidade link/prompt, tema, profundidade 0..5).
- Índices: lookup por owner/parent/path (GiST), ordenação/listagem de itens, unicidade parcial de URL, índices de suporte em `item_tags`.
- Exclusão: `ON DELETE CASCADE` de `auth.users`; cascade em filhos/associações; vínculo item-tag depende de item/tag do mesmo owner.
- Hierarquia: triggers impedem ciclo, parent cruzado entre owners, profundidade > 5 e recalculam `path/depth` da subárvore.

### Decisões técnicas registradas
- `user_preferences` usa `owner_id` como PK para consistência com padrão de ownership/RLS e reuso de `enforce_owner()`.
- Tema aceita `system` além de `light/dark` para cobrir preferência padrão do produto/OS (CU018) sem nova migration.
- Não criada tabela `users` espelho; referência direta a `auth.users` mantém fonte de verdade única.
- Migrations 0005/0006 (busca/importação) já presentes no histórico foram mantidas intactas; não fazem parte desta entrega.

### Validação
- `pnpm test` (Vitest) passou.
- `supabase test db` não executado neste ambiente (Docker/Supabase CLI local indisponível no PATH/daemon).

## Etapa 3 — Autenticação, autorização e RLS

Status: concluída (base já existia; reforço de tratamento de sessão expirada/erro de callback).

### Escopo aplicado
- Supabase Auth (magic link/OTP) com callback PKCE (`exchangeCodeForSession`) em `src/app/auth/callback/route.ts`.
- Sessão SSR segura via `@supabase/ssr` (`src/lib/supabase/{server,middleware,route,client}.ts`), cookies `httpOnly`, `SameSite=Lax`, `Secure` em produção, `path=/`.
- Proteção de rotas no servidor: `src/proxy.ts` (refresh de sessão + redirect para `/login?next=...` quando não autenticado) e `requireUser()` em layout privado (`src/app/(app)/layout.tsx`).
- Login (`/login` + Server Action `signInAction`) com validação Zod, redirect seguro (`next`), sem enumeração de contas; logout (`signOutAction`) com `signOut()` + redirect.
- Tratamento de sessão/link inválido/expirado: callback falho redireciona para `/login?...&error=1` com mensagem genérica.
- RLS deny-by-default em todas as tabelas privadas (`tags`, `items`, `item_tags`, `user_preferences`, `import_sessions`, `rate_limit_events`): `ENABLE`+`FORCE RLS`, policies apenas `authenticated` com `owner_id = auth.uid()`; `item_tags` valida ownership de item e tag.

### Revisão de segurança (resumo)
- Autorização no servidor (proxy/layout/actions/handlers), nunca só no frontend.
- `getUser()` usado para validar sessão; sem confiança em payload de cliente para `owner_id`.
- Redirects internos validados (`safeRedirect`) contra open redirect.
- Sem `service_role` no client; segredos não expostos em `NEXT_PUBLIC_*`.
- Logs estruturados sem tokens/cookies/URLs completas/payloads sensíveis.

### Validação
- `pnpm test` ✅ (inclui callback/redirect/auth guard).
- `pnpm lint` ✅
- `pnpm typecheck` ✅
- `pnpm build` ✅
- Testes pgTAP de RLS/ownership existem (`items_rls_test.sql`, `tags_triggers_test.sql`, `preferences_rls_test.sql`, etc.); execução DB local não feita neste ambiente (sem Docker).

## Etapa 7 — Galeria, Tag Rollup e navegação

Status: concluída.

### Escopo aplicado
- Galeria principal reutiliza `SearchCommand` com grid responsivo de cards, busca, filtros, ordenação, loading skeleton, empty states e erros recuperáveis.
- Visualização por Tag: estado da tag vem da URL (`tag`, `exact`), com header contextual, contadores exatos/rollup, toggle "Incluir tags filhas" (rollup) vs "Somente esta tag".
- Navegação pai/filha: sidebar/mobile com árvore hierárquica expansível, links para tags filhas e retorno ao pai.
- Breadcrumbs na visualização por Tag (Biblioteca/Seção > ancestrais > tag atual).
- RPC `public.list_tag_tree()` (`0008_tag_tree_rpc.sql`) retorna árvore com `exact_count` e `rollup_count` deduplicado (exclui arquivados); fallback para `fetchTagOptions` quando migration 0008 não está aplicada.

### Decisões técnicas registradas
- Tag selecionada/`exact` ficam na query string para deep-link, back/forward e sincronização entre sidebar, breadcrumbs, filtros e galeria.
- Rollup usa `search_items` existente (`ltree <@` + dedupe por `EXISTS`) para itens; contadores usam RPC dedicada com `count(distinct item_id)` sobre descendência.
- Sem rota nova de tag no MVP; navegação por query mantém compatibilidade com `/`, `/favoritos` e `/arquivo`.

### Validação
- `node node_modules/typescript/bin/tsc --noEmit` ✅
- `node node_modules/eslint/bin/eslint.js .` ✅
- `node node_modules/vitest/vitest.mjs run` ✅ (20 files, 107 tests)
- `supabase/tests/database/tag_tree_test.sql` adicionado (hierarquia real 0..5, ramo paralelo, dedupe multi-tag, rollup=search, isolamento RLS, anon). Execução `supabase test db` não rodada aqui (Docker/Supabase CLI indisponível).

## Etapa 8 — Busca, filtros e ordenação

Status: concluída.

### Escopo aplicado
- Busca textual já usa PostgreSQL/Supabase (`search_items` RPC: FTS + trigram + unaccent), sem infra externa.
- Filtros combinados (tipo, tag, favorito, arquivado, tag exata/rollup) + ordenação (`recent|updated|title`) refletidos na URL para navegação previsível.
- Estado de filtros ativos com remoção individual/limpar tudo.
- Estados de carregando, nenhum resultado, erro e filtros ativos mantidos na galeria.

### Decisões técnicas registradas
- URL é fonte de verdade para filtros/ordem/tag; defaults de rota (`/favoritos`, `/arquivo`) preservados ao limpar.
- Paginação cursor-based e dedupe existentes mantidos; sem novas queries N+1 (1 RPC de busca por página + 1 árvore de tags cacheada por request).

### Validação
- `node node_modules/typescript/bin/tsc --noEmit` ✅
- `node node_modules/eslint/bin/eslint.js .` ✅
- `node node_modules/vitest/vitest.mjs run` ✅ (20 arquivos, 108 testes)

## Etapa 4 — Fundação do Design System e Storybook

Status: concluída (base visual/estrutural já existia; reforço de documentação de foundations no Storybook).

### Escopo aplicado
- Tokens/foundations em `src/app/globals.css` (cores, tipografia Geist, spacing, radius, sombra, motion, focus ring) alinhados ao `DESIGN.md`.
- Componentes base reutilizáveis em `src/components/ui/*` com stories: Button, Input, Textarea, Select, Dialog, DropdownMenu, Tooltip, Card, Badge, Alert, Container, EmptyState, Skeleton, Spinner, Field/Label.
- Estrutura de app shell em `src/components/layout/*` (AppShell, Sidebar nav, Mobile menu, Shell search) com stories.
- Storybook (`@storybook/nextjs-vite`) com addons docs/a11y/mcp, preview com `globals.css`, tema claro/escuro e fontes Geist.
- Foundations documentadas no Storybook (`Foundations/Tokens`), incluindo cores, tipografia, spacing/radius/sombra e foco/motion/interação.

### Decisões técnicas registradas
- Não criado Design System paralelo nem componentes de CRUD de Tags/Items nesta etapa.
- Reuso/composição de componentes existentes priorizado; sem API nova sem necessidade.
- Storybook MCP configurado (addon + `.mcp.json` local); validação prática feita por inspeção de componentes/stories + build Storybook neste ambiente (servidor MCP/Storybook não estava em execução).

### Validação
- `pnpm lint` ✅
- `pnpm typecheck` ✅
- `pnpm test` ✅
- `pnpm build` ✅
- `pnpm build-storybook` ✅
- `test:stories`/a11y runtime não executados (requer Storybook em execução).
