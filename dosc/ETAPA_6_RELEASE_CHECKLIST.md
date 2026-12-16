# Etapa 6 â€” Checklist de release e rollback

Data: 2026-12-16
Objetivo: validar Preview e ProduÃ§Ã£o com seguranÃ§a, acessibilidade, observabilidade e plano de rollback.

## 1. PrÃ©-requisitos de ambiente

- [ ] Projeto Supabase de Preview e de ProduÃ§Ã£o (ou, no mÃ­nimo, credenciais/URLs separadas).
- [ ] `NEXT_PUBLIC_SITE_URL` exato por ambiente, sem barra final.
- [ ] `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` pÃºblicos do ambiente.
- [ ] `SUPABASE_SERVICE_ROLE_KEY` somente se alguma operaÃ§Ã£o administrativa real exigir; nunca no browser, nunca em `NEXT_PUBLIC_*`.
- [ ] `SENTRY_DSN` opcional, server-only; se habilitado, aplicar `sentryBeforeSend`.
- [ ] `E2E_MAGIC_LINK_URL_A/B` somente em CI/local seguro; nunca versionar.

## 2. URLs exatas do Supabase Auth

Configurar em Authentication â†’ URL Configuration:

| Ambiente | Site URL | Redirect URL |
|---|---|---|
| Local | `http://localhost:3000` | `http://localhost:3000/auth/callback` |
| Preview | `https://preview.<dominio>` | `https://preview.<dominio>/auth/callback` |
| ProduÃ§Ã£o | `https://app.<dominio>` | `https://app.<dominio>/auth/callback` |

- [ ] Conferir que o callback gerado (`${NEXT_PUBLIC_SITE_URL}/auth/callback?next=...`) estÃ¡ coberto pela allowlist.
- [ ] Testar magic link real em Preview e ProduÃ§Ã£o (PKCE) e confirmar que `next` interno Ã© respeitado.
- [ ] Confirmar que `next` externo (`https://evil.com`, `//evil.com`) cai para `/`.

## 3. Gates locais/CI

Executar na raiz:

```bash
pnpm check:versions
pnpm check:secrets
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e
pnpm build
pnpm smoke:headers
pnpm check:bundle-secrets
pnpm audit --prod
```

Resultado local em 2026-12-16:

| Gate | Resultado |
|---|---|
| `check:versions` | VersÃµes exatas OK |
| `check:secrets` | Nenhum segredo literal |
| `lint` / `typecheck` | Verdes |
| `test` | 16 arquivos, 84 testes verdes |
| `test:e2e` | 4 testes pÃºblicos verdes; jornadas autenticadas com skip sem magic links |
| `build` | Next.js 16.5.1 produÃ§Ã£o OK |
| `smoke:headers` | Auth redirect, nonce por request, CSP rÃ­gida, headers e cache estÃ¡tico OK |
| `check:bundle-secrets` | Bundle sem segredos |
| `audit --prod` | Sem vulnerabilidades conhecidas |

A suÃ­te E2E pÃºblica valida no Chromium: axe sem violaÃ§Ãµes crÃ­ticas/sÃ©rias, 0 violaÃ§Ãµes CSP, foco visÃ­vel de 2 px, skip link, 320 px/768 px/desktop sem overflow e `prefers-reduced-motion`. As jornadas autenticadas (`auth`, `search`, `import`, `release`) rodam quando `E2E_MAGIC_LINK_URL_A/B` estÃ£o disponÃ­veis.

## 4. Smoke em Preview

- [ ] `curl -I https://preview.<dominio>/login` retorna 200 e headers de seguranÃ§a.
- [ ] RequisiÃ§Ã£o sem cookie em `/` redireciona para `/login`.
- [ ] CSP contÃ©m nonce novo em requisiÃ§Ãµes distintas, sem `unsafe-inline`/`unsafe-eval`.
- [ ] `Cache-Control: private, no-store` em rotas privadas/API; assets `_next/static` com cache pÃºblico.
- [ ] Login real A/B, isolamento entre contas e logout.
- [ ] Busca, importaÃ§Ã£o HTML e relatÃ³rio final.
- [ ] `/api/import/preview` e `/confirm` sem `Origin`/sessÃ£o retornam 403/401; excesso retorna 429 + `Retry-After`.
- [ ] Console do browser sem violaÃ§Ãµes CSP em `/login` e pÃ¡ginas privadas.
- [ ] Logs do provedor sem URL/tÃ­tulo/prompt/cookie/token; apenas `requestId`, `sessionId`, aÃ§Ã£o, resultado, cÃ³digo e contagens.

