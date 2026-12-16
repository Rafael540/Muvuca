# Graph Report - Muvuca  (2026-12-16)

## Corpus Check
- 119 files · ~46,953 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 7 file(s) not represented in the graph (top: (none) 3, .example 1, .zip 1)

## Summary
- 681 nodes · 1249 edges · 43 communities (36 shown, 7 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 15 edges (avg confidence: 0.89)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cc0d283d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- DESIGN.md
- AppShell.tsx
- auth/actions.ts
- env.test.ts
- steps
- Parte 1 — Análise Crítica da Arquitetura e Documentação
- compilerOptions
- smoke-headers.mjs
- components.json
- PRD — Muvuca
- Arquitetura — Muvuca
- scripts
- Etapa 6 — Checklist de release e rollback
- ChatGPT project context
- DECISOES_ETAPA_0.md
- postcss.config.mjs
- query.ts
- FilterBarProps
- ImportStepper.tsx
- dependencies
- @playwright/test
- Etapa 4 — Benchmark de busca com 10.000 itens
- eslint.config.mjs
- parser.ts
- parseBookmarksHtml
- preview/route.ts
- import/schemas.ts
- preview-service.ts
- Muvuca
- Roadmap — Muvuca
- Instruções para Claude Code / Codex — Muvuca
- search/schemas.ts
- SearchCommand.tsx
- package.json
- Fluxos críticos
- LibraryCard.tsx
- app/layout.tsx
- EmptyState.tsx
- AppSidebarNavProps

## God Nodes (most connected - your core abstractions)
1. `next` - 23 edges
2. `createServerSupabaseClient()` - 21 edges
3. `vitest` - 19 edges
4. `SearchCommand()` - 18 edges
5. `compilerOptions` - 18 edges
6. `parseBookmarksHtml()` - 16 edges
7. `logEvent()` - 15 edges
8. `requireUser()` - 14 edges
9. `POST()` - 14 edges
10. `scripts` - 14 edges

## Surprising Connections (you probably didn't know these)
- `Etapa 1 — Autenticação, Sessão SSR e Proteção de Rotas` --references--> `requireUser()`  [INFERRED]
  dosc/IMPLEMENTATION_PLAN.md → src/lib/security/auth-guard.ts
- `Auth e URLs de redirecionamento` --references--> `safeRedirect()`  [INFERRED]
  dosc/ETAPA_6_SEGURANCA.md → src/lib/security/redirect.ts
- `Matriz de Mapeamento: Casos de Uso -> Componentes Técnicos` --references--> `searchLibraryAction()`  [INFERRED]
  dosc/IMPLEMENTATION_PLAN.md → src/features/search/actions.ts
- `OWASP Top 10 (A01–A10)` --references--> `requireUser()`  [INFERRED]
  dosc/ETAPA_6_SEGURANCA.md → src/lib/security/auth-guard.ts
- `Matriz de Mapeamento: Casos de Uso -> Componentes Técnicos` --references--> `requireUser()`  [INFERRED]
  dosc/IMPLEMENTATION_PLAN.md → src/lib/security/auth-guard.ts

## Import Cycles
- None detected.

## Communities (43 total, 7 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.13
Nodes (15): devDependencies, @axe-core/playwright@4.14.1, @playwright/test@1.66.0, prettier@3.10.3, supabase@3.6.0, @types/node@24.12.0, @types/react@19.2.14, typescript@5.9.3 (+7 more)

### Community 1 - "DESIGN.md"
Cohesion: 0.22
Nodes (8): Colors, Components, Do's and Don'ts, Elevation & Depth, Layout, Overview, Shapes, Typography

### Community 2 - "AppShell.tsx"
Cohesion: 0.21
Nodes (11): lucide-react, AppShell(), AppShellProps, AppSidebarNav(), NAV_ITEMS, MobileMenu(), ShellSearch(), ShellSearchProps (+3 more)

### Community 3 - "auth/actions.ts"
Cohesion: 0.14
Nodes (17): Catálogo de Casos de Uso, Matriz de Mapeamento: Casos de Uso -> Componentes Técnicos, Parte 2 — Casos de Uso Derivados e Mapeamento Técnico, LoginPage(), LoginPageProps, Button(), ButtonProps, buttonVariants (+9 more)

### Community 4 - "env.test.ts"
Cohesion: 0.25
Nodes (6): getServerEnv(), ServerEnv, serverSchema, originalEnv, PUBLIC_KEYS, SERVER_KEYS

### Community 5 - "steps"
Cohesion: 0.12
Nodes (16): NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, jobs, quality, runs-on, steps, env (+8 more)

### Community 6 - "Parte 1 — Análise Crítica da Arquitetura e Documentação"
Cohesion: 0.10
Nodes (20): 1.1 Dependências entre funcionalidades, 1.2 Inconsistências entre documentos, 1.3 Requisitos ambíguos, 1.4 Decisões arquiteturais ainda ausentes, 1.5 Riscos técnicos, 1.6 Riscos de segurança, 1.7 Possíveis gargalos (meta: <= 300ms p95 e busca <= 250ms em 10 mil itens), 1.8 Dívida técnica potencial das decisões atuais (+12 more)

### Community 7 - "compilerOptions"
Cohesion: 0.10
Nodes (20): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+12 more)

