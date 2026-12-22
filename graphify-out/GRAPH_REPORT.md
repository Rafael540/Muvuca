# Graph Report - Muvuca  (2026-12-22)

## Corpus Check
- 214 files · ~82,925 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 4, .example 1, .lock 1)

## Summary
- 1273 nodes · 2473 edges · 90 communities (73 shown, 17 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 64 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fd20a20d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- DESIGN.md
- AppSidebarNav.tsx
- tags/schemas.ts
- 2. Casos de uso
- steps
- Parte 1 — Análise Crítica da Arquitetura e Documentação
- compilerOptions
- ci.yml
- components.json
- PRD — Muvuca
- Arquitetura — Muvuca
- scripts
- ETAPA_6_RELEASE_CHECKLIST.md
- ChatGPT project context
- DECISOES_ETAPA_0.md
- postcss.config.mjs
- next
- next
- ImportStepper.tsx
- dependencies
- @playwright/test
- Etapa 4 — Benchmark de busca com 10.000 itens
- eslint.config.mjs
- import/schemas.ts
- parseBookmarksHtml
- preview/route.ts
- ImportPreviewTree.stories.tsx
- preview-service.ts
- Muvuca
- Roadmap — Muvuca
- Instruções para Claude Code / Codex — Muvuca
- logger.ts
- SearchCommand.tsx
- 01_ROTEIRO+PROMPTS.md
- foundations.stories.tsx
- LibraryCard.stories.tsx
- SearchCommand.tsx
- AppShell.tsx
- Button
- react
- TagGalleryHeader.tsx
- cn
- query.ts
- createServerSupabaseClient
- app/layout.tsx
- dialog.tsx
- ItemEditorDialog.stories.tsx
- docs/IMPLEMENTATION_PLAN.md
- dropdown-menu.tsx
- items/actions.ts
- MobileMenu.tsx
- ImportDuplicatesTable.stories.tsx
- badge.stories.tsx
- button.stories.tsx
- ShellSearch.stories.tsx
- TagTreeNavProps
- smoke-headers.mjs
- preferences/actions.ts
- ThemeToggle.stories.tsx
- FilterBarProps
- spinner.stories.tsx
- check-bundle-secrets.mjs
- check-source-secrets.mjs
- createServerSupabaseClient
- Preparação para o primeiro deploy
- login/page.tsx
- Requisitos funcionais
- LibraryCardSkeletons.stories.tsx
- env
- on
- AppShellProps
- search.spec.ts
- search/schemas.ts
- SearchCommand
- auth/actions.ts
- actions.test.ts
- skeleton.stories.tsx
- Props
- UserMenuProps

## God Nodes (most connected - your core abstractions)
1. `SearchCommand()` - 43 edges
2. `cn()` - 42 edges
3. `react` - 37 edges
4. `@storybook/nextjs-vite` - 37 edges
5. `next` - 34 edges
6. `createServerSupabaseClient()` - 31 edges
7. `logEvent()` - 27 edges
8. `Button` - 27 edges
9. `vitest` - 25 edges
10. `getUserOrNull()` - 22 edges

## Surprising Connections (you probably didn't know these)
- `OWASP Top 10 (A01–A10)` --references--> `requireUser()`  [INFERRED]
  dosc/ETAPA_6_SEGURANCA.md → src/lib/security/auth-guard.ts
- `Etapa 1 — Autenticação, Sessão SSR e Proteção de Rotas` --references--> `requireUser()`  [INFERRED]
  dosc/IMPLEMENTATION_PLAN.md → src/lib/security/auth-guard.ts
- `Revisão de segurança (resumo)` --references--> `safeRedirect()`  [INFERRED]
  docs/IMPLEMENTATION_PLAN.md → src/lib/security/redirect.ts
- `Registro de decisão — Prompt 04 (Design System + Storybook)` --references--> `signOutAction()`  [INFERRED]
  dosc/IMPLEMENTATION_PLAN.md → src/features/auth/actions.ts
- `Escopo aplicado` --references--> `fetchTagOptions()`  [INFERRED]
  docs/IMPLEMENTATION_PLAN.md → src/features/search/query.ts

## Import Cycles
- None detected.

## Communities (90 total, 17 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.08
Nodes (36): devDependencies, @axe-core/playwright@4.14.1, @playwright/test@1.66.0, prettier@3.10.3, prettier-plugin-tailwindcss@0.8.1, @storybook/addon-a11y@11.0.7, @storybook/addon-docs@11.0.7, @storybook/addon-mcp@11.0.7 (+28 more)

### Community 1 - "DESIGN.md"
Cohesion: 0.22
Nodes (8): Colors, Components, Do's and Don'ts, Elevation & Depth, Layout, Overview, Shapes, Typography

### Community 2 - "AppSidebarNav.tsx"
Cohesion: 0.10
Nodes (18): AppSidebarNavProps, NAV_ITEMS, ComErro, Default, meta, SemTags, Story, TagAtiva (+10 more)

### Community 3 - "tags/schemas.ts"
Cohesion: 0.22
Nodes (9): CreateTagInput, createTagSchema, descriptionSchema, nameSchema, TagColor, tagColorSchema, tagIdSchema, UpdateTagInput (+1 more)

### Community 4 - "2. Casos de uso"
Cohesion: 0.06
Nodes (34): 1.1 Atores, 1.2 Objetos de domínio, 1.3 Regras gerais, 1. Visão geral, 2. Casos de uso, 3. Matriz resumida de casos de uso, 4. Relações e dependências entre casos de uso, 5. Requisitos transversais relevantes (+26 more)

### Community 5 - "steps"
Cohesion: 0.17
Nodes (12): jobs, quality, runs-on, steps, name, run, uses, with (+4 more)

### Community 6 - "Parte 1 — Análise Crítica da Arquitetura e Documentação"
Cohesion: 0.08
Nodes (23): 1.1 Dependências entre funcionalidades, 1.2 Inconsistências entre documentos, 1.3 Requisitos ambíguos, 1.4 Decisões arquiteturais ainda ausentes, 1.5 Riscos técnicos, 1.6 Riscos de segurança, 1.7 Possíveis gargalos (meta: <= 300ms p95 e busca <= 250ms em 10 mil itens), 1.8 Dívida técnica potencial das decisões atuais (+15 more)

### Community 7 - "compilerOptions"
Cohesion: 0.08
Nodes (24): compilerOptions, types, extends, include, compilerOptions, allowJs, esModuleInterop, incremental (+16 more)

### Community 8 - "ci.yml"
Cohesion: 0.22
Nodes (6): concurrency, cancel-in-progress, group, name, offenders, packageJson

### Community 9 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 10 - "PRD — Muvuca"
Cohesion: 0.20
Nodes (10): Fora do escopo do MVP, Futuro (após validar o MVP), Métricas de sucesso, Objetivos do MVP, PRD — Muvuca, Problema, Público e necessidade, Requisitos não funcionais (+2 more)

### Community 11 - "Arquitetura — Muvuca"
Cohesion: 0.17
Nodes (12): Arquitetura — Muvuca, Autenticação, Criar/editar item, Decisões, Diagrama lógico, Disponibilidade, custo e escala, Fluxos críticos, Importar favoritos (+4 more)

### Community 12 - "scripts"
Cohesion: 0.12
Nodes (17): scripts, build, build-storybook, check:bundle-secrets, check:secrets, check:versions, db:reset, dev (+9 more)

### Community 13 - "ETAPA_6_RELEASE_CHECKLIST.md"
Cohesion: 0.14
Nodes (16): 1. PrÃ©-requisitos de ambiente, 2. URLs exatas do Supabase Auth, 3. Gates locais/CI, 4. Smoke em Preview, 5. ProduÃ§Ã£o, 6. Plano de rollback, 7. CritÃ©rios de aceite da Fase 4, 8. PendÃªncias conhecidas deste checkout (+8 more)

### Community 14 - "ChatGPT project context"
Cohesion: 0.29
Nodes (6): ChatGPT project context, graphify, Next.js upgrade reminders, Project instructions, Storybook, This is NOT the Next.js you know

### Community 15 - "DECISOES_ETAPA_0.md"
Cohesion: 0.50
Nodes (3): Ambiente / bloqueios operacionais, Fechadas (usar como contrato na implementacao), Pendentes (confirmar antes da etapa indicada)

### Community 18 - "next"
Cohesion: 0.12
Nodes (21): nextConfig, next, server-only, ArchivePage(), ArchivePageProps, dynamic, dynamic, FavoritesPage() (+13 more)

### Community 19 - "next"
Cohesion: 0.07
Nodes (42): Auth e URLs de redirecionamento, CSP e headers em runtime, Etapa 6 — Revisão de segurança, Observabilidade e Sentry, OWASP Top 10 (A01–A10), Resultado executivo, Riscos residuais e bloqueios externos, RLS e privilégios (+34 more)

### Community 20 - "ImportStepper.tsx"
Cohesion: 0.10
Nodes (24): ImportPage(), ImportResultSummary(), ImportResultSummaryProps, Default, meta, result, Story, Vazio (+16 more)

### Community 21 - "dependencies"
Cohesion: 0.14
Nodes (14): dependencies, class-variance-authority@0.7.1, clsx@2.1.1, lucide-react@1.91.0, next@16.5.1, react@19.2.8, react-dom@19.2.8, server-only@0.0.1 (+6 more)

### Community 23 - "@playwright/test"
Cohesion: 0.21
Nodes (10): externalBaseUrl, @playwright/test, hasRealAuth, CspWindow, expectNoCspViolations(), expectNoHorizontalOverflow(), expectNoSeriousA11yViolations(), trackCspViolations() (+2 more)

### Community 24 - "Etapa 4 — Benchmark de busca com 10.000 itens"
Cohesion: 0.33
Nodes (5): Ambiente e método, Etapa 4 — Benchmark de busca com 10.000 itens, Resumo dos resultados, Segurança e isolamento, Uso de índices comprovado (planos internos)

### Community 25 - "eslint.config.mjs"
Cohesion: 0.33
Nodes (5): eslintConfig, eslint@9.39.4, eslint-config-next@16.5.1, eslint, eslint-config-next

### Community 26 - "import/schemas.ts"
Cohesion: 0.15
Nodes (14): ConfirmImportPayload, confirmImportSchema, DuplicateDecision, duplicateDecisionSchema, importFileRequestSchema, importFolderSchema, importLinkSchema, ImportRejectedReason (+6 more)

### Community 27 - "parseBookmarksHtml"
Cohesion: 0.09
Nodes (30): Capture, cleanText(), decodeHtmlEntities(), Frame, ImportParseError, ImportParseErrorCode, NAMED_ENTITIES, parseBookmarksHtml() (+22 more)

### Community 28 - "preview/route.ts"
Cohesion: 0.12
Nodes (24): dynamic, errorResponse(), POST(), confirmFixture, {
  createImportPreviewMock,
  confirmImportBatchMock,
  consumeRateLimitMock,
  logEventMock,
  getUserMock,
}, previewFixture, dynamic, errorResponse() (+16 more)

### Community 29 - "ImportPreviewTree.stories.tsx"
Cohesion: 0.19
Nodes (12): ImportPreviewTree(), renderFolder(), renderLinks(), ImportPreviewTreeProps, Default, folders, links, meta (+4 more)

### Community 30 - "preview-service.ts"
Cohesion: 0.15
Nodes (18): @supabase/supabase-js, confirmImportBatch(), mapRpcError(), rpcErrorCodeSchema, buildDuplicateEntries(), chunkUrlsForQuery(), createImportPreview(), existingItemSchema (+10 more)

### Community 31 - "Muvuca"
Cohesion: 0.22
Nodes (9): Comandos esperados, Como iniciar, Documentos do projeto, Estrutura-alvo, Muvuca, Pré-requisitos, Segurança e operação, Stack decidida (+1 more)

### Community 32 - "Roadmap — Muvuca"
Cohesion: 0.22
Nodes (9): Fase 0 — Fundação segura, Fase 1 — Biblioteca essencial (MVP 1), Fase 2 — Organização e descoberta (MVP 2), Fase 3 — Importação de favoritos (MVP 3), Fase 4 — Preparação de produção (MVP completo), O que não entra no V1 sem nova decisão, Princípios de entrega, Pós-MVP — V1 (somente após uso real) (+1 more)

### Community 33 - "Instruções para Claude Code / Codex — Muvuca"
Cohesion: 0.25
Nodes (8): Banco e migrations, Checklist de pull request, Dependências e CI, Fonte de verdade, Instruções para Claude Code / Codex — Muvuca, Padrões de código, Segurança: regras inegociáveis, UI e acessibilidade

### Community 34 - "logger.ts"
Cohesion: 0.19
Nodes (11): handleLoadMore(), SearchActionResult, searchLibraryAction(), decodeCursor(), ALLOWED_FIELDS, AllowedField, isSensitiveKey(), LogPayload (+3 more)

### Community 35 - "SearchCommand.tsx"
Cohesion: 0.13
Nodes (14): buildStatusMessage(), SearchCommandProps, SearchStatus, SORT_OPTIONS, SortSelect(), SortSelectProps, Atualizados, Default (+6 more)

### Community 37 - "01_ROTEIRO+PROMPTS.md"
Cohesion: 0.06
Nodes (33): 00 — Preparação, 01 — Fundação, 02 — Banco de dados, 03 — Autenticação e segurança, 04 — Fundação visual, 05 — Tags, 06 — Items, 07 — Galeria e navegação (+25 more)

### Community 38 - "foundations.stories.tsx"
Cohesion: 0.07
Nodes (27): @storybook/nextjs-vite, ComDica, ComErro, Default, meta, Story, colors, Foundations() (+19 more)

### Community 39 - "LibraryCard.stories.tsx"
Cohesion: 0.16
Nodes (11): fallbackLabel(), LibraryCard(), LibraryCardProps, baseItem, FavoritoArquivado, Link, meta, Prompt (+3 more)

### Community 40 - "SearchCommand.tsx"
Cohesion: 0.20
Nodes (16): FilterBar(), SearchKind, buildTagTree(), compareNames(), countTagDescendants(), createsCycle(), flattenTagTree(), walk() (+8 more)

### Community 41 - "AppShell.tsx"
Cohesion: 0.30
Nodes (8): lucide-react, AppShell(), AppSidebarNav(), PageTransition(), Theme, ThemeToggle(), toggleTheme(), UserMenu()

### Community 42 - "Button"
Cohesion: 0.09
Nodes (23): class-variance-authority, PrivateAppError(), AppError(), PromptContentPanel(), PromptContentPanelProps, Alert(), AlertProps, alertVariants (+15 more)

### Community 43 - "react"
Cohesion: 0.10
Nodes (25): react, Container(), ContainerProps, Default, meta, Story, Field(), FieldProps (+17 more)

### Community 44 - "TagGalleryHeader.tsx"
Cohesion: 0.23
Nodes (16): BASE_LABELS, TagBreadcrumbs(), TagBreadcrumbsProps, SECTION_COPY, TagGalleryHeader(), TagGalleryHeaderProps, TagTreeNav(), renderNode() (+8 more)

### Community 45 - "cn"
Cohesion: 0.17
Nodes (18): baseArgs, Dark, Default, Demo(), meta, SECTION_COPY, Story, tags (+10 more)

### Community 46 - "query.ts"
Cohesion: 0.19
Nodes (12): buildSearchRpcArgs(), cursorBaseSchema, CursorPayload, cursorPayloadSchema, encodeCursor(), RpcRow, rpcRowSchema, runSearchQuery() (+4 more)

### Community 47 - "createServerSupabaseClient"
Cohesion: 0.15
Nodes (13): collectDescendantIds(), COLOR_DOT, EMPTY_FORM, Props, sortTree(), walk(), TagManagerDialog(), TagManagerDialogInner() (+5 more)

### Community 48 - "app/layout.tsx"
Cohesion: 0.20
Nodes (6): geistMono, geistSans, metadata, geistMono, geistSans, preview

### Community 49 - "dialog.tsx"
Cohesion: 0.15
Nodes (24): FieldErrors, ItemEditorDialog(), ItemEditorDialogInner(), handleResult(), submit(), readFieldErrors(), Dialog(), DialogClose() (+16 more)

### Community 50 - "ItemEditorDialog.stories.tsx"
Cohesion: 0.05
Nodes (33): storybook@11.0.7, storybook, ImportDropzone(), ImportDropzoneProps, Default, meta, Ocupado, Story (+25 more)

### Community 51 - "docs/IMPLEMENTATION_PLAN.md"
Cohesion: 0.08
Nodes (23): Decisões técnicas registradas, Decisões técnicas registradas, Decisões técnicas registradas, Decisões técnicas registradas, Decisões técnicas registradas, Escopo aplicado, Escopo aplicado, Escopo aplicado (+15 more)

### Community 52 - "dropdown-menu.tsx"
Cohesion: 0.22
Nodes (11): Ctx, DropdownMenu(), DropdownMenuContent(), DropdownMenuContextValue, DropdownMenuItem(), DropdownMenuTrigger(), Default, MenuDemo() (+3 more)

### Community 53 - "items/actions.ts"
Cohesion: 0.15
Nodes (11): CreateItemInput, createItemSchema, createLinkSchema, createPromptSchema, itemIdSchema, ItemKind, itemKindSchema, UpdateItemInput (+3 more)

### Community 54 - "MobileMenu.tsx"
Cohesion: 0.22
Nodes (6): MobileMenu(), MobileMenuProps, Default, meta, Story, tags

### Community 55 - "ImportDuplicatesTable.stories.tsx"
Cohesion: 0.20
Nodes (9): DuplicateDecision, ImportDuplicatesTable(), ImportDuplicatesTableProps, Default, duplicates, meta, SemDuplicatas, Story (+1 more)

### Community 56 - "badge.stories.tsx"
Cohesion: 0.20
Nodes (10): Badge(), BadgeProps, badgeVariants, Accent, Danger, Default, Lista, meta (+2 more)

### Community 57 - "button.stories.tsx"
Cohesion: 0.18
Nodes (10): ComIcone, Destructive, Disabled, Ghost, meta, Outline, Primary, Secondary (+2 more)

### Community 58 - "ShellSearch.stories.tsx"
Cohesion: 0.29
Nodes (6): ShellSearch(), ShellSearchProps, Default, meta, Story, Vazio

### Community 60 - "smoke-headers.mjs"
Cohesion: 0.36
Nodes (7): assertHeader(), findStaticAsset(), main(), nonceFrom(), PORT, sleep(), waitForServer()

### Community 61 - "preferences/actions.ts"
Cohesion: 0.39
Nodes (5): SetThemeResult, ResolvedTheme, resolvedThemeSchema, ThemePreference, themePreferenceSchema

### Community 62 - "ThemeToggle.stories.tsx"
Cohesion: 0.40
Nodes (4): Dark, Light, meta, Story

### Community 64 - "spinner.stories.tsx"
Cohesion: 0.29
Nodes (6): Spinner(), SpinnerProps, Default, meta, Small, Story

### Community 65 - "check-bundle-secrets.mjs"
Cohesion: 0.29
Nodes (5): forbiddenNames, offenders, root, secretValues, walk()

### Community 66 - "check-source-secrets.mjs"
Cohesion: 0.29
Nodes (6): ignoredDirectories, nonEmptySecretAssignments, offenders, root, textExtensions, walk()

### Community 67 - "createServerSupabaseClient"
Cohesion: 0.24
Nodes (25): Escopo aplicado, Matriz de Mapeamento: Casos de Uso -> Componentes Técnicos, signInAction(), signOutAction(), createItemAction(), deleteItemAction(), GetItemResult, ItemActionResult (+17 more)

### Community 68 - "Preparação para o primeiro deploy"
Cohesion: 0.33
Nodes (5): Auditoria local concluída, Diferenças e pendências de ambiente, Preparação para o primeiro deploy, Sequência necessária antes do lançamento, Status

### Community 69 - "login/page.tsx"
Cohesion: 0.67
Nodes (3): LoginPage(), LoginPageProps, LoginForm()

### Community 70 - "Requisitos funcionais"
Cohesion: 0.40
Nodes (5): Busca e experiência, Importação, Itens, Requisitos funcionais, Tags e rollup

### Community 71 - "LibraryCardSkeletons.stories.tsx"
Cohesion: 0.36
Nodes (5): PrivateAppLoading(), LibraryCardSkeletons(), Default, meta, Story

### Community 72 - "env"
Cohesion: 0.50
Nodes (4): NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, env

### Community 73 - "on"
Cohesion: 0.50
Nodes (4): on, pull_request, push, branches

### Community 82 - "search/schemas.ts"
Cohesion: 0.13
Nodes (21): isValidTagId(), LibrarySearchParams, parseBool(), parseLibrarySearchParams(), RawSearchParams, readString(), KNOWN_PARAM_KEYS, MAX_SEARCH_QUERY_LENGTH (+13 more)

### Community 83 - "SearchCommand"
Cohesion: 0.24
Nodes (15): SearchCommand(), clearFilters(), emptyStateContent(), focusCard(), handleInputKeyDown(), handleListKeyDown(), loadPromptContent(), navigateTag() (+7 more)

### Community 84 - "auth/actions.ts"
Cohesion: 0.38
Nodes (4): zod@4.6.7, zod, SignInInput, signInSchema

### Community 85 - "actions.test.ts"
Cohesion: 0.36
Nodes (8): ItemRow, ItemTagRow, makeClient(), mocks, normalizeUrl(), ownedTags(), tagsFor(), uniqueTagIds()

### Community 87 - "skeleton.stories.tsx"
Cohesion: 0.33
Nodes (5): Skeleton(), SkeletonProps, CardLoading, meta, Story

## Knowledge Gaps
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@storybook/nextjs-vite` connect `foundations.stories.tsx` to `package.json`, `AppSidebarNav.tsx`, `ImportStepper.tsx`, `ImportPreviewTree.stories.tsx`, `SearchCommand.tsx`, `LibraryCard.stories.tsx`, `Button`, `react`, `cn`, `app/layout.tsx`, `dialog.tsx`, `ItemEditorDialog.stories.tsx`, `dropdown-menu.tsx`, `MobileMenu.tsx`, `ImportDuplicatesTable.stories.tsx`, `badge.stories.tsx`, `button.stories.tsx`, `ShellSearch.stories.tsx`, `ThemeToggle.stories.tsx`, `spinner.stories.tsx`, `LibraryCardSkeletons.stories.tsx`, `skeleton.stories.tsx`?**
  _High betweenness centrality (0.101) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07507507507507508 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `package.json`, `AppSidebarNav.tsx`, `next`, `ImportStepper.tsx`, `dependencies`, `SearchCommand.tsx`, `SearchCommand.tsx`, `AppShell.tsx`, `Button`, `TagGalleryHeader.tsx`, `cn`, `createServerSupabaseClient`, `dialog.tsx`, `ItemEditorDialog.stories.tsx`, `dropdown-menu.tsx`, `MobileMenu.tsx`, `badge.stories.tsx`, `ShellSearch.stories.tsx`, `skeleton.stories.tsx`?**
  _High betweenness centrality (0.082) - this node is a cross-community bridge._
- **Should `AppSidebarNav.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.09523809523809523 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `package.json`, `AppSidebarNav.tsx`, `SearchCommand.tsx`, `createServerSupabaseClient`, `login/page.tsx`, `AppShell.tsx`, `Button`, `TagGalleryHeader.tsx`, `app/layout.tsx`, `next`, `auth/actions.ts`, `dependencies`, `ShellSearch.stories.tsx`, `preview/route.ts`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Should `2. Casos de uso` be split into smaller, more focused modules?**
  _Cohesion score 0.05714285714285714 - nodes in this community are weakly interconnected._
- **Should `Parte 1 — Análise Crítica da Arquitetura e Documentação` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._