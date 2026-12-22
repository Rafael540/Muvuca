# Graph Report - Muvuca  (2026-12-22)

## Corpus Check
- 217 files · ~83,965 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 9 file(s) not represented in the graph (top: (none) 4, .example 1, .lock 1)

## Summary
- 1293 nodes · 2518 edges · 96 communities (79 shown, 17 thin omitted)
- Extraction: 97% EXTRACTED · 3% INFERRED · 0% AMBIGUOUS · INFERRED: 65 edges (avg confidence: 0.88)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `4622a1f2`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- package.json
- DESIGN.md
- AppSidebarNav.stories.tsx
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
- SearchCommand.tsx
- ImportPreviewTree.stories.tsx
- preview-service.ts
- Muvuca
- Roadmap — Muvuca
- Instruções para Claude Code / Codex — Muvuca
- logger.ts
- SearchCommand.tsx
- 01_ROTEIRO+PROMPTS.md
- react
- LibraryCard.stories.tsx
- SearchCommand.tsx
- ImportDropzone.stories.tsx
- Button
- react
- TagGalleryHeader.tsx
- AppShell.tsx
- query.ts
- createServerSupabaseClient
- app/layout.tsx
- dialog.tsx
- ItemEditorDialog.stories.tsx
- docs/IMPLEMENTATION_PLAN.md
- dropdown-menu.tsx
- items/actions.ts
- ImportResultSummary.stories.tsx
- page-params.ts
- badge.stories.tsx
- button.stories.tsx
- empty-state.stories.tsx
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
- env.test.ts
- Requisitos funcionais
- LibraryCardSkeletons.stories.tsx
- env
- on
- tooltip.stories.tsx
- search.spec.ts
- search/schemas.ts
- SearchCommand
- next
- actions.test.ts
- @storybook/nextjs-vite
- PromptContentPanel.stories.tsx
- FilterBar.stories.tsx
- input.stories.tsx
- alert.stories.tsx
- .from
- label.stories.tsx
- Props
- @axe-core/playwright

## God Nodes (most connected - your core abstractions)
1. `SearchCommand()` - 43 edges
2. `cn()` - 42 edges
3. `@storybook/nextjs-vite` - 38 edges
4. `react` - 38 edges
5. `next` - 34 edges
6. `createServerSupabaseClient()` - 31 edges
7. `logEvent()` - 27 edges
8. `vitest` - 27 edges
9. `Button` - 27 edges
10. `getUserOrNull()` - 22 edges

## Surprising Connections (you probably didn't know these)
- `Registro de decisão — Prompt 04 (Design System + Storybook)` --references--> `signOutAction()`  [INFERRED]
  dosc/IMPLEMENTATION_PLAN.md → src/features/auth/actions.ts
- `OWASP Top 10 (A01–A10)` --references--> `requireUser()`  [INFERRED]
  dosc/ETAPA_6_SEGURANCA.md → src/lib/security/auth-guard.ts
- `Etapa 1 — Autenticação, Sessão SSR e Proteção de Rotas` --references--> `requireUser()`  [INFERRED]
  dosc/IMPLEMENTATION_PLAN.md → src/lib/security/auth-guard.ts
- `Revisão de segurança (resumo)` --references--> `safeRedirect()`  [INFERRED]
  docs/IMPLEMENTATION_PLAN.md → src/lib/security/redirect.ts
- `Escopo aplicado` --references--> `fetchTagOptions()`  [INFERRED]
  docs/IMPLEMENTATION_PLAN.md → src/features/search/query.ts

## Import Cycles
- None detected.

## Communities (96 total, 17 thin omitted)

### Community 0 - "package.json"
Cohesion: 0.08
Nodes (36): devDependencies, @playwright/test@1.66.0, prettier@3.10.3, prettier-plugin-tailwindcss@0.8.1, storybook@11.0.7, @storybook/addon-a11y@11.0.7, @storybook/addon-docs@11.0.7, @storybook/addon-mcp@11.0.7 (+28 more)

### Community 1 - "DESIGN.md"
Cohesion: 0.22
Nodes (8): Colors, Components, Do's and Don'ts, Elevation & Depth, Layout, Overview, Shapes, Typography

### Community 2 - "AppSidebarNav.stories.tsx"
Cohesion: 0.25
Nodes (7): ComErro, Default, meta, SemTags, Story, TagAtiva, tags

### Community 3 - "tags/schemas.ts"
Cohesion: 0.12
Nodes (17): colors, meta, spacing, Story, tagPalette, VisaoGeral, CreateTagInput, createTagSchema (+9 more)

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
Cohesion: 0.16
Nodes (17): @supabase/supabase-js, ArchivePage(), ArchivePageProps, dynamic, dynamic, FavoritesPage(), FavoritesPageProps, dynamic (+9 more)

