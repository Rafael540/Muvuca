# Preparação para o primeiro deploy

## Status

**Não lançado.** Deploy, migration remota e smoke tests autenticados não foram executados. Permanecem pendentes verificações de autenticação, autorização, migration e fluxo principal em um Supabase de produção real.

## Auditoria local concluída

- `.env.example` tem somente valores locais de exemplo e placeholders seguros. `SUPABASE_SERVICE_ROLE_KEY` e `SENTRY_DSN` estão vazias; as URLs de magic link E2E estão vazias. O arquivo não contém credenciais de produção.
- `.gitignore` ignora `.env*` e permite versionar somente `.env.example`. `git ls-files` retornou apenas `.env.example` nessa família de arquivos.
- `pnpm check:secrets`, `pnpm check:versions` (executados com Node diretamente) passaram. `pnpm check:bundle-secrets` passou após o build local.
- `pnpm lint` passou; TypeScript passou. Build Next.js de produção passou com valores locais de exemplo.
- `pnpm test --maxWorkers=1`: 22 arquivos, 113 testes passaram. Foi corrigida uma divergência entre o domínio extraído no parser e no SQL para portas padrão.
- `pnpm smoke:headers` passou localmente: redirecionamento de autenticação, CSP com nonce por requisição, headers de segurança e cache público de assets.
- Playwright local: 4 testes de login público, rota privada sem sessão, acessibilidade e responsividade passaram.
- As rotas privadas aplicam `private, no-store`; ações de dados usam o cliente Supabase da sessão. Logs usam allowlist de campos e sanitização.

Os valores usados no build e no smoke local eram placeholders em `127.0.0.1`; nenhum deles é configuração válida de produção.

## Diferenças e pendências de ambiente

1. Vercel está conectado, mas a consulta encontrou somente a equipe `gamaryu560-7134` no plano Hobby, sem projetos vinculados ao repositório e sem conexão Git Origin. Não há projeto de deploy selecionado. O deploy não foi iniciado e não há URL de produção a registrar.
2. Supabase está conectado e identificou uma organização, mas retornou zero projetos. Não foi possível selecionar um alvo de produção, verificar schema, usuários, políticas ou migrations remotas. O Supabase CLI também não está disponível.
3. `supabase/config.toml` e as URLs do `.env.example` apontam apenas para localhost. Não há domínio de produção nem variáveis `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` de produção configuradas neste ambiente.
4. O callback do app é `/auth/callback`. A allowlist local cobre `http://localhost:3000/auth/callback`; o Supabase de produção ainda precisa permitir `https://<domínio>/auth/callback` e usar o domínio real como Site URL.
5. As migrations `0001`–`0009` estão no checkout. `0009_hardening_fixes.sql` corrige alias da sincronização de tags, remoção de userinfo na extração de domínio e validação de ciclo. Nenhuma migration foi aplicada ao banco remoto nem comparada com o estado dele.
6. Os testes Playwright que dependem de contas A/B e magic links foram pulados por falta de `E2E_MAGIC_LINK_URL_A/B`. O conjunto atual também não demonstra, por smoke E2E autenticado, todos os passos solicitados de criar tags e itens, editar, associar tags, roll-up e excluir dados.
7. O checkout local está em `main`, sete commits à frente de `origin/main`, e contém alterações locais preexistentes. Não foi criado commit nem enviado código nesta preparação.

## Sequência necessária antes do lançamento

1. Confirmar o domínio de produção e a equipe/projeto Vercel a usar. Configurar, no ambiente Production da Vercel, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` com os valores do projeto Supabase de produção. Não configurar `SUPABASE_SERVICE_ROLE_KEY` para o fluxo normal do app.
2. Configurar no Supabase de produção o Site URL, redirect allowlist para `/auth/callback`, provedor de e-mail/SMTP e as políticas de confirmação de conta definidas para o lançamento. Não reutilizar chaves ou usuários de desenvolvimento.
3. Vincular o CLI ao projeto correto. Antes de escrever no banco, conferir backup/PITR disponível, executar `supabase migration list --linked` e revisar `supabase db diff --linked`. Aplicar migrations somente após confirmar que o destino é produção e que o diff corresponde às migrations versionadas.
4. Rodar novamente lint, typecheck, testes, build e smoke de headers com as variáveis de produção. Confirmar que o bundle não contém valores secretos.
5. Fazer deploy e, usando contas de teste autorizadas, executar os onze fluxos do prompt: auth; tag; tag filha; item; múltiplas tags; edição; busca; roll-up; importação; exclusão; logout. Verificar isolamento entre usuários A/B e confirmar os resultados no banco.
6. Registrar URL, revisão implantada, migrations aplicadas, resultado de cada fluxo e diferenças observadas. Só declarar o MVP lançado quando todos os fluxos e verificações críticas passarem.

Nunca registre tokens, magic links, cookies, prompts ou chaves neste documento.
