# Preparação para o primeiro deploy

## Status

**Deploy inicial concluído; MVP ainda não liberado.** O build de produção e os smoke checks públicos passaram. A autenticação real por e-mail e os fluxos autenticados de dados ainda não foram exercitados em produção, então não há evidência suficiente para declarar o MVP lançado.

## Vercel

- Projeto usado: `muvuca`, ligado ao repositório `Rafael540/Muvuca`, branch `main`.
- Revisão funcional implantada: `1e02373` (`docs(release): record missing production backend`); a atualização deste relatório é um commit de documentação subsequente.
- Domínio principal: `https://muvuca-omega.vercel.app`.
- Deploy atual: `READY`, função em `iad1` (EUA). O Supabase está em `sa-east-1`; a região da função é uma diferença de latência a revisar.
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e `NEXT_PUBLIC_SITE_URL` foram configuradas no projeto conectado. A publishable key está criptografada no Vercel. Nenhuma service-role key foi configurada.
- A página `/` respondeu HTTP 200 e renderizou o formulário de acesso por e-mail. `/auth/callback?code=smoke-invalid-code` respondeu HTTP 200 com a mensagem esperada de link inválido/expirado.
- O deploy anterior, de `0291b1f`, respondeu HTTP 500 antes das variáveis Supabase serem adicionadas. A nova revisão corrigiu esse estado observado.
- O plano Hobby não reteve logs de runtime para a janela solicitada; não houve inspeção dos logs desse erro anterior.

## Supabase

- Projeto: `muvuca-prod`, região `sa-east-1`, URL `https://qyhjmhuebkpsqfihbqfx.supabase.co`.
- Migrations `0001` a `0009` foram aplicadas na ordem. O histórico remoto registrou versões temporais geradas pelo Supabase com os nomes correspondentes aos arquivos locais.
- RLS está habilitado e forçado nas seis tabelas da aplicação. A verificação não encontrou políticas concedendo acesso a `anon` ou `PUBLIC`.
- Um teste SQL temporário com dois usuários confirmou isolamento de leitura e que update/delete cruzados não alteram registros. O teste foi revertido em transação; as seis tabelas permaneceram vazias.
- Advisories restantes: policies que chamam `auth.uid()` sem `(select auth.uid())`, um índice de FK sugerido e índices ainda sem uso em banco novo. As funções `SECURITY DEFINER` expostas verificam `auth.uid()` e restringem execução a authenticated.
- Site URL, redirect allowlist, provedor SMTP e confirmação de conta do Supabase Auth ainda não foram verificados por uma interface de configuração. O callback de link inválido foi exercitado, mas não substitui uma autenticação real.

## Auditoria local

- `.env.example` contém placeholders seguros. `.gitignore` ignora arquivos `.env*`, exceto `.env.example`; nenhum secret real foi versionado.
- Scan de secrets, versões, lint, TypeScript e scan de bundle passaram no ambiente local.
- Build local de produção passou com valores locais de exemplo.
- 22 arquivos de teste, 113 testes passaram. O smoke de headers passou localmente.
- Playwright local: quatro verificações de login público, rota privada sem sessão, acessibilidade e responsividade passaram. Os testes que precisam de contas A/B e magic links reais não foram executados.

## Smoke tests de produção

| Fluxo | Estado |
| --- | --- |
| Página de autenticação/carregamento | Passou: HTTP 200 |
| Callback com código inválido | Passou: mensagem de link inválido/expirado |
| Autenticação por e-mail válida | Pendente |
| Criar Tag | Pendente |
| Criar Tag filha | Pendente |
| Criar Item | Pendente |
| Associar múltiplas Tags | Pendente |
| Editar Item | Pendente |
| Buscar | Pendente |
| Navegar via Tag Rollup | Pendente |
| Importar favoritos | Pendente |
| Excluir dados | Pendente |
| Logout | Pendente |

## Diferenças e próximos passos

1. Configurar e conferir no Supabase Auth o Site URL `https://muvuca-omega.vercel.app`, redirect allowlist para `https://muvuca-omega.vercel.app/auth/callback`, provedor SMTP e política de confirmação.
2. Usar contas de teste autorizadas A/B para executar os fluxos autenticados da tabela e verificar isolamento no ambiente implantado. Não usar dados reais de usuários para esse smoke test.
3. Avaliar a região de funções Vercel `iad1` versus o banco em `sa-east-1`.
4. Comparar o histórico remoto com as migrations do checkout via Supabase CLI quando a ferramenta estiver disponível; o apply controlado foi feito via Supabase MCP.
5. Os avisos de otimização RLS/índice podem ser tratados em migration posterior. Não foram tratados como bloqueio de autorização ou isolamento neste deploy.

Não considerar o MVP lançado até a autenticação e todos os fluxos principais passarem em produção sem falhas críticas.