### Community 19 - "next"
Cohesion: 0.06
Nodes (54): Auth e URLs de redirecionamento, CSP e headers em runtime, Etapa 6 — Revisão de segurança, Observabilidade e Sentry, OWASP Top 10 (A01–A10), Resultado executivo, Riscos residuais e bloqueios externos, RLS e privilégios (+46 more)

### Community 20 - "ImportStepper.tsx"
Cohesion: 0.10
Nodes (23): ImportPage(), DuplicateDecision, ImportDuplicatesTable(), ImportDuplicatesTableProps, Default, duplicates, meta, SemDuplicatas (+15 more)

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
Cohesion: 0.09
Nodes (26): Capture, Frame, ImportParseErrorCode, NAMED_ENTITIES, ParsedBookmarks, ParsedTag, STRUCTURAL_TAGS, ConfirmImportPayload (+18 more)

### Community 27 - "parseBookmarksHtml"
Cohesion: 0.14
Nodes (18): cleanText(), decodeHtmlEntities(), ImportParseError, parseBookmarksHtml(), appendCaptureText(), countNode(), currentFolder(), finalizeCapture() (+10 more)

### Community 28 - "SearchCommand.tsx"
Cohesion: 0.29
Nodes (9): FilterBar(), buildStatusMessage(), SearchCommandProps, SearchStatus, SearchKind, buildTagTree(), createsCycle(), flattenTagTree() (+1 more)

### Community 29 - "ImportPreviewTree.stories.tsx"
Cohesion: 0.19
Nodes (12): ImportPreviewTree(), renderFolder(), renderLinks(), ImportPreviewTreeProps, Default, folders, links, meta (+4 more)

### Community 30 - "preview-service.ts"
Cohesion: 0.13
Nodes (19): confirmImportBatch(), mapRpcError(), rpcErrorCodeSchema, buildDuplicateEntries(), chunkUrlsForQuery(), createImportPreview(), existingItemSchema, findExistingItems() (+11 more)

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
Cohesion: 0.31
Nodes (7): ALLOWED_FIELDS, AllowedField, isSensitiveKey(), LogPayload, redactLogPayload(), sanitizeValue(), SENSITIVE_FIELD_NAMES

### Community 35 - "SearchCommand.tsx"
Cohesion: 0.18
Nodes (9): SORT_OPTIONS, SortSelect(), SortSelectProps, Atualizados, Default, Desabilitado, meta, Story (+1 more)

### Community 37 - "01_ROTEIRO+PROMPTS.md"
Cohesion: 0.06
Nodes (33): 00 — Preparação, 01 — Fundação, 02 — Banco de dados, 03 — Autenticação e segurança, 04 — Fundação visual, 05 — Tags, 06 — Items, 07 — Galeria e navegação (+25 more)

### Community 38 - "react"
Cohesion: 0.11
Nodes (17): react, FieldErrors, ItemEditorDialog(), Props, ComDica, ComErro, Default, meta (+9 more)

### Community 39 - "LibraryCard.stories.tsx"
Cohesion: 0.16
Nodes (11): fallbackLabel(), LibraryCard(), LibraryCardProps, baseItem, FavoritoArquivado, Link, meta, Prompt (+3 more)

### Community 40 - "SearchCommand.tsx"
Cohesion: 0.20
Nodes (13): AppSidebarNavProps, NAV_ITEMS, SearchTag, compareNames(), countTagDescendants(), getTagChildren(), LibraryParamUpdate, mergeLibraryParams() (+5 more)

### Community 41 - "ImportDropzone.stories.tsx"
Cohesion: 0.22
Nodes (6): ImportDropzone(), ImportDropzoneProps, Default, meta, Ocupado, Story

### Community 42 - "Button"
Cohesion: 0.15
Nodes (14): class-variance-authority, PrivateAppError(), AppError(), PromptContentPanel(), PromptContentPanelProps, Alert(), AlertProps, alertVariants (+6 more)

### Community 43 - "react"
Cohesion: 0.14
Nodes (18): Badge(), BadgeProps, badgeVariants, Container(), ContainerProps, Field(), FieldProps, Label() (+10 more)

### Community 44 - "TagGalleryHeader.tsx"
Cohesion: 0.21
Nodes (18): lucide-react, BASE_LABELS, TagBreadcrumbs(), TagBreadcrumbsProps, SECTION_COPY, TagGalleryHeader(), TagGalleryHeaderProps, TagTreeNav() (+10 more)

### Community 45 - "AppShell.tsx"
Cohesion: 0.06
Nodes (44): AppShell(), AppShellProps, baseArgs, Dark, Default, Demo(), meta, SECTION_COPY (+36 more)

