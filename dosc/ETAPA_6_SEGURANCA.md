# Etapa 6 — Revisão de segurança

Data: 2026-12-16
Escopo: revisão final OWASP Top 10, CSP/headers, Auth, RLS, dependências, logs e observabilidade sem vazamento.

## Resultado executivo

| Verificação | Resultado local | Evidência |
|---|---|---|
| `pnpm audit --prod` | Sem vulnerabilidades conhecidas | Executado em 2026-12-16 |
| Source maps públicos | Desabilitados | `next.config.ts` (`productionBrowserSourceMaps: false`) |
| CSP estrita | Sem `unsafe-inline`/`unsafe-eval`; nonce por request | `src/lib/security/headers.ts`, `src/proxy.ts`, `src/lib/security/headers.test.ts` |
| CSP em runtime no browser | 0 violações no build de produção | `tests/e2e/a11y.spec.ts` + `tests/e2e/helpers.ts` |
| Headers de segurança | HSTS, XCTO, XFO, Referrer-Policy, Permissions-Policy, COOP, CORP, DNS prefetch | `scripts/smoke-headers.mjs` |
| Segredos no código-fonte | Nenhum segredo literal encontrado | `pnpm check:secrets` |
| Segredos no bundle | Nenhum segredo em `.next/static` | `pnpm check:bundle-secrets` |
| RLS | `FORCE ROW LEVEL SECURITY` nas 5 tabelas privadas | `supabase/tests/database/rls_audit_test.sql` + auditoria local em PostgreSQL 15 |
| Policies | Somente `authenticated`, com `auth.uid()` em `USING`/`WITH CHECK` | `rls_audit_test.sql` |
| RPC de importação | `SECURITY INVOKER`, `search_path = public`, `EXECUTE` só para `authenticated` | `rls_audit_test.sql` |
| Logs | Allowlist de campos; sem URL, título, prompt, cookie ou token | `src/lib/observability/logger.test.ts` |
| Sentry | Desligado por padrão; hook `beforeSend` redigido e testado | `src/lib/observability/sentry.ts` + `.test.ts` |

## OWASP Top 10 (A01–A10)

| Controle | Implementação | Evidência |
|---|---|---|
| A01 — Broken Access Control | RLS forçada em `items`, `tags`, `item_tags`, `import_sessions` e `rate_limit_events`; toda página privada usa `requireUser()`; Route Handlers chamam `getUser()`; RPC valida `auth.uid()` e `owner_id`; sessão de importação isolada por owner e com expiração/TTL. | `0002_core_tables.sql`, `0006_import_sessions_and_rpc.sql`, `src/lib/security/auth-guard.ts`, `supabase/tests/database/*_test.sql` |
| A02 — Cryptographic Failures | TLS/HSTS em produção; cookies de sessão `HttpOnly`, `Secure` em produção e `SameSite=Lax`; criptografia gerenciada pelo Supabase, sem criptografia caseira. | `src/lib/security/headers.ts`, `src/lib/supabase/cookies.ts` |
| A03 — Injection | Zod estrito em todas as fronteiras; queries via client Supabase parametrizado; sem concatenação de SQL/colunas; HTML de importação tratado como dados, sem DOM; links externos com `rel="noopener noreferrer"`. | `src/features/import/*`, `src/features/search/*`, `src/features/auth/schemas.ts` |
| A04 — Insecure Design | Prévia antes de gravar; gravação transacional em lote; rate limit; limites de arquivo/nós/profundidade; confirmação explícita de duplicatas; acessibilidade e estados de erro previstos. | `src/features/import/*`, `0006_import_sessions_and_rpc.sql` |
| A05 — Security Misconfiguration | CSP por nonce, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`; headers de isolamento; source maps desligados; `poweredByHeader: false`; `.env.example` sem valores reais. | `next.config.ts`, `src/proxy.ts`, `src/lib/security/headers.ts`, `.env.example` |
| A06 — Vulnerable Components | Versões exatas, lockfile versionado, `pnpm audit --prod` limpo e CI bloqueante; atualização de Next.js 16.3.3 → 16.5.1 já registrada. | `package.json`, `pnpm-lock.yaml`, `.github/workflows/ci.yml`, `dosc/DECISOES_ETAPA_0.md` |
| A07 — Identification/Auth Failures | Magic link + PKCE via `@supabase/ssr`; callback valida `code` e `next` interno; `getUser()` no servidor; logout encerra sessão; rate limit em importação; sem enumeração de contas no login. | `src/features/auth/*`, `src/app/auth/callback/route.ts`, `tests/e2e/auth.spec.ts`, `src/lib/security/rate-limit.ts` |
| A08 — Software/Data Integrity | Dependências fixas e lockfile; migrations revisadas/idempotentes; CI roda lint, tipos, testes, build, headers, auditoria e scans de segredo. | `package.json`, `.github/workflows/ci.yml`, `supabase/migrations/*` |
| A09 — Logging/Monitoring Failures | Logger estruturado com allowlist (`requestId`, `action`, `userIdHash`, `outcome`, `errorCode`, `sessionId`, `counts`); conteúdo sensível descartado; logs de importação apenas agregados. | `src/lib/observability/logger.ts`, `logger.test.ts`, `src/app/api/import/*/route.ts` |
| A10 — SSRF | MVP não faz fetch de URLs do usuário, não baixa metadados e não renderiza HTML remoto; imagens remotas bloqueadas pela CSP (`img-src 'self' data:`). | `ARCHITECTURE.md`, `src/lib/security/headers.ts` |

## CSP e headers em runtime

O teste E2E executa `next build` + `next start` (produção) e coleta eventos `securitypolicyviolation` e erros de console CSP no Chromium. Resultado local: 0 violações em `/login`, rota privada redirecionada, 320 px, 768 px e desktop.

Observação: o servidor `next dev` pode emitir estilos/avaliação inline do HMR/React Refresh, bloqueados pela CSP estrita. Esses avisos são exclusivos de desenvolvimento e não existem no build de produção auditado. Não relaxar a CSP para development sem decisão explícita; a suíte E2E usa build de produção para validar runtime.

## Auth e URLs de redirecionamento

O código monta `emailRedirectTo` como:

```text
${NEXT_PUBLIC_SITE_URL}/auth/callback?next=<caminho-interno-sanitizado>
```

Configurar no Supabase Auth (Dashboard → Authentication → URL Configuration):

| Ambiente | Site URL | Redirect URL exata |
|---|---|---|
| Local | `http://localhost:3000` | `http://localhost:3000/auth/callback` |
| Preview | `https://preview.<dominio>` | `https://preview.<dominio>/auth/callback` |
| Produção | `https://app.<dominio>` | `https://app.<dominio>/auth/callback` |

