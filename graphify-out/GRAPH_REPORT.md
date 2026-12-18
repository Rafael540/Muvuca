# Graph Report - Muvuca  (2026-12-18)

## Corpus Check
- 190 files · ~73,082 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 8 file(s) not represented in the graph (top: (none) 3, .example 1, .lock 1)

## Summary
- 1148 nodes · 2100 edges · 82 communities (69 shown, 13 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 58 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `57340179`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- DESIGN.md
- AppShell.tsx
- auth/actions.ts
- 2. Casos de uso
- steps
- Parte 1 — Análise Crítica da Arquitetura e Documentação
- compilerOptions
- ci.yml
- components.json
- PRD — Muvuca
- Arquitetura — Muvuca
- scripts
- Etapa 6 — Checklist de release e rollback
- ChatGPT project context
- DECISOES_ETAPA_0.md
- postcss.config.mjs
- server.ts
- FilterBarProps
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
- search/schemas.ts
- SearchCommand.tsx
- 01_ROTEIRO+PROMPTS.md
- react
- LibraryCard.stories.tsx
- app/layout.tsx
- Button
- AppSidebarNav.tsx
- @storybook/nextjs-vite
- storybook
- cn
- query.ts
- createServerSupabaseClient
- TagManagerDialog.tsx
- dialog.tsx
- items/actions.ts
- docs/IMPLEMENTATION_PLAN.md
- dropdown-menu.tsx
- items/schemas.ts
- alert.tsx
- ImportDuplicatesTable.stories.tsx
- badge.stories.tsx
- button.stories.tsx
- ImportResultSummary.stories.tsx
- Etapa 6 — Revisão de segurança
- smoke-headers.mjs
- MobileMenu.tsx
- logger.ts
- MobileMenu
- spinner.stories.tsx
- check-bundle-secrets.mjs
- check-source-secrets.mjs
- SearchCommand
- container.tsx
- skeleton.tsx
- Requisitos funcionais
- ThemeToggle.stories.tsx
- env
- on
- Props
- search.spec.ts

## God Nodes (most connected - your core abstractions)
1. `cn()` - 42 edges
2. `@storybook/nextjs-vite` - 36 edges
3. `react` - 34 edges
4. `createServerSupabaseClient()` - 33 edges
5. `next` - 27 edges
6. `SearchCommand()` - 26 edges
7. `logEvent()` - 25 edges
8. `vitest` - 21 edges
9. `Button` - 19 edges
10. `2. Casos de uso` - 19 edges

## Surprising Connections (you probably didn't know these)
- `Registro de decisão — Prompt 04 (Design System + Storybook)` --references--> `signOutAction()`  [INFERRED]
  dosc/IMPLEMENTATION_PLAN.md → src/features/auth/actions.ts
- `OWASP Top 10 (A01–A10)` --references--> `requireUser()`  [INFERRED]
  dosc/ETAPA_6_SEGURANCA.md → src/lib/security/auth-guard.ts
- `Etapa 1 — Autenticação, Sessão SSR e Proteção de Rotas` --references--> `requireUser()`  [INFERRED]
  dosc/IMPLEMENTATION_PLAN.md → src/lib/security/auth-guard.ts
- `Revisão de segurança (resumo)` --references--> `safeRedirect()`  [INFERRED]
  docs/IMPLEMENTATION_PLAN.md → src/lib/security/redirect.ts
- `Auth e URLs de redirecionamento` --references--> `safeRedirect()`  [INFERRED]
  dosc/ETAPA_6_SEGURANCA.md → src/lib/security/redirect.ts

## Import Cycles
- None detected.

## Communities (82 total, 13 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.08
Nodes (35): devDependencies, @axe-core/playwright@4.14.1, @playwright/test@1.66.0, prettier@3.10.3, prettier-plugin-tailwindcss@0.8.1, @storybook/addon-a11y@11.0.7, @storybook/addon-docs@11.0.7, @storybook/addon-mcp@11.0.7 (+27 more)

### Community 1 - "DESIGN.md"
Cohesion: 0.22
Nodes (8): Colors, Components, Do's and Don'ts, Elevation & Depth, Layout, Overview, Shapes, Typography

### Community 2 - "AppShell.tsx"
Cohesion: 0.21
Nodes (8): lucide-react, AppShell(), AppShellProps, PageTransition(), Theme, ThemeToggle(), UserMenu(), UserMenuProps

### Community 3 - "auth/actions.ts"
Cohesion: 0.21
Nodes (10): Escopo aplicado, LoginPage(), LoginPageProps, signInAction(), SignInState, signOutAction(), INITIAL_STATE, LoginForm() (+2 more)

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

### Community 13 - "Etapa 6 — Checklist de release e rollback"
Cohesion: 0.14
Nodes (16): 1. PrÃ©-requisitos de ambiente, 2. URLs exatas do Supabase Auth, 3. Gates locais/CI, 4. Smoke em Preview, 5. ProduÃ§Ã£o, 6. Plano de rollback, 7. CritÃ©rios de aceite da Fase 4, 8. PendÃªncias conhecidas deste checkout (+8 more)

### Community 14 - "ChatGPT project context"
Cohesion: 0.29
Nodes (6): ChatGPT project context, graphify, Next.js upgrade reminders, Project instructions, Storybook, This is NOT the Next.js you know

### Community 15 - "DECISOES_ETAPA_0.md"
Cohesion: 0.50
Nodes (3): Ambiente / bloqueios operacionais, Fechadas (usar como contrato na implementacao), Pendentes (confirmar antes da etapa indicada)

### Community 18 - "server.ts"
Cohesion: 0.17
Nodes (18): server-only, ArchivePage(), ArchivePageProps, dynamic, dynamic, FavoritesPage(), FavoritesPageProps, AppLayout() (+10 more)

### Community 20 - "ImportStepper.tsx"
Cohesion: 0.16
Nodes (15): ImportPage(), decisionFor(), DuplicateDecision, extractErrorMessage(), ImportStepper(), handleConfirm(), handleFileSelected(), readJsonSafely() (+7 more)

### Community 21 - "dependencies"
Cohesion: 0.15
Nodes (13): dependencies, clsx@2.1.1, lucide-react@1.91.0, next@16.5.1, react@19.2.8, react-dom@19.2.8, server-only@0.0.1, @supabase/ssr@0.12.7 (+5 more)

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
Cohesion: 0.08
Nodes (30): Capture, decodeHtmlEntities(), Frame, ImportParseErrorCode, NAMED_ENTITIES, appendCaptureText(), ParsedBookmarks, ParsedTag (+22 more)

### Community 27 - "parseBookmarksHtml"
Cohesion: 0.18
Nodes (14): cleanText(), ImportParseError, parseBookmarksHtml(), countNode(), currentFolder(), finalizeCapture(), openFolderList(), skipDeclaration() (+6 more)

### Community 28 - "preview/route.ts"
Cohesion: 0.05
Nodes (60): nextConfig, vitest@5.1.2, next, @supabase/ssr, vitest, dynamic, errorResponse(), POST() (+52 more)

### Community 29 - "ImportPreviewTree.stories.tsx"
Cohesion: 0.19
Nodes (12): ImportPreviewTree(), renderFolder(), renderLinks(), ImportPreviewTreeProps, Default, folders, links, meta (+4 more)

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
Cohesion: 0.21
Nodes (13): KNOWN_PARAM_KEYS, MAX_SEARCH_QUERY_LENGTH, ParamSource, parseOptionalBoolean(), parseOptionalInteger(), parseSearchFilters(), readParam(), readRawParams() (+5 more)

### Community 35 - "SearchCommand.tsx"
Cohesion: 0.09
Nodes (20): LibraryCardSkeletons(), Default, meta, Story, FilterBar(), ComTagSelecionada, Default, Desabilitado (+12 more)

### Community 37 - "01_ROTEIRO+PROMPTS.md"
Cohesion: 0.06
Nodes (33): 00 — Preparação, 01 — Fundação, 02 — Banco de dados, 03 — Autenticação e segurança, 04 — Fundação visual, 05 — Tags, 06 — Items, 07 — Galeria e navegação (+25 more)

### Community 38 - "react"
Cohesion: 0.10
Nodes (21): react, Field(), FieldProps, Label(), LabelProps, ComCampo, Default, meta (+13 more)

### Community 39 - "LibraryCard.stories.tsx"
Cohesion: 0.16
Nodes (11): fallbackLabel(), LibraryCard(), LibraryCardProps, baseItem, FavoritoArquivado, Link, meta, Prompt (+3 more)

### Community 40 - "app/layout.tsx"
Cohesion: 0.20
Nodes (6): geistMono, geistSans, metadata, geistMono, geistSans, preview

### Community 41 - "Button"
Cohesion: 0.13
Nodes (15): Button, ButtonProps, buttonVariants, Default, meta, SemAcao, Story, EmptyState() (+7 more)

### Community 42 - "AppSidebarNav.tsx"
Cohesion: 0.18
Nodes (10): AppSidebarNav(), AppSidebarNavProps, NAV_ITEMS, Default, meta, SemTags, Story, TagAtiva (+2 more)

### Community 43 - "@storybook/nextjs-vite"
Cohesion: 0.09
Nodes (22): @storybook/nextjs-vite, ComDica, ComErro, Default, meta, Story, colors, Foundations() (+14 more)

### Community 44 - "storybook"
Cohesion: 0.08
Nodes (20): storybook@11.0.7, storybook, ImportDropzone(), ImportDropzoneProps, Default, meta, Ocupado, Story (+12 more)

### Community 45 - "cn"
Cohesion: 0.19
Nodes (19): baseArgs, Dark, Default, Demo(), meta, SECTION_COPY, Story, tags (+11 more)

### Community 46 - "query.ts"
Cohesion: 0.14
Nodes (18): handleLoadMore(), SearchActionResult, searchLibraryAction(), buildSearchRpcArgs(), cursorBaseSchema, CursorPayload, cursorPayloadSchema, decodeCursor() (+10 more)

### Community 47 - "createServerSupabaseClient"
Cohesion: 0.21
Nodes (18): openEdit(), collectDescendantIds(), TagManagerDialog(), TagManagerDialogInner(), load(), remove(), reset(), submit() (+10 more)

### Community 48 - "TagManagerDialog.tsx"
Cohesion: 0.11
Nodes (17): COLOR_DOT, EMPTY_FORM, Props, sortTree(), walk(), TagRow, CreateTagInput, createTagSchema (+9 more)

### Community 49 - "dialog.tsx"
Cohesion: 0.18
Nodes (18): Dialog(), DialogClose(), DialogContent(), onKeyDown(), DialogContentProps, DialogContext, DialogContextValue, DialogDescription() (+10 more)

### Community 50 - "items/actions.ts"
Cohesion: 0.24
Nodes (17): Matriz de Mapeamento: Casos de Uso -> Componentes Técnicos, ItemEditorDialog(), ItemEditorDialogInner(), submit(), Kind, createItemAction(), deleteItemAction(), GetItemResult (+9 more)

### Community 51 - "docs/IMPLEMENTATION_PLAN.md"
Cohesion: 0.12
Nodes (15): Decisões técnicas registradas, Decisões técnicas registradas, Decisões técnicas registradas, Escopo aplicado, Escopo aplicado, Escopo aplicado, Etapa 1 — Fundação técnica, Etapa 2 — Modelo de dados (primeira versão) (+7 more)

### Community 52 - "dropdown-menu.tsx"
Cohesion: 0.22
Nodes (11): Ctx, DropdownMenu(), DropdownMenuContent(), DropdownMenuContextValue, DropdownMenuItem(), DropdownMenuTrigger(), Default, MenuDemo() (+3 more)

### Community 53 - "items/schemas.ts"
Cohesion: 0.15
Nodes (11): CreateItemInput, createItemSchema, createLinkSchema, createPromptSchema, itemIdSchema, ItemKind, itemKindSchema, UpdateItemInput (+3 more)

### Community 54 - "alert.tsx"
Cohesion: 0.20
Nodes (10): class-variance-authority@0.7.1, class-variance-authority, Alert(), AlertProps, alertVariants, Default, Error, meta (+2 more)

### Community 55 - "ImportDuplicatesTable.stories.tsx"
Cohesion: 0.20
Nodes (9): DuplicateDecision, ImportDuplicatesTable(), ImportDuplicatesTableProps, Default, duplicates, meta, SemDuplicatas, Story (+1 more)

### Community 56 - "badge.stories.tsx"
Cohesion: 0.20
Nodes (10): Badge(), BadgeProps, badgeVariants, Accent, Danger, Default, Lista, meta (+2 more)

### Community 57 - "button.stories.tsx"
Cohesion: 0.18
Nodes (10): ComIcone, Destructive, Disabled, Ghost, meta, Outline, Primary, Secondary (+2 more)

### Community 58 - "ImportResultSummary.stories.tsx"
Cohesion: 0.24
Nodes (8): ImportResultSummary(), ImportResultSummaryProps, Default, meta, result, Story, Vazio, ImportResult

### Community 59 - "Etapa 6 — Revisão de segurança"
Cohesion: 0.22
Nodes (8): Auth e URLs de redirecionamento, CSP e headers em runtime, Etapa 6 — Revisão de segurança, Observabilidade e Sentry, OWASP Top 10 (A01–A10), Resultado executivo, Riscos residuais e bloqueios externos, RLS e privilégios

### Community 60 - "smoke-headers.mjs"
Cohesion: 0.36
Nodes (7): assertHeader(), findStaticAsset(), main(), nonceFrom(), PORT, sleep(), waitForServer()

### Community 61 - "MobileMenu.tsx"
Cohesion: 0.28
Nodes (6): ShellSearch(), ShellSearchProps, Default, meta, Story, Vazio

### Community 62 - "logger.ts"
Cohesion: 0.31
Nodes (7): ALLOWED_FIELDS, AllowedField, isSensitiveKey(), LogPayload, redactLogPayload(), sanitizeValue(), SENSITIVE_FIELD_NAMES

### Community 63 - "MobileMenu"
Cohesion: 0.25
Nodes (5): MobileMenu(), Default, meta, Story, tags

### Community 64 - "spinner.stories.tsx"
Cohesion: 0.29
Nodes (6): Spinner(), SpinnerProps, Default, meta, Small, Story

### Community 65 - "check-bundle-secrets.mjs"
Cohesion: 0.29
Nodes (5): forbiddenNames, offenders, root, secretValues, walk()

### Community 66 - "check-source-secrets.mjs"
Cohesion: 0.29
Nodes (6): ignoredDirectories, nonEmptySecretAssignments, offenders, root, textExtensions, walk()

### Community 67 - "SearchCommand"
Cohesion: 0.38
Nodes (6): buildStatusMessage(), SearchCommand(), handleInputKeyDown(), refresh(), runItemAction(), selectItem()

### Community 68 - "container.tsx"
Cohesion: 0.33
Nodes (5): Container(), ContainerProps, Default, meta, Story

### Community 69 - "skeleton.tsx"
Cohesion: 0.33
Nodes (5): Skeleton(), SkeletonProps, CardLoading, meta, Story

### Community 70 - "Requisitos funcionais"
Cohesion: 0.40
Nodes (5): Busca e experiência, Importação, Itens, Requisitos funcionais, Tags e rollup

### Community 71 - "ThemeToggle.stories.tsx"
Cohesion: 0.40
Nodes (4): Dark, Light, meta, Story

### Community 72 - "env"
Cohesion: 0.50
Nodes (4): NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, NEXT_PUBLIC_SUPABASE_URL, env

### Community 73 - "on"
Cohesion: 0.50
Nodes (4): on, pull_request, push, branches

## Knowledge Gaps
- **13 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@storybook/nextjs-vite` connect `@storybook/nextjs-vite` to `package.json`, `ImportStepper.tsx`, `ImportPreviewTree.stories.tsx`, `SearchCommand.tsx`, `react`, `LibraryCard.stories.tsx`, `app/layout.tsx`, `Button`, `AppSidebarNav.tsx`, `storybook`, `cn`, `dialog.tsx`, `dropdown-menu.tsx`, `alert.tsx`, `ImportDuplicatesTable.stories.tsx`, `badge.stories.tsx`, `button.stories.tsx`, `ImportResultSummary.stories.tsx`, `MobileMenu.tsx`, `MobileMenu`, `spinner.stories.tsx`, `container.tsx`, `skeleton.tsx`, `ThemeToggle.stories.tsx`?**
  _High betweenness centrality (0.163) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07777777777777778 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `package.json`, `AppShell.tsx`, `auth/actions.ts`, `ImportStepper.tsx`, `dependencies`, `SearchCommand.tsx`, `Button`, `AppSidebarNav.tsx`, `@storybook/nextjs-vite`, `storybook`, `cn`, `TagManagerDialog.tsx`, `dialog.tsx`, `items/actions.ts`, `dropdown-menu.tsx`, `alert.tsx`, `badge.stories.tsx`, `MobileMenu.tsx`, `MobileMenu`, `container.tsx`, `skeleton.tsx`?**
  _High betweenness centrality (0.110) - this node is a cross-community bridge._
- **Should `2. Casos de uso` be split into smaller, more focused modules?**
  _Cohesion score 0.05714285714285714 - nodes in this community are weakly interconnected._
- **Why does `next` connect `preview/route.ts` to `package.json`, `AppShell.tsx`, `auth/actions.ts`, `app/layout.tsx`, `AppSidebarNav.tsx`, `createServerSupabaseClient`, `server.ts`, `items/actions.ts`, `dependencies`, `MobileMenu.tsx`?**
  _High betweenness centrality (0.083) - this node is a cross-community bridge._
- **Should `Parte 1 — Análise Crítica da Arquitetura e Documentação` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.07692307692307693 - nodes in this community are weakly interconnected._