### Community 46 - "query.ts"
Cohesion: 0.17
Nodes (13): buildSearchRpcArgs(), cursorBaseSchema, CursorPayload, cursorPayloadSchema, encodeCursor(), RpcRow, rpcRowSchema, runSearchQuery() (+5 more)

### Community 47 - "createServerSupabaseClient"
Cohesion: 0.24
Nodes (9): collectDescendantIds(), sortTree(), walk(), TagManagerDialog(), TagManagerDialogInner(), load(), remove(), reset() (+1 more)

### Community 48 - "app/layout.tsx"
Cohesion: 0.20
Nodes (6): geistMono, geistSans, metadata, geistMono, geistSans, preview

### Community 49 - "dialog.tsx"
Cohesion: 0.14
Nodes (25): ItemEditorDialogInner(), handleResult(), submit(), readFieldErrors(), COLOR_DOT, EMPTY_FORM, Dialog(), DialogClose() (+17 more)

### Community 50 - "ItemEditorDialog.stories.tsx"
Cohesion: 0.14
Nodes (13): AssociarTags, CriarLink, CriarPrompt, CriarPromptLongo, EditarLink, EditarPrompt, ErroValidacao, Fechado (+5 more)

### Community 51 - "docs/IMPLEMENTATION_PLAN.md"
Cohesion: 0.08
Nodes (23): Decisões técnicas registradas, Decisões técnicas registradas, Decisões técnicas registradas, Decisões técnicas registradas, Decisões técnicas registradas, Escopo aplicado, Escopo aplicado, Escopo aplicado (+15 more)

### Community 52 - "dropdown-menu.tsx"
Cohesion: 0.20
Nodes (12): react-dom, Ctx, DropdownMenu(), DropdownMenuContent(), DropdownMenuContextValue, DropdownMenuItem(), DropdownMenuTrigger(), Default (+4 more)

### Community 53 - "items/actions.ts"
Cohesion: 0.15
Nodes (15): zod, GetItemResult, ItemActionResult, CreateItemInput, createItemSchema, createLinkSchema, createPromptSchema, itemIdSchema (+7 more)

### Community 54 - "ImportResultSummary.stories.tsx"
Cohesion: 0.24
Nodes (8): ImportResultSummary(), ImportResultSummaryProps, Default, meta, result, Story, Vazio, ImportResult

### Community 55 - "page-params.ts"
Cohesion: 0.31
Nodes (8): isValidTagId(), LibrarySearchParams, parseBool(), parseLibrarySearchParams(), RawSearchParams, readString(), sanitizeSearchTerm(), searchSortSchema

### Community 56 - "badge.stories.tsx"
Cohesion: 0.25
Nodes (7): Accent, Danger, Default, Lista, meta, Outline, Story

### Community 57 - "button.stories.tsx"
Cohesion: 0.18
Nodes (10): ComIcone, Destructive, Disabled, Ghost, meta, Outline, Primary, Secondary (+2 more)

### Community 58 - "empty-state.stories.tsx"
Cohesion: 0.25
Nodes (6): Default, meta, SemAcao, Story, EmptyState(), EmptyStateProps

### Community 60 - "smoke-headers.mjs"
Cohesion: 0.36
Nodes (7): assertHeader(), findStaticAsset(), main(), nonceFrom(), PORT, sleep(), waitForServer()

### Community 61 - "preferences/actions.ts"
Cohesion: 0.23
Nodes (10): server-only, AppLayout(), SetThemeResult, mocks, getThemePreference(), ResolvedTheme, resolvedThemeSchema, resolveThemePreference() (+2 more)

### Community 62 - "ThemeToggle.stories.tsx"
Cohesion: 0.25
Nodes (9): Dark, FalhaAoSalvar, Light, meta, Story, Theme, ThemeToggle(), toggleTheme() (+1 more)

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
Cohesion: 0.21
Nodes (25): Escopo aplicado, Matriz de Mapeamento: Casos de Uso -> Componentes Técnicos, signInAction(), signOutAction(), mocks, createItemAction(), deleteItemAction(), mapWriteError() (+17 more)

### Community 68 - "Preparação para o primeiro deploy"
Cohesion: 0.33
Nodes (5): Auditoria local concluída, Diferenças e pendências de ambiente, Preparação para o primeiro deploy, Sequência necessária antes do lançamento, Status

### Community 69 - "env.test.ts"
Cohesion: 0.25
Nodes (6): getServerEnv(), ServerEnv, serverSchema, originalEnv, PUBLIC_KEYS, SERVER_KEYS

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

### Community 74 - "tooltip.stories.tsx"
Cohesion: 0.32
Nodes (6): Default, meta, Story, TooltipDemo(), Tooltip(), TooltipProps

### Community 82 - "search/schemas.ts"
Cohesion: 0.18
Nodes (14): KNOWN_PARAM_KEYS, MAX_SEARCH_QUERY_LENGTH, ParamSource, parseOptionalBoolean(), parseOptionalInteger(), parseSearchFilters(), readParam(), readRawParams() (+6 more)

