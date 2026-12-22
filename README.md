# Muvuca

Muvuca é uma biblioteca pessoal, visual e privada para links, páginas favoritas e prompts. Ela preserva a simplicidade dos favoritos do navegador, acrescentando hierarquia de tags, busca imediata e uma galeria bonita — sem tentar ser um workspace genérico como Notion ou Obsidian.

## Stack decidida

- **Aplicação:** Next.js 16.5.1 (App Router) + React 19 + TypeScript em modo estrito.
- **UI:** Tailwind CSS 4.x, shadcn/ui, Lucide e Geist Sans / Geist Mono / Geist Pixel.
- **Dados e autenticação:** Supabase (Postgres, Auth e Row Level Security).
- **Validação:** Zod em todas as fronteiras de entrada.
- **Qualidade:** ESLint, Prettier, Vitest, Playwright e GitHub Actions.
- **Deploy:** Vercel como padrão recomendado; Netlify é alternativa compatível. Ambos recebem apenas variáveis públicas necessárias no build.
- **Gerenciador de pacotes:** pnpm com `packageManager` fixado e lockfile versionado.

As versões exatas devem ser instaladas sem `^` ou `~`, em conjunto com um lockfile. Antes de cada atualização, rode testes, auditoria de dependências e revisão de changelog. Next.js 16.5.1 é a versão corrigida adotada na Etapa 0 (advisories em 16.3.3 forçaram o upgrade); Tailwind CSS 4 é a linha atual. Consulte sempre os advisories antes de criar uma release.

## Pré-requisitos

- Node.js 22 LTS ou superior (não use versões em fim de vida).
- pnpm ativado via Corepack.
- Projeto Supabase criado.
- Git e uma conta GitHub.

## Como iniciar

```bash
corepack enable
pnpm create next-app@16.5.1 muvuca --ts --tailwind --eslint --app --src-dir --import-alias "@/*"
cd muvuca
pnpm dlx shadcn@latest init
pnpm add @supabase/ssr @supabase/supabase-js zod lucide-react
pnpm add -D @types/node vitest @vitest/coverage-v8 playwright prettier prettier-plugin-tailwindcss
cp .env.example .env.local
pnpm dev
```

Preencha `.env.local` com valores do painel do Supabase. Nunca use a chave `service_role` no navegador, em variáveis `NEXT_PUBLIC_*` ou no repositório.

## Comandos esperados

```bash
pnpm dev          # desenvolvimento local
pnpm lint         # lint e checagem estática
pnpm typecheck    # TypeScript estrito
pnpm test         # testes unitários/integrados
pnpm test:e2e     # Playwright
pnpm build        # build de produção
pnpm audit --prod # triagem de dependências de produção
```

## Estrutura-alvo

```text
src/
  app/             # rotas App Router, layouts e Route Handlers
  components/      # UI por domínio e componentes shadcn/ui
  features/        # regras por domínio: links, tags, importação, busca
  lib/             # clientes Supabase, validações, segurança e utilitários
  types/           # tipos gerados do banco e contratos da aplicação
supabase/
  migrations/      # schema, RLS, funções e seeds idempotentes
  tests/           # testes de políticas/RLS quando aplicável
```

## Segurança e operação

O app adota deny-by-default, menor privilégio e RLS em todas as tabelas privadas. Tokens de sessão ficam em cookies `HttpOnly`, `Secure` e `SameSite=Lax`; o middleware atualiza a sessão. Todas as escritas passam por schemas Zod e pelo cliente autenticado do servidor. Consulte [ARCHITECTURE.md](ARCHITECTURE.md) e [CLAUDE.md](CLAUDE.md) antes de implementar.

## Documentos do projeto

- [PRD.md](PRD.md) — produto, escopo e critérios de sucesso.
- [ARCHITECTURE.md](ARCHITECTURE.md) — decisões técnicas, banco, fluxos e segurança.
- [DESIGN.md](DESIGN.md) — tokens e regras de interface no formato design.md.
- [ROADMAP.md](ROADMAP.md) — sequência de entrega.
- [CLAUDE.md](CLAUDE.md) — convenções operacionais para agentes de código.
- [docs/PRODUCTION_READINESS.md](docs/PRODUCTION_READINESS.md) — auditoria e pendências para o primeiro deploy.

## Trade-offs principais

- **Supabase + RLS** reduz código de autorização e dá isolamento forte no banco, mas exige testes de política e disciplina para não criar views/funções que o contornem.
- **Vercel** encaixa naturalmente no Next.js e tem melhor DX; **Netlify** continua opção válida. A decisão pode depender de limites gratuitos e região, que mudam com o tempo.
- **Sem extração remota de metadados no MVP** reduz custo, latência e risco de SSRF. A pessoa informa título e descrição; prévias serão um incremento futuro com proxy seguro.
