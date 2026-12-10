# Arquitetura — Muvuca

## Decisões

- **BFF monolítico:** Next.js App Router no Vercel. Server Components leem dados; Server Actions/Route Handlers executam mutations. Não haverá API pública no MVP.
- **Postgres como fonte de verdade:** Supabase hospeda banco e Auth. RLS é a barreira obrigatória de autorização, complementada por verificação de sessão no servidor.
- **Cliente fino:** o browser recebe apenas URL do projeto e chave anônima/publicável do Supabase. A chave `service_role` existe somente em ambiente servidor protegido e não é necessária no fluxo normal.
- **Sem fetch arbitrário:** MVP não busca URLs salvas, não renderiza HTML importado e não aceita imagens remotas por padrão. Assim evita SSRF e rastreamento involuntário.

## Diagrama lógico

```text
Browser (UI, cookies HttpOnly)
        │ TLS
        ▼
Next.js / Vercel (middleware, validação Zod, ações/handlers)
        │ TLS + JWT/cookie de sessão
        ▼
Supabase Auth ─── Supabase Postgres + RLS + índices
```

## Modelo de dados

UUIDs usam `gen_random_uuid()`, timestamps usam `timestamptz`, e toda tabela privada tem `owner_id uuid not null references auth.users(id) on delete cascade`.

```sql
create type public.item_kind as enum ('link', 'prompt');

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  parent_id uuid references public.tags(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text check (char_length(description) <= 280),
  color text not null check (color in ('lime','blue','violet','amber','rose','slate')),
  path ltree not null,
  depth smallint not null check (depth between 0 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, parent_id, name)
);

create table public.items (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  kind public.item_kind not null,
  title text not null check (char_length(title) between 1 and 160),
  description text check (char_length(description) <= 1000),
  url text,
  prompt_content text,
  is_favorite boolean not null default false,
  archived_at timestamptz,
  search_document tsvector generated always as (
    to_tsvector('simple', coalesce(title,'') || ' ' || coalesce(description,'') || ' ' || coalesce(prompt_content,''))
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'link' and url is not null and prompt_content is null) or
         (kind = 'prompt' and prompt_content is not null and url is null))
);

create table public.item_tags (
  item_id uuid not null references public.items(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (item_id, tag_id)
);
```

Ative extensões `pgcrypto`, `ltree` e `unaccent` em migration controlada. Use índice GiST em `tags.path`, GIN em `items.search_document`, e B-tree em `(owner_id, updated_at desc)`, `(owner_id, parent_id, name)` e `(owner_id, item_id/tag_id)` conforme plano de consulta. Uma trigger segura define/valida `path`, `depth`, `updated_at` e impede que `parent_id` cruze proprietário ou crie ciclo; o cliente nunca define estes campos.

## Políticas RLS (padrão negar)

Habilite e force RLS em `tags`, `items` e `item_tags`. Não crie policy permissiva para `anon`.

```sql
alter table public.tags enable row level security;
alter table public.items enable row level security;
alter table public.item_tags enable row level security;

create policy "owner manages own items" on public.items
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "owner manages own tags" on public.tags
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "owner manages own item tags" on public.item_tags
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.items i where i.id = item_id and i.owner_id = (select auth.uid()))
    and exists (select 1 from public.tags t where t.id = tag_id and t.owner_id = (select auth.uid()))
  );
```

Views e `security definer` functions são exceções de alto risco: só criar quando indispensáveis, com `set search_path = public`, privilégio mínimo, entrada validada, testes de RLS e owner não-superuser. Todo RPC público deve verificar `auth.uid()` internamente.

## Fluxos críticos

### Autenticação

1. Login por magic link ou OAuth configurado no Supabase; prefira PKCE.
2. Callback validado contra allowlist de `NEXT_PUBLIC_SITE_URL` e URLs autorizadas no Supabase.
3. `@supabase/ssr` armazena/atualiza sessão em cookies `HttpOnly`, `Secure` (produção), `SameSite=Lax`, escopo mínimo.
4. Middleware renova sessão; actions/handlers obtêm `getUser()` no servidor antes de tocar em dados.

### Criar/editar item

1. UI valida para feedback, mas envia ao servidor.
2. Action aplica Zod: strings aparadas, limites, URL somente `http:`/`https:`, sem campos desconhecidos.
3. Action exige usuário autenticado e chama Supabase com contexto dessa sessão.
4. Banco aplica checks, trigger e RLS. Erros são convertidos em mensagem genérica e código seguro; detalhes ficam só em log sanitizado.

### Importar favoritos

1. Handler exige sessão, `Content-Type`/tamanho aceitos e rate limit por usuário.
2. Parser server-side trata o arquivo como dados, nunca como DOM renderizável. Remove markup e limita nós/profundidade.
3. Valida URLs, normaliza domínio e constrói prévia temporária em memória/sessão curta.
4. Confirmação envia somente seleção validada; uma RPC transacional cria tags, itens e relações. Relatório retorna contagens, não conteúdo sensível em logs.

## Segurança por design

| Controle | Aplicação concreta |
|---|---|
| A01/A04 — acesso e design inseguro | RLS, `FORCE ROW LEVEL SECURITY`, deny-by-default, testes com dois usuários e threat modeling por feature. |
| A02 — criptografia | HTTPS obrigatório, criptografia gerenciada do Supabase em repouso, segredo apenas em provedor de ambiente. Não implementar criptografia própria. |
| A03/A05 — injeção e entradas | Zod, tipos restritos, limites, output React escapado; Supabase usa parâmetros. Proibir SQL montado por concatenação. |
| A06/A08 — componentes/integridade | versões fixas + lockfile, Dependabot/Renovate, `pnpm audit`, CI, revisão de código, branch protection e artefatos imutáveis. |
| A07 — autenticação | Auth gerenciado, PKCE, cookies seguros, reautenticação para alteração futura de e-mail/conta; rate limit em login/importação. |
| A09 — logging | logs estruturados com request ID, ação e resultado; redaction de URL completa, prompt, tokens e cookies. |
| A10 — SSRF | nenhuma requisição externa no MVP. Futuro fetcher: egress proxy, DNS/IP revalidação, bloqueio de redes privadas/metadados cloud, redirect limitado, timeout/tamanho/mime allowlist. |
| Navegador | CSP baseada em allowlist, `frame-ancestors 'none'`, HSTS, `nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, Permissions-Policy mínima. Links externos usam `rel="noopener noreferrer"`. |

Inclua cabeçalhos no `next.config.ts` e teste-os. CSP inicialmente sem `unsafe-inline`; caso uma dependência obrigue exceção, use nonce por request e documente o motivo. Desabilite source maps públicos em produção se não forem necessários. Não registre payloads de erro enviados pelo cliente.

## Disponibilidade, custo e escala

O caminho principal envolve apenas Vercel/Netlify e Supabase free tier, mantendo custo próximo de zero. Evitar jobs, storage e fetch de URL no MVP reduz consumo e superfície de ataque. Paginação com cursor, índices e busca FTS cobrem a biblioteca pessoal; use `EXPLAIN ANALYZE` antes de novos índices. Backups, logs de Auth e limites de plano devem ser verificados antes de produção — tiers gratuitos e retenções podem mudar.

## Variáveis e ambientes

Há `development`, preview e production, cada um com projeto Supabase próprio ou, no mínimo, chaves/URLs separadas. Configure secrets exclusivamente no provedor de deploy. `.env.local` e `.env*` reais devem ser ignorados pelo Git; só `.env.example` é versionado.