### Community 83 - "SearchCommand"
Cohesion: 0.22
Nodes (16): SearchCommand(), clearFilters(), emptyStateContent(), focusCard(), handleInputKeyDown(), handleListKeyDown(), handleLoadMore(), loadPromptContent() (+8 more)

### Community 84 - "next"
Cohesion: 0.17
Nodes (13): nextConfig, next, @supabase/ssr, SignInInput, signInSchema, getPublicEnv(), PublicEnv, publicSchema (+5 more)

### Community 85 - "actions.test.ts"
Cohesion: 0.36
Nodes (8): ItemRow, ItemTagRow, makeClient(), mocks, normalizeUrl(), ownedTags(), tagsFor(), uniqueTagIds()

### Community 87 - "@storybook/nextjs-vite"
Cohesion: 0.18
Nodes (8): @storybook/nextjs-vite, Default, meta, Story, CardLoading, meta, Story, config

### Community 88 - "PromptContentPanel.stories.tsx"
Cohesion: 0.29
Nodes (6): Carregando, Completo, FalhaAoCarregar, meta, PromptLongo, Story

### Community 89 - "FilterBar.stories.tsx"
Cohesion: 0.29
Nodes (6): ComTagSelecionada, Default, Desabilitado, meta, Story, tags

### Community 90 - "input.stories.tsx"
Cohesion: 0.29
Nodes (6): ComErro, ComLabelEDica, Default, Disabled, meta, Story

### Community 91 - "alert.stories.tsx"
Cohesion: 0.33
Nodes (5): Default, Error, meta, Story, Success

### Community 93 - "label.stories.tsx"
Cohesion: 0.40
Nodes (4): ComCampo, Default, meta, Story

## Knowledge Gaps
- **17 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `@storybook/nextjs-vite` connect `@storybook/nextjs-vite` to `package.json`, `AppSidebarNav.stories.tsx`, `tags/schemas.ts`, `ImportStepper.tsx`, `ImportPreviewTree.stories.tsx`, `SearchCommand.tsx`, `react`, `LibraryCard.stories.tsx`, `ImportDropzone.stories.tsx`, `react`, `AppShell.tsx`, `app/layout.tsx`, `dialog.tsx`, `ItemEditorDialog.stories.tsx`, `dropdown-menu.tsx`, `ImportResultSummary.stories.tsx`, `badge.stories.tsx`, `button.stories.tsx`, `empty-state.stories.tsx`, `ThemeToggle.stories.tsx`, `spinner.stories.tsx`, `LibraryCardSkeletons.stories.tsx`, `tooltip.stories.tsx`, `PromptContentPanel.stories.tsx`, `FilterBar.stories.tsx`, `input.stories.tsx`, `alert.stories.tsx`, `label.stories.tsx`?**
  _High betweenness centrality (0.121) - this node is a cross-community bridge._
- **Should `package.json` be split into smaller, more focused modules?**
  _Cohesion score 0.07507507507507508 - nodes in this community are weakly interconnected._
- **Why does `react` connect `react` to `package.json`, `AppSidebarNav.stories.tsx`, `SearchCommand.tsx`, `SearchCommand.tsx`, `ImportDropzone.stories.tsx`, `Button`, `react`, `TagGalleryHeader.tsx`, `AppShell.tsx`, `tooltip.stories.tsx`, `dialog.tsx`, `next`, `ImportStepper.tsx`, `dependencies`, `dropdown-menu.tsx`, `SearchCommand.tsx`, `ThemeToggle.stories.tsx`?**
  _High betweenness centrality (0.092) - this node is a cross-community bridge._
- **Should `tags/schemas.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.12105263157894737 - nodes in this community are weakly interconnected._
- **Why does `vitest` connect `next` to `package.json`, `logger.ts`, `createServerSupabaseClient`, `tags/schemas.ts`, `env.test.ts`, `SearchCommand.tsx`, `ETAPA_6_RELEASE_CHECKLIST.md`, `query.ts`, `search/schemas.ts`, `next`, `next`, `actions.test.ts`, `items/actions.ts`, `page-params.ts`, `import/schemas.ts`, `parseBookmarksHtml`, `preferences/actions.ts`, `preview-service.ts`?**
  _High betweenness centrality (0.071) - this node is a cross-community bridge._
- **Should `2. Casos de uso` be split into smaller, more focused modules?**
  _Cohesion score 0.05714285714285714 - nodes in this community are weakly interconnected._
- **Should `Parte 1 — Análise Crítica da Arquitetura e Documentação` be split into smaller, more focused modules?**
  _Cohesion score 0.08333333333333333 - nodes in this community are weakly interconnected._