Regras:
- `NEXT_PUBLIC_SITE_URL` deve ser a URL pública exata do ambiente, sem barra final.
- Não usar wildcard amplo de domínio em produção; se previews dinâmicos do Vercel forem necessários, usar alias estável de preview ou lista explícita de URLs.
- `next` é sempre sanitizado por `safeRedirect`; URLs externas caem para `/`.
- O callback exige `code`; ausência/erro volta para `/login` sem vazar detalhes.

## RLS e privilégios

Tabelas privadas: `items`, `tags`, `item_tags`, `import_sessions`, `rate_limit_events`.

- Todas com `ENABLE` + `FORCE ROW LEVEL SECURITY`.
- Nenhuma policy para `anon` ou `PUBLIC`.
- `items`, `tags`, `item_tags`: owner gerencia somente as próprias linhas; `item_tags` exige item e tag do mesmo owner.
- `import_sessions`: `SELECT`/`INSERT`/`UPDATE` do owner; sem `DELETE`; trigger impede alterar owner/payload/created_at e só permite `pending → consumed`.
- `rate_limit_events`: `SELECT`/`INSERT` do owner; sem `DELETE`; índice `(owner_id, action, created_at desc)`.
- RPC `public.import_bookmarks_batch(uuid, jsonb)`: `SECURITY INVOKER`, `search_path = public`, `EXECUTE` revogado de `PUBLIC`/`anon` e concedido a `authenticated`.

Auditoria automatizada: `supabase/tests/database/rls_audit_test.sql`.
Execução local equivalente: cluster PostgreSQL 15 temporário, migrations `0001`–`0006`, stub de `auth.users`/`auth.uid()`, grants de `authenticated`; todas as asserções de RLS/RPC passaram.

## Observabilidade e Sentry

- Logs de aplicação usam allowlist; nunca incluem URLs completas, títulos, prompts, cookies ou tokens.
- `SENTRY_DSN` continua opcional e desligado por padrão (decisão P-09).
- Se o SDK for habilitado, usar obrigatoriamente o hook testado:

```ts
import { sentryBeforeSend } from "@/lib/observability/sentry";

Sentry.init({
  dsn: process.env.SENTRY_DSN,
  beforeSend: (event) => sentryBeforeSend(event),
});
```

O hook remove `request.url`, query string, headers, cookies, corpo, dados de usuário (exceto `id`), mensagens/dados de breadcrumbs e chaves sensíveis (`url`, `prompt`, `content`, `token`, `cookie`, `secret`, `payload`, `body`), além de redigir URLs/tokens/cookies em texto livre.

## Riscos residuais e bloqueios externos

- Rate limit é DB-backed em janela deslizante de 60 s (5 eventos por ação/usuário), com leitura seguida de inserção; não há garantia atômica sob concorrência extrema. Mitigação atual: RLS, limite por usuário e `429` com `Retry-After`. Revisar para reserva atômica caso o produto exija limite rígido.
- Validação em Preview/Produção, URLs reais do Supabase Auth, backups/retenção e rollback de deploy dependem de credenciais e consoles externos; checklist em `dosc/ETAPA_6_RELEASE_CHECKLIST.md`.
- O checkout atual não contém UI/actions de CRUD de itens nem árvore de tags das Etapas 2/3. A suíte E2E cobre as jornadas implementadas (login, busca, importação, tema, responsividade, acessibilidade/CSP); as jornadas de CRUD/tag precisam ser implementadas e receber specs antes de um release que as exija.
