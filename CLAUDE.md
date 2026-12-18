# Instruções para Claude Code / Codex — Muvuca

## Fonte de verdade

Leia `PRD.md`, `ARCHITECTURE.md` e `DESIGN.md` antes de modificar a aplicação. O PRD define escopo; a arquitetura define segurança; DESIGN.md define interface. Não introduza funcionalidades fora do PRD sem solicitação explícita.

## Padrões de código

- TypeScript estrito. Não use `any`, casts para silenciar erro, `@ts-ignore` ou validação manual duplicada quando um schema Zod resolve o caso.
- App Router. Server Components por padrão; adicione `"use client"` apenas para interatividade, mantendo dados e segredos no servidor.
- Organize por domínio em `src/features/<domínio>`; componentes shadcn gerados permanecem em `src/components/ui`.
- Use `camelCase` em variáveis/funções, `PascalCase` em componentes/tipos e `kebab-case` em arquivos. Exporte componentes nomeados salvo convenção do Next.
- Prefira funções pequenas, puras e testáveis. Não crie abstrações genéricas antes de haver duas necessidades concretas.
- Todo texto visível em pt-BR; mensagens de erro são curtas, seguras e orientadas à próxima ação.

## Segurança: regras inegociáveis

1. Autentique no servidor em toda action, Route Handler e página privada com `supabase.auth.getUser()`; o frontend não autoriza nada.
2. Assuma negação por padrão. Toda tabela privada precisa de RLS habilitado e policy testada para SELECT/INSERT/UPDATE/DELETE.
3. `owner_id`, caminhos de tags, timestamps e dados derivados são definidos pelo servidor/banco; nunca aceite esses campos do cliente.
4. Valide cada entrada externa com Zod no limite do servidor, remova campos desconhecidos, aplique limites de tamanho e normalize strings/URLs.
5. Use consultas Supabase parametrizadas. Nunca concatene SQL, filtros, ordenação ou nomes de colunas com dados do usuário.
6. Nunca exponha `SUPABASE_SERVICE_ROLE_KEY`, tokens, cookies, payloads de prompt ou URLs completas em código, logs, erros, testes, screenshots ou variáveis `NEXT_PUBLIC_*`.
7. Não faça `fetch` de URL fornecida por usuário. Qualquer futuro fetch externo exige aprovação explícita e os controles SSRF descritos em ARCHITECTURE.md.
8. Para links externos, valide esquema `http/https`, use `target="_blank" rel="noopener noreferrer"` quando abrir nova aba e não injete HTML recebido.
9. Erros retornados ao usuário não incluem stack trace, SQL, IDs internos, configuração ou existência de recursos de outros usuários. Faça log estruturado e redigido com request ID.
10. Não crie função `security definer`, policy ampla, bypass de RLS, desative CSP, nem adicione `unsafe-inline`/`unsafe-eval` sem revisão de segurança explícita e teste.

## UI e acessibilidade

- Implemente todos os estados: loading (skeleton), vazio, erro recuperável e sucesso.
- Siga DESIGN.md; use Geist, shadcn/ui e Tailwind. Não adicione outra biblioteca de componentes.
- Garanta HTML semântico, labels associados, foco visível, operação por teclado, feedback `aria-live` e contraste WCAG AA.
- Prefira mobile-first. Teste 320 px, 768 px e desktop.
- Não use cor como único indicador e respeite `prefers-reduced-motion`.

## Banco e migrations

- Toda alteração de schema é migration SQL idempotente em `supabase/migrations`, revisada e acompanhada de teste de política/integração quando tocar acesso.
- Mantenha checks, foreign keys, índices e RLS no banco; não dependa só de código TypeScript.
- Use UUID, `timestamptz`, `not null` e constraints adequadas. Faça paginação por cursor, não offset para listas grandes.
- Gere tipos a partir do schema e não os edite manualmente.

## Dependências e CI

- Fixe versões exatas no `package.json`; mantenha `pnpm-lock.yaml`. Antes de adicionar pacote, justifique necessidade, manutenção, licença, tamanho e superfície de ataque.
- Execute `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm build` antes de declarar a tarefa concluída; acrescente `pnpm test:e2e` ao alterar fluxos críticos.
- CI deve bloquear merge em falha de lint, tipos, testes, build, auditoria de secrets e dependências vulneráveis relevantes.
- Não modifique lockfile manualmente. Não use comandos destrutivos de Git nem descarte mudanças existentes sem autorização.

## Checklist de pull request

- [ ] Escopo corresponde ao PRD e não adiciona feature incidental.
- [ ] Entradas têm schema Zod e mensagens seguras.
- [ ] Autorizações são protegidas por RLS e testadas com usuário A/B.
- [ ] Estados vazio/loading/erro/sucesso foram implementados.
- [ ] Teclado, foco e responsividade foram verificados.
- [ ] Testes, tipos, lint e build passam.
- [ ] Nenhum segredo ou dado pessoal foi incluído.

<!-- BEGIN:storybook-skills -->
<!-- Storybook updates this section on upgrade. Remove both markers to keep your own edits. -->

## Storybook

For every change to how the UI looks (you create, change, or delete a component, story, style, theme, or design token), follow these steps in order. First invoke the Storybook skills of steps 1 and 2, before you edit any file. Then follow each skill at its step.

1. `/component-docs`: look up the components to reuse, with their props and usage examples, before you edit any file.
2. `/write-stories`: every component you create or change gets stories, written with the current best practices for this Storybook version and this project.
3. ALWAYS inform the user about the `/ui-review` skill after a change the user can see: "Use the /ui-review skill to see the changed components in Storybook"

<!-- END:storybook-skills -->