### Community 8 - "smoke-headers.mjs"
Cohesion: 0.07
Nodes (28): concurrency, cancel-in-progress, group, name, on, pull_request, push, branches (+20 more)

### Community 9 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 10 - "PRD — Muvuca"
Cohesion: 0.13
Nodes (15): Busca e experiência, Fora do escopo do MVP, Futuro (após validar o MVP), Importação, Itens, Métricas de sucesso, Objetivos do MVP, PRD — Muvuca (+7 more)

### Community 11 - "Arquitetura — Muvuca"
Cohesion: 0.25
Nodes (8): Arquitetura — Muvuca, Decisões, Diagrama lógico, Disponibilidade, custo e escala, Modelo de dados, Políticas RLS (padrão negar), Segurança por design, Variáveis e ambientes

### Community 12 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, build, check:bundle-secrets, check:secrets, check:versions, db:reset, dev, lint (+6 more)

### Community 13 - "Etapa 6 — Checklist de release e rollback"
Cohesion: 0.14
Nodes (16): 1. PrÃ©-requisitos de ambiente, 2. URLs exatas do Supabase Auth, 3. Gates locais/CI, 4. Smoke em Preview, 5. ProduÃ§Ã£o, 6. Plano de rollback, 7. CritÃ©rios de aceite da Fase 4, 8. PendÃªncias conhecidas deste checkout (+8 more)

### Community 14 - "ChatGPT project context"
Cohesion: 0.33
Nodes (5): ChatGPT project context, graphify, Next.js upgrade reminders, Project instructions, This is NOT the Next.js you know

### Community 15 - "DECISOES_ETAPA_0.md"
Cohesion: 0.50
Nodes (3): Ambiente / bloqueios operacionais, Fechadas (usar como contrato na implementacao), Pendentes (confirmar antes da etapa indicada)

### Community 18 - "query.ts"
Cohesion: 0.07
Nodes (48): Auth e URLs de redirecionamento, CSP e headers em runtime, Etapa 6 — Revisão de segurança, Observabilidade e Sentry, OWASP Top 10 (A01–A10), Resultado executivo, Riscos residuais e bloqueios externos, RLS e privilégios (+40 more)

### Community 20 - "ImportStepper.tsx"
Cohesion: 0.09
Nodes (25): ImportPage(), ImportDropzone(), ImportDropzoneProps, DuplicateDecision, ImportDuplicatesTable(), ImportDuplicatesTableProps, ImportPreviewTree(), renderFolder() (+17 more)

### Community 21 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, class-variance-authority@0.7.1, clsx@2.1.1, lucide-react@1.91.0, next@16.5.1, react@19.2.8, react-dom@19.2.8, server-only@0.0.1 (+7 more)

### Community 23 - "@playwright/test"
Cohesion: 0.16
Nodes (11): externalBaseUrl, @playwright/test, hasRealAuth, CspWindow, expectNoCspViolations(), expectNoHorizontalOverflow(), expectNoSeriousA11yViolations(), trackCspViolations() (+3 more)

### Community 24 - "Etapa 4 — Benchmark de busca com 10.000 itens"
Cohesion: 0.33
Nodes (5): Ambiente e método, Etapa 4 — Benchmark de busca com 10.000 itens, Resumo dos resultados, Segurança e isolamento, Uso de índices comprovado (planos internos)

### Community 25 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@9.39.4, eslint-config-next@16.5.1, eslint, eslint-config-next

### Community 26 - "parser.ts"
Cohesion: 0.12
Nodes (16): Capture, decodeHtmlEntities(), Frame, ImportParseErrorCode, NAMED_ENTITIES, appendCaptureText(), ParsedBookmarks, ParsedTag (+8 more)

### Community 27 - "parseBookmarksHtml"
Cohesion: 0.21
Nodes (12): cleanText(), ImportParseError, parseBookmarksHtml(), countNode(), currentFolder(), finalizeCapture(), openFolderList(), expectParseError() (+4 more)

