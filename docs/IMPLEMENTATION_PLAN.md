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