## 5. ProduÃ§Ã£o

- [ ] Confirmar backups automÃ¡ticos, retenÃ§Ã£o e PITR compatÃ­veis com o plano Supabase contratado.
- [ ] Aplicar migrations `0001`â€“`0006` (ou confirmar que o banco de produÃ§Ã£o jÃ¡ estÃ¡ no mesmo schema) e rodar `supabase test db` quando disponÃ­vel.
- [ ] Rodar `supabase/tests/database/rls_audit_test.sql` e os testes de isolamento A/B.
- [ ] Publicar com `NODE_ENV=production`; confirmar source maps desligados.
- [ ] Rodar o checklist de smoke em ProduÃ§Ã£o.
- [ ] Validar acessibilidade manual em 320 px, 768 px e desktop (teclado, foco, contraste, `aria-live`, reduced motion).
- [ ] Confirmar monitoramento/alertas de erro sem payload sensÃ­vel.
- [ ] Registrar data, commit, responsÃ¡vel e links de deploy no ticket de release.

## 6. Plano de rollback

### AplicaÃ§Ã£o (Vercel)

1. Identificar o deployment anterior estÃ¡vel no painel da Vercel.
2. Promover o deployment anterior (instant rollback) ou reverter o commit e publicar novamente.
3. Reexecutar `pnpm smoke:headers` e um login real contra a URL pÃºblica.
4. Invalidar caches se houver mudanÃ§a de assets; confirmar CSP/headers apÃ³s o rollback.

### Banco

Esta etapa nÃ£o introduz mudanÃ§a estrutural nova. Se uma migration da release anterior precisar ser revertida:

1. Pausar escritas/importaÃ§Ãµes e comunicar a janela.
2. Preferir restauraÃ§Ã£o/PITR do Supabase para o ponto anterior ao deploy.
3. Se houver reversÃ£o manual de schema, aplicar em transaÃ§Ã£o, validar `pg_policies`, `FORCE RLS` e `supabase test db`.
4. Reexecutar os testes de RLS A/B e a suÃ­te E2E/smoke antes de reabrir.

### Credenciais

- Em suspeita de vazamento, rotacionar publishable key e secrets do ambiente; nunca reutilizar `service_role` no cliente.
- Revogar sessÃµes/links comprometidos no Supabase Auth.
- Reexecutar `pnpm audit --prod`, `check:secrets` e `check:bundle-secrets`.

## 7. CritÃ©rios de aceite da Fase 4

- [ ] Gates da seÃ§Ã£o 3 verdes.
- [ ] Zero violaÃ§Ãµes crÃ­ticas/sÃ©rias de acessibilidade no Playwright/axe e zero violaÃ§Ãµes CSP em runtime.
- [ ] Checklist de Preview/ProduÃ§Ã£o acima verificado e assinado.
- [ ] Plano de rollback revisado com o time responsÃ¡vel.

## 8. PendÃªncias conhecidas deste checkout

- [ ] Implementar UI/actions de CRUD de links/prompts e Ã¡rvore de tags com rollup das Etapas 2/3; hoje a suÃ­te E2E cobre login, busca, importaÃ§Ã£o, tema, responsividade, acessibilidade e CSP, mas nÃ£o CRUD/tag.
- [ ] Validar Preview/ProduÃ§Ã£o, Auth real, backups/retenÃ§Ã£o e rollback em consoles externos (requer credenciais).
- [ ] Revisar rate limit para reserva atÃ´mica se o produto exigir limite rÃ­gido sob concorrÃªncia.