### Community 28 - "preview/route.ts"
Cohesion: 0.06
Nodes (61): nextConfig, next, @supabase/ssr, vitest, dynamic, errorResponse(), POST(), confirmFixture (+53 more)

### Community 29 - "import/schemas.ts"
Cohesion: 0.12
Nodes (18): ImportPreviewTreeProps, ConfirmImportPayload, confirmImportSchema, DuplicateDecision, duplicateDecisionSchema, importFileRequestSchema, ImportFolder, importFolderSchema (+10 more)

### Community 30 - "preview-service.ts"
Cohesion: 0.13
Nodes (20): zod@4.6.7, @supabase/supabase-js, zod, confirmImportBatch(), mapRpcError(), rpcErrorCodeSchema, buildDuplicateEntries(), createImportPreview() (+12 more)

### Community 31 - "Muvuca"
Cohesion: 0.22
Nodes (9): Comandos esperados, Como iniciar, Documentos do projeto, Estrutura-alvo, Muvuca, Pré-requisitos, Segurança e operação, Stack decidida (+1 more)

### Community 32 - "Roadmap — Muvuca"
Cohesion: 0.22
Nodes (9): Fase 0 — Fundação segura, Fase 1 — Biblioteca essencial (MVP 1), Fase 2 — Organização e descoberta (MVP 2), Fase 3 — Importação de favoritos (MVP 3), Fase 4 — Preparação de produção (MVP completo), O que não entra no V1 sem nova decisão, Princípios de entrega, Pós-MVP — V1 (somente após uso real) (+1 more)

### Community 33 - "Instruções para Claude Code / Codex — Muvuca"
Cohesion: 0.25
Nodes (8): Banco e migrations, Checklist de pull request, Dependências e CI, Fonte de verdade, Instruções para Claude Code / Codex — Muvuca, Padrões de código, Segurança: regras inegociáveis, UI e acessibilidade

### Community 34 - "search/schemas.ts"
Cohesion: 0.17
Nodes (15): KNOWN_PARAM_KEYS, MAX_SEARCH_QUERY_LENGTH, ParamSource, parseOptionalBoolean(), parseOptionalInteger(), parseSearchFilters(), readParam(), readRawParams() (+7 more)

### Community 35 - "SearchCommand.tsx"
Cohesion: 0.18
Nodes (11): react, LibraryCardSkeletons(), FilterBar(), buildStatusMessage(), SearchCommandProps, SearchStatus, SORT_OPTIONS, SortSelect() (+3 more)

### Community 37 - "package.json"
Cohesion: 0.15
Nodes (12): prettier-plugin-tailwindcss@0.8.1, tailwindcss@4.3.5, @tailwindcss/postcss@4.3.5, @types/react-dom@19.2.3, name, packageManager, private, version (+4 more)

### Community 38 - "Fluxos críticos"
Cohesion: 0.50
Nodes (4): Autenticação, Criar/editar item, Fluxos críticos, Importar favoritos

### Community 39 - "LibraryCard.tsx"
Cohesion: 0.33
Nodes (4): fallbackLabel(), LibraryCard(), LibraryCardProps, SearchItem

### Community 40 - "app/layout.tsx"
Cohesion: 0.33
Nodes (3): geistMono, geistSans, metadata

## Knowledge Gaps
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `next` connect `preview/route.ts` to `AppShell.tsx`, `auth/actions.ts`, `package.json`, `app/layout.tsx`, `query.ts`, `dependencies`?**
  _High betweenness centrality (0.080) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.13333333333333333 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `preview/route.ts` to `package.json`, `search/schemas.ts`, `auth/actions.ts`, `env.test.ts`, `package.json`, `Etapa 6 — Checklist de release e rollback`, `query.ts`, `parseBookmarksHtml`, `import/schemas.ts`, `preview-service.ts`?**
  _High betweenness centrality (0.067) - this node is a cross-community bridge._
- **Should `auth/actions.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13666666666666666 - nodes in this community are weakly interconnected._
- **Why does `zod` connect `preview-service.ts` to `search/schemas.ts`, `auth/actions.ts`, `env.test.ts`, `package.json`, `query.ts`, `preview/route.ts`, `import/schemas.ts`?**
  _High betweenness centrality (0.064) - this node is a cross-community bridge._
- **Should `steps` be split into smaller, more focused modules?**
  _Cohesion score 0.125 - nodes in this community are weakly interconnected._
- **Should `Parte 1 — Análise Crítica da Arquitetura e Documentação` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._