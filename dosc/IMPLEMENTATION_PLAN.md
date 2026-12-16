# Plano de Análise Arquitetural e Implementação — Muvuca

> **Nota de escopo e fontes:** Este documento foi elaborado como análise de engenharia (nível Principal Software Engineer) sobre a documentação existente no repositório: [README.md](file:///D:/Muvuca/README.md), [PRD.md](file:///D:/Muvuca/PRD.md), [ARCHITECTURE.md](file:///D:/Muvuca/ARCHITECTURE.md), [DESIGN.md](file:///D:/Muvuca/DESIGN.md), [ROADMAP.md](file:///D:/Muvuca/ROADMAP.md), [CLAUDE.md](file:///D:/Muvuca/CLAUDE.md), [AGENTS.md](file:///D:/Muvuca/AGENTS.md), [.env.example](file:///D:/Muvuca/.env.example) e [.gitignore](file:///D:/Muvuca/.gitignore).
>
> **Documentos referenciados no pedido, mas ausentes no repositório:** `CASOS_DE_USO.md`, diagrama Mermaid externo e `AGENTES.md` (existe apenas `AGENTS.md`, que referencia um diretório `sources/` inexistente). Por esse motivo, os Casos de Uso (`UC-01` a `UC-15`) e os fluxos neste documento foram formalmente derivados a partir de `PRD.md`, `ARCHITECTURE.md`, `DESIGN.md` e `ROADMAP.md`.

---

## Parte 1 — Análise Crítica da Arquitetura e Documentação

### 1.1 Dependências entre funcionalidades

```mermaid
flowchart TD
  E0["Etapa 0: Decisões Pendentes & Fundação Segura<br/>(Next.js 16, TS estrito, CSP/Headers, Env, CI)"] --> E1["Etapa 1: Autenticação & Sessão<br/>(Supabase SSR, PKCE, Middleware, Callback)"]
  E0 --> DB["Schema Base & RLS<br/>(items, tags, item_tags, triggers, RLS A/B)"]
  E1 --> DB
  DB --> E2["Etapa 2: Shell, Tema & CRUD de Itens<br/>(Links, Prompts, Favoritos, Arquivo, Cursor)"]
  DB --> E3["Etapa 3: Árvore de Tags & Rollup<br/>(ltree, depth<=5, anti-ciclo, associação M:N)"]
  E2 --> E4["Etapa 4: Busca Instantânea & Filtros<br/>(FTS + unaccent + domínio + tag + 10k benchmark)"]
  E3 --> E4
  E2 --> E5["Etapa 5: Importação Segura de Favoritos<br/>(Parser HTML, import_sessions, deduplicação, RPC)"]
  E3 --> E5
  E4 --> E6["Etapa 6: Hardening, E2E, Observabilidade & Release"]
  E5 --> E6
```

**Cadeia de bloqueios reais:**
1. **Fundação + Auth + Schema/RLS** bloqueiam todas as funcionalidades de negócio, pois toda query depende de `auth.uid()` e políticas `FORCE ROW LEVEL SECURITY`.
2. **Schema de `tags` + `item_tags` precisa nascer coerente antes ou junto da Etapa 2/3**, mesmo que o `ROADMAP.md` separe Itens (Fase 1) e Tags (Fase 2). O editor de itens (`ItemEditor`) e os cards (`LibraryCard`) já precisam prever o slot de tags sem exigir refatoração destrutiva da camada de dados.
3. **Importa??o de favoritos (Etapa 5)** depende simultaneamente de: (a) ?rvore de tags (`ltree`, `depth` 0..5, e regra de achatamento >5 definida pelo PRD); (b) CRUD/normaliza??o de `items` (`domain`/`normalized_url` derivados no servidor) para deduplica??o; (c) pol?tica de rate limit por usu?rio; e (d) sess?o tempor?ria persistida em `public.import_sessions` (serverless-safe; sem mem?ria de processo e sem payload assinado pelo cliente).
4. **Busca instant?nea (Etapa 4)** depende do schema da Etapa 2 j? nascer com `domain`/`normalized_url` e `search_document` gerado via `immutable_unaccent` (wrapper criado na `0001`); a Etapa 4 adiciona ?ndices GIN/`pg_trgm` e a query combinada (FTS + dom?nio + nome de tag) validada com benchmark 10k.

---

### 1.2 Inconsistências entre documentos

| # | Documentos envolvidos | Inconsistência observada | Impacto se não resolvida |
|---|---|---|---|
| **I-01** | `PRD.md` (L28, L36) e `DESIGN.md` (L141, L148) vs `ARCHITECTURE.md` (L8, L43-60) | **Decidido (PRD):** favicon/thumbnail manual e nota curta ficam fora do MVP; card usa fallback monograma/dom?nio em ?rea 16:10 (`DESIGN.md` = fallback visual, n?o imagem remota). `public.items` n?o ter? `favicon`/`thumbnail`/`note` no MVP. | Sem coluna/imagem remota no MVP; `img-src 'self' data:` (ou equivalente restrito) e sem `<img>` remota. Reintroduzir exige revis?o de PRD + schema + CSP. |
| **I-02** | `PRD.md` (L61-62) vs `ARCHITECTURE.md` (L53-55, L71) | `PRD.md` exige busca por **dom?nio** e **nome de tag**, al?m de busca **case/accent-insensitive**. `search_document` em `ARCHITECTURE.md` n?o cobre `domain` nem acentos, e nome de tag (M:N) n?o deve ser embutido em coluna gerada de `items`. | Corre??o: `search_document` gerado com `immutable_unaccent` sobre `title/description/domain/prompt_content`; query aplica `immutable_unaccent` ao termo; busca por tag via CTE/`UNION` com `tags`+`item_tags` (?ndice `pg_trgm` em `immutable_unaccent(tags.name)`). |
| **I-03** | `ARCHITECTURE.md` (L53-55) vs Postgres Engine | `unaccent(text)` padr?o ? `STABLE`; coluna `GENERATED ... STORED` exige express?o `IMMUTABLE`. | Corre??o: criar `public.immutable_unaccent(text)` (`IMMUTABLE STRICT PARALLEL SAFE`, `set search_path = public`, dicion?rio `public.unaccent` fixado) na `0001` e us?-lo em `search_document`/?ndices. |
| **I-04** | `ARCHITECTURE.md` (L36) vs formato `ltree` | `tags.id` ? `uuid`, mas `tags.path` ? `ltree` (labels `[A-Za-z0-9_]`). H?fens de UUID e caracteres do nome quebram `ltree`. | Corre??o: label imut?vel `'t_' || replace(id::text, '-', '_')`; raiz `path = label`, filho `path = parent.path || label`; nunca derivar `path` de `name`. |
| **I-05** | `ARCHITECTURE.md` (L40) vs comportamento de `NULL` em `UNIQUE` | `unique (owner_id, parent_id, name)` sem `NULLS NOT DISTINCT` permite duplicar tags raiz (`parent_id IS NULL`). | Corre??o: `UNIQUE NULLS NOT DISTINCT (owner_id, parent_id, name)`. **Decis?o pendente:** unicidade can?nica de `name` (texto cru vs normalizado trim/casefold/unaccent) ? impacta importa??o e UI. |
| **I-06** | `PRD.md` (L52) e `ARCHITECTURE.md` (L124) vs `ARCHITECTURE.md` (L5) e `README.md` (L12) | "Pr?via em mem?ria" conflita com deploy serverless (estado n?o compartilhado entre requests/inst?ncias). | Corre??o: sess?o de importa??o persistida em `public.import_sessions` (RLS/FORCE, TTL, payload validado/limitado, consumo at?mico), nunca mem?ria de processo nem payload assinado pelo cliente. |
| **I-07** | `PRD.md` (L38) e `CLAUDE.md` (L41) vs `ARCHITECTURE.md` (L71) | Exigem pagina??o por cursor e ordena??o por recente (`created_at`), t?tulo (`title`) e atualiza??o (`updated_at`), mas `ARCHITECTURE.md` s? especifica ?ndice para `(owner_id, updated_at desc)`. | Corre??o: ?ndices compostos por vis?o/filtro + sort + desempate (`owner_id, archived_at, created_at desc, id desc` / `updated_at desc, id desc` / `title asc, id asc`) e cursor keyset com `id`; collation de `title` definida na Etapa 0. |
| **I-08** | `ARCHITECTURE.md` (L140) vs `README.md` (L8) / Tema Dark-Light | CSP sem `unsafe-inline` conflita com script inline de tema/hidrata??o; cookie com valor `system` n?o pode ser resolvido no servidor. | Corre??o (decidir na Etapa 0): `script-src` por request com nonce (proxy/middleware confirmado na Etapa 0), nunca header est?tico com nonce; cookie guarda prefer?ncia (`light/dark/system`) mas servidor aplica s? `light`/`dark`. Para `system`/1? visita: script m?nimo antes do paint com nonce **ou** aceitar flash documentado (**Decis?o pendente**). `style-src`/`style=` tratados separadamente. |
| **I-09** | `DESIGN.md` (L156) vs `CLAUDE.md` (L32, L46) | `Toast/Sonner` citado no design, mas pacote extra exige justificativa (`CLAUDE.md` L46) e evitar libs de componente desnecess?rias (L32). | **Decis?o pendente (Etapa 0):** aprovar `sonner` com justificativa registrada ou usar feedback nativo/shadcn sem pacote extra. At? decidir, n?o instalar depend?ncia de toast. |
| **I-10** | `README.md` (L15, L28-30) | Guia pede vers?es exatas, mas bootstrap usa `@latest` (drift j? no scaffold). | Corre??o: `@latest` s? se inevit?vel no bootstrap; no mesmo commit fixar vers?es exatas no `package.json` (sem `^`/`~`), registrar `packageManager`, commitar `pnpm-lock.yaml` e validar com `pnpm install --frozen-lockfile` em CI. |
| **I-11** | `.gitignore` (L13-14) vs `ARCHITECTURE.md` (L148) | `.env*` ignora tamb?m `.env.example` (`git check-ignore -v .env.example` confirma). | Corre??o: manter `.env*`, adicionar `!.env.example` **depois** de `.env*`; validar com `git check-ignore -v .env.example` (sem sa?da) e rastrear `.env.example`. |

---

### 1.3 Requisitos ambíguos

1. **Arquivados (`archived_at`) (decidido pelo PRD L39/L63):**
   - Galeria principal, busca padr?o e contadores ativos de tags consideram apenas `archived_at IS NULL`; arquivados aparecem s? na vis?o/filtro Arquivados.
   - Rollup da `TagTree` conta apenas itens ativos, sem dupla contagem.
   - **Decis?o pendente (Etapa 5):** se URL importada j? existir arquivada, o match por `normalized_url` deve s? pular ou tamb?m oferecer "associar tags" mantendo o item arquivado? A pr?via deve sinalizar `archived`.
2. **Exclus?o e movimenta??o de Tags (decidido pelo PRD L46-47):**
   - Excluir tag pai apaga a sub?rvore de tags em cascata (`ON DELETE CASCADE` na FK composta de `parent_id`), preservando `items` e apenas desassociando `item_tags`; UI exige confirma??o expl?cita informando quantas tags ser?o removidas.
   - Reparenting ? permitido. Com raiz `depth=0` e m?x. `depth<=5` (`ARCHITECTURE.md` L37): validar `depth(novo_pai) + 1 + (maxDepthSub?rvore - depth(n?)) <= 5` (altura em arestas da sub?rvore movida). Ciclo proibido (`new_parent.path <@ old.path`, incluindo o pr?prio n?).
   - **Decis?o pendente:** unicidade can?nica de `name` sob o mesmo pai (ver I-05).
3. **Normaliza??o e decis?o de duplicatas:**
   - Decis?o de importa??o (PRD L56): **pular (padr?o)** ou **associar novas tags ao item existente**. Sem sobrescrever metadados e sem criar duplicata pela importa??o.
   - **Decis?o pendente (bloqueia Etapas 2/5):** regra can?nica de `normalized_url`/`domain` (case host, http/https, porta padr?o, userinfo, trailing slash, `#fragment`, `utm_*`/tracking, ordem de query params) e se `(owner_id, normalized_url)` ser? `UNIQUE` para links (e qual conflito a RPC usa).
4. **Limites e visualiza??o de Prompts (decidido):**
   - `prompt_content` m?x. 50.000 caracteres (`PRD.md` L37), validado em Zod e por `CHECK` no Postgres (`char_length(prompt_content) <= 50000`).
   - Clicar no `PromptCard` abre `PromptViewerDialog` (visualiza??o/c?pia); edi??o ? a??o expl?cita, n?o clique direto (`DESIGN.md` L148).
5. **Favoritos HTML com profundidade > 5 (decidido pelo PRD L55):**
   - Pastas al?m de `depth=5` s?o achatadas na ancestral de `depth=5` (links associados a ela, deduplicando tags), com contagem/aviso na pr?via. Nunca rejeitar ramo s? por profundidade de tag.
   - **Decis?o pendente:** cap num?rico de profundidade estrutural do parser HTML (anti-DoS), muito maior que 5 e independente do achatamento.
6. **Provedores de Autentica??o no MVP:**

---

### 1.4 Decisões arquiteturais ainda ausentes

| Área | Decisão necessária antes da implementação | Opção recomendada (alinhada ao PRD/ARCHITECTURE) |
|---|---|---|
| **Codificação de `ltree`** | Como gerar labels válidos para `tags.path` sem hífens e sem depender de `name` mutável | Usar `replace(id::text, '-', '_')` prefixado (ex: `t_<uuid_sem_hifens>`), garantido imutável e válido para `ltree`. |
| **Codifica??o de `ltree`** | Como gerar labels v?lidos para `tags.path` sem h?fens e sem depender de `name` mut?vel | Label ?nico `'t_' || replace(id::text, '-', '_')` (h?fens viram `_`; nunca usar `name`). Raiz: `path=label`, `depth=0`; filho: `path=parent.path || label::ltree`, `depth=parent.depth+1<=5`. |
| **Busca `accent-insensitive` + Dom?nio + Tags** | Viabilizar busca FTS + dom?nio + nome de tag dentro de 250ms | 1) `0001`: extens?es + `immutable_unaccent`; 2) `0002`: `items.domain`/`normalized_url` derivados por trigger e `search_document` `GENERATED ALWAYS AS to_tsvector('simple', immutable_unaccent(coalesce(title,'')||' '||coalesce(description,'')||' '||coalesce(domain,'')||' '||coalesce(prompt_content,''))) STORED`; 3) Etapa 4: query por CTE `UNION` (FTS `websearch_to_tsquery('simple', immutable_unaccent($q))` @@ `search_document`) ? dom?nio `pg_trgm` ? `tags.name` por `item_tags`+`tags` com `pg_trgm` em `immutable_unaccent(tags.name)`; sempre sob RLS e filtro de arquivados da vis?o. |
| **Sess?o tempor?ria de importa??o** | Onde armazenar pr?via entre upload e confirma??o em serverless | Tabela `public.import_sessions` (owner, RLS `FORCE`, `status`, `parsed_tree jsonb` validado/limitado, `stats jsonb`, `expires_at` TTL **Decis?o pendente**, ex. 30 min, `consumed_at`); policies por opera??o (sem `DELETE` para authenticated; `UPDATE` de payload bloqueado por trigger/policy); limpeza de expiradas do mesmo `owner_id` ao criar nova sess?o; RPC consome sess?o atomicamente. |
| **CSP sem `unsafe-inline` + Tema** | Como evitar FOUC de tema claro/escuro sem inline script bloqueado pela CSP | Persistir preferência de tema em cookie `muvuca_theme` (`light`/`dark`/`system`) lido no Server Component `RootLayout` para aplicar classe no `<html>`, combinado com nonce por request no proxy/middleware se o Next.js exigir para scripts de hidratação. |
| **CSP sem `unsafe-inline` em `script-src` + Tema** | Evitar FOUC sem inline script bloqueado | Cookie `muvuca_theme` guarda prefer?ncia (`light`/`dark`/`system`); servidor aplica s? `light`/`dark`. **Decis?o pendente (Etapa 0):** para `system`/1? visita, script m?nimo antes do paint com nonce por request (proxy/middleware confirmado na Etapa 0) ou aceitar flash documentado. CSP de scripts por request no proxy (n?o em `headers()` est?tico com nonce); `style-src`/atributos `style=` tratados separadamente (exce??o s? com revis?o/teste, `CLAUDE.md` L27). |
| **Rate Limit Serverless** | Mecanismo de rate limiting sem custo adicional de Redis | Tabela leve `public.rate_limit_events` (ou contador por janela em Postgres via função controlada) para importação (ex.: 10 previews/hora, 5 confirmações/hora por `owner_id`), além dos limites nativos do Supabase Auth. |
| **Rate Limit Serverless** | Rate limiting sem Redis | **Decis?o pendente (Etapa 0):** confirmar limites (sugest?o: 10 previews/h, 5 confirma??es/h por `owner_id`) e implementar atomicamente em `public.rate_limit_events` (reserva antes do parse/RPC, lock transacional por `owner_id+action`, check+insert na mesma transa??o); policies s? `SELECT/INSERT` pr?prias (sem `UPDATE/DELETE` para authenticated); limpeza de eventos fora da janela na mesma transa??o; 429 + `Retry-After`. |
| **Estrat?gia de Cache HTTP** | Evitar vazamento de dados privados em CDN/Router Cache | Proxy aplica `Cache-Control: private, no-store` em p?ginas privadas, `/auth/callback`, handlers/actions autenticados e busca; excluir `_next/static`/assets p?blicos. `next.config.ts` s? headers est?ticos de assets; `force-dynamic` n?o substitui header. `revalidatePath` ap?s muta??es que afetam galeria/TagTree. |
---

### 1.5 Riscos técnicos

1. **Parsing de HTML de favoritos reais (Netscape Bookmark format):** Exports de Chrome, Edge, Firefox e Safari usam formato herdado do Netscape dos anos 90 com tags `<DT>`, `<DL>`, `<P>` frequentemente **não fechadas** e encodings variados. Um parser XML estrito falha; regex ingênua é frágil e vulnerável a ReDoS. *Mitigação:* usar parser HTML streaming/state-machine tolerante sem execução de scripts (`parse5` ou `htmlparser2` avaliado segundo `CLAUDE.md`) com limites rígidos de bytes (5 MB), quantidade máxima de nós (ex.: 25.000) e profundidade de pilha no parser.
2. **Integridade da árvore `ltree` em `UPDATE parent_id`:** atualizar só o nó movido corrompe descendentes. *Mitigação (estratégia única):* trigger `BEFORE UPDATE OF parent_id`: rejeita ciclo (`new_parent.path <@ old.path`, inclui o próprio nó), rejeita excesso de profundidade (`new_parent.depth + 1 + (max_depth_subárvore - old.depth) <= 5`), recalcula `path/depth` do nó e atualiza descendentes (`path <@ old.path AND id <> NEW.id`) em um único `UPDATE` por sufixo (`newPath || subpath(path, nlevel(oldPath))`, `depth = depth + delta`). O update dos descendentes não muda `parent_id` (sem recursão) — sem trigger `AFTER` separada, sem flag de sessão.
3. **Timeout em funções serverless durante importação grande:** 2.000+ inserts sequenciais estouram timeout. *Mitigação:* uma única RPC Postgres recebe lote validado e aplica bulk (`jsonb_to_recordset`/`unnest`); conflitos de tag por `ON CONFLICT (owner_id,parent_id,name) DO NOTHING`; links por decisão de duplicata (`normalized_url`) — sem criar duplicata por importação.
4. **Compatibilidade Next.js 16.3.3 + Tailwind 4 + CSP com `nonce`:** dependências podem injetar `style=`/`<script>` sem nonce. *Mitigação:* testar `pnpm build && pnpm start` na Etapa 0; nonce cobre scripts (não atributos `style=`) — exceção de `style-src` só com revisão/teste (`CLAUDE.md` L27).
5. **Geração de tipos e drift de schema:** tipos manuais criam bugs silenciosos. *Mitigação:* `db:types` via Supabase CLI e diff em CI.

---

### 1.6 Riscos de segurança

| Risco | Vetor | Mitigação obrigatória |
|---|---|---|
| **XSS via títulos/URLs/importação** | Arquivo HTML de favoritos contendo `<script>`, `onerror=`, `javascript:...`, `data:text/html` | Parser nunca renderiza DOM; descarta scripts/estilos/atributos extras; Zod valida protocolo `http:`/`https:` apenas; `script-src` sem `unsafe-inline`/`unsafe-eval` (nonce por request); links usam `rel="noopener noreferrer"`. |
| **BOLA / Cross-Tenant em `tags` e `item_tags`** | Usuário A passa `parent_id`/`tag_id`/`item_id` do Usuário B | `FORCE RLS` em `tags`,`items`,`item_tags`. `tags`: `UNIQUE(owner_id,id)` + FK composta `(owner_id,parent_id)->(owner_id,id) ON DELETE CASCADE` (trigger também valida). `item_tags`: FKs simples + policy `WITH CHECK` com `EXISTS` exigindo `items.owner_id=auth.uid()` e `tags.owner_id=auth.uid()` além de `owner_id=auth.uid()` (policy só por `owner_id` não basta). |
| **Open Redirect no Callback de Auth** | Query param `?next=https://evil.com` após login PKCE | Validar `next` como caminho interno relativo: começa com `/` único, rejeitar `//`, `/\`, controles e `%2f`/`%5c` após decodificação; sem allowlist de rotas para manter. |
| **Exposição de dados sensíveis em logs (A09)** | Logging de `url` completa, `prompt_content`, cookies, tokens, payload importado | Logger server-only com allowlist única (`requestId`, `action`, `userIdHash` opaco, `outcome`, `errorCode`; em importação também `sessionId` + contagens). Redação/denylist só defesa em profundidade. Nunca logar payloads/stack/SQL no cliente. |
| **DoS por payload gigante (`prompt_content` ou HTML)** | Prompt enorme ou HTML com 50.000 nós | Zod + `CHECK` (`prompt_content` <= 50.000 chars, `PRD` L37); limite real de bytes lidos no stream (5 MB), limite de nós/profundidade estrutural do parser e rate limit antes do parse. |
| **Vazamento de `SUPABASE_SERVICE_ROLE_KEY` ou bypass acidental** | Importação errada em Client Component | `server-only` em módulos server; `service_role` ausente do fluxo normal; schema de env separado público/server-only; CI escaneia bundle por prefixo/valor de segredo. |
| **CSRF em Route Handlers** | Submissão cross-site para `/api/import/*` | Route Handlers: `getUser()` + checagem manual `Origin`/`Sec-Fetch-Site` (same-origin/same-site) + cookies `SameSite=Lax`. Server Actions: confiar na checagem de origem do framework, mas testar explicitamente. |

---

### 1.7 Possíveis gargalos (meta: <= 300ms p95 e busca <= 250ms em 10 mil itens)

1. **Contagem de rollup na `TagTree`:**
   - Calcular `COUNT(DISTINCT item_id)` para cada nó da árvore usando queries separadas ou joins não indexados degrada linearmente com o número de tags.
   - *Solução:* query agregada única no servidor cruzando `tags` (`path <@`) com `item_tags` e `items` ativos (`archived_at IS NULL`), utilizando índice GiST em `tags.path` e B-tree composto em `item_tags(owner_id, tag_id, item_id)` e `items(owner_id, archived_at) INCLUDE (id)`.
2. **Busca combinada (FTS + Trigram + Rollup de Tag + Paginação por Cursor):**
   - `OR` entre `items.search_document` e `tags.name` pode fazer o planner abandonar o índice GIN e cair em sequential scan.
   - *Solução:* CTE com `UNION` de IDs candidatos (FTS ∪ domínio `pg_trgm` ∪ `tags.name` `pg_trgm`) — sem `OR` entre FTS e join de tags; validar com `EXPLAIN (ANALYZE, BUFFERS)` em 10k itens.
3. **Deduplicação na importação contra biblioteca existente:**
   - Buscar 1.000 URLs uma a uma geraria 1.000 round-trips.
   - *Solução:* `normalized_url text` derivada por trigger `BEFORE INSERT/UPDATE OF url,kind` (nula para `prompt`) + índice parcial `(owner_id, normalized_url) WHERE normalized_url IS NOT NULL`; checagem em lote por `ANY($1::text[])`. Regra canônica = **Decisão pendente** §1.3-3 (banco é autoridade; `normalize.ts` só espelha para preview/validação).
4. **Payload RSC excessivo na galeria:**
   - Trazer `prompt_content` completo em toda listagem infla RSC/HTML.
   - *Solução:* listagem projeta preview (`left(prompt_content, 280)`) e carrega conteúdo integral sob demanda no `PromptViewerDialog`/cópia.

---

### 1.8 Dívida técnica potencial das decisões atuais

1. **Manter `thumbnail`/`favicon`/`note` fora do schema (decidido, I-01).** Reintroduzir exige revisão de PRD + schema + CSP, não migration silenciosa.
2. **Não adiar normalização/busca base:** `domain`, `normalized_url`, `immutable_unaccent` e `search_document` GENERATED nascem na Etapa 2/`0001-0002`; adiar gera backfill e revisão de índices.
3. **Acoplamento de regras de negócio em Server Actions:** parsing, normalização de URL, montagem de filtros e validação devem ficar em `features/*` reutilizáveis/testáveis sem mockar Next.js.
4. **Uso de `supabase` query builder espalhado em páginas RSC:** encapsular em repositórios/serviços `src/features/<domínio>/` para auditoria, paginação consistente e redação de erros.
5. **Ignorar `.env.example` no `.gitignore`:** corrigido por I-11 (`!.env.example` após `.env*` + teste `git check-ignore`).

---

### 1.9 Ordem correta de implementação

1. **Etapa 0 — Alinhamento de Contrato & Fundação Segura:** resolver inconsistências de escopo (`PRD` vs `ARCHITECTURE`), inicializar Next.js 16.3.3 + TS estrito + Tailwind 4 + shadcn/ui + Geist, configurar `headers`/CSP, logger redigido, Zod base, Supabase local/dev e pipeline CI.
2. **Etapa 1 — Autenticação, Sessão & Isolamento Base:** middleware `@supabase/ssr`, PKCE, `/login`, `/auth/callback` protegido contra Open Redirect, logout, proteção de rotas privadas e testes de negação sem sessão.
3. **Etapa 2 — Schema Coeso, RLS A/B & CRUD de Itens (MVP 1):** migrations iniciais de `items`, `tags`, `item_tags` (com `domain`, `normalized_url`, `prompt_content` limitado, `ltree`, triggers e `FORCE ROW LEVEL SECURITY`), testes de isolamento Usuário A vs B, `AppShell` responsivo + tema sem FOUC, galeria paginada por cursor e CRUD de Links e Prompts.
4. **Etapa 3 — Árvore de Tags Hierárquicas & Rollup (MVP 2A):** CRUD completo de `tags` (reparenting, anti-ciclo, `depth <= 5`, 6 cores com contraste AA), `TagTree` (sidebar desktop + drawer mobile), contadores rollup e associação múltipla item–tag no `ItemEditor`.
5. **Etapa 4 — Busca Instantânea, Filtros & Benchmark 10k (MVP 2B):** `unaccent` imutável + FTS + busca por domínio/tag, `SearchCommand` com debounce (`150-250ms`) e `aria-live`, ordenação completa com keyset pagination e validação com `EXPLAIN ANALYZE` em 10.000 itens.
6. **Etapa 5 — Importação Segura de Favoritos HTML (MVP 3):** parser HTML seguro sem DOM, `import_sessions` com TTL, rate limit, detecção de duplicatas, tratamento de profundidade > 5, `ImportStepper` completo e RPC transacional `SECURITY INVOKER` em bulk.
7. **Etapa 6 — Hardening, Acessibilidade, E2E & Release (MVP Completo):** Playwright E2E dos fluxos críticos, auditoria OWASP/CSP/headers, validação manual WCAG 2.2 AA (320px/768px/desktop), `pnpm audit`, checklist de produção e deploy.

---

## Parte 2 — Casos de Uso Derivados e Mapeamento Técnico

> **Observação:** Como `CASOS_DE_USO.md` não existe no repositório, os casos de uso abaixo foram formalizados a partir dos requisitos de `PRD.md`, `ARCHITECTURE.md`, `DESIGN.md` e `ROADMAP.md`.

### Catálogo de Casos de Uso

- **UC-01:** Autenticar-se via Magic Link / OAuth (PKCE) e encerrar sessão.
- **UC-02:** Proteger rotas/actions privadas e renovar sessão automaticamente via middleware.
- **UC-03:** Visualizar galeria de itens (principal/favoritos s? ativos; arquivados apenas na vis?o Arquivados) com pagina??o por cursor e ordena??o (recente, t?tulo, atualiza??o).
- **UC-04:** Criar e validar item do tipo `link` (URL `http/https`, título, descrição opcional, tags).
- **UC-05:** Criar item do tipo `prompt` (título, conteúdo obrigatório, descrição opcional, tags) e copiar conteúdo com 1 clique.
- **UC-06:** Editar item (`link` ou `prompt`) e alterar suas tags associadas.
- **UC-07:** Favoritar, desfavoritar, arquivar, restaurar e excluir permanentemente um item.
- **UC-08:** Criar tag hierárquica (nome, cor em lista permitida, descrição opcional, pai opcional até profundidade 5).
- **UC-09:** Editar tag (nome, cor, descrição, mover pai com prevenção de ciclos e limite de subárvore <= 5) e excluir tag.
- **UC-10:** Filtrar galeria pela `TagTree` com rollup de descendentes ou modo "tag exata", exibindo contadores.
- **UC-11:** Pesquisar instantaneamente por título, descrição, domínio, conteúdo de prompt e nome de tag (case/accent-insensitive, debounce 150–250ms).
- **UC-11:** Pesquisar instantaneamente por t?tulo, descri??o, dom?nio, conte?do de prompt e nome de tag (case/accent-insensitive, debounce 150?250ms); busca padr?o exclui arquivados (vis?o Arquivados busca arquivados).
- **UC-13:** Enviar arquivo HTML de favoritos (<= 5 MB), processar no servidor sem renderizar e visualizar prévia (árvore, rejeitados e duplicatas).
- **UC-14:** Resolver duplicatas (pular por padrão) e confirmar gravação transacional da importação com relatório final de contagens.
- **UC-14:** Resolver duplicatas (pular por padr?o; alternativa: associar novas tags ao item existente) e confirmar grava??o transacional da importa??o com relat?rio final de contagens. **Decis?o pendente:** comportamento quando a URL duplicada j? existe arquivada.
- **UC-15:** Garantir isolamento multi-tenant (RLS), rate limit, cabe?alhos CSP/seguran?a, cache privado e logs redigidos sem segredos/conte?do sens?vel.
### Matriz de Mapeamento: Casos de Uso -> Componentes Técnicos

| UC | Módulos (`src/features`, `src/lib`) | Páginas (`src/app`) | Componentes (`src/components`) | Serviços / Actions / Handlers | Banco & Migrations (`supabase/migrations`) | Políticas RLS | Validações | Testes |
|---|---|---|---|---|---|---|---|---|
| **UC-01, UC-02** | `lib/supabase/client.ts`, `lib/supabase/server.ts`, `lib/supabase/middleware.ts`, `lib/security/redirect.ts`, `features/auth/` | `/login`, `/auth/callback`, `(app)/layout.tsx` | `LoginForm`, `AuthErrorBanner`, `UserMenu` | `signInAction`, `signOutAction`, `GET /auth/callback`, `middleware.ts` | `auth.users` (gerenciado Supabase) | Redirect allowlist + verificação server-side `getUser()` | Schema email/provider + validação de path relativo seguro (`next`) | Unit (safeRedirect), Integr. (sessão inválida negada), E2E (login/logout) |
| **UC-03, UC-04, UC-05, UC-06, UC-07** | `features/items/schemas.ts`, `features/items/normalize.ts`, `features/items/repository.ts`, `features/items/actions.ts` | `(app)/page.tsx`, `(app)/favoritos/page.tsx`, `(app)/arquivo/page.tsx` | `AppShell`, `LibraryGrid`, `LibraryCard`, `PromptCard`, `PromptViewerDialog`, `ItemEditor`, `EmptyState`, `GallerySkeleton` | `listItems()`, `getItemById()`, `createItemAction`, `updateItemAction`, `toggleFavoriteAction`, `archiveItemAction`, `deleteItemAction` | `0001_extensions_and_types.sql`, `0002_core_tables.sql` (`items`, índices cursor, `domain`, `normalized_url`), `0003_triggers.sql` | `"owner manages own items"` + `FORCE RLS` | `createLinkSchema`, `createPromptSchema`, `updateItemSchema`, `cursorSchema`; DB `CHECK` de `kind`/URL/tamanhos | Unit (Zod, normalização URL/domínio), Integr. RLS (A não lê/edita/deleta B), E2E (CRUD link & prompt) |
| **UC-03, UC-04, UC-05, UC-06, UC-07** | `features/items/schemas.ts`, `features/items/normalize.ts`, `features/items/repository.ts`, `features/items/actions.ts` | `(app)/page.tsx`, `(app)/favoritos/page.tsx`, `(app)/arquivo/page.tsx` | `AppShell`, `LibraryGrid`, `LibraryCard`, `PromptCard`, `PromptViewerDialog`, `ItemEditor`, `EmptyState`, `GallerySkeleton` | `listItems()`, `getItemById()`, `createItemAction`, `updateItemAction`, `toggleFavoriteAction`, `archiveItemAction`, `deleteItemAction` | `0001_extensions_and_types.sql` (`immutable_unaccent`), `0002_core_tables.sql` (`items` c/ `search_document` GENERATED, `domain`/`normalized_url`), `0003_triggers_base.sql` | `"owner manages own items"` + `FORCE RLS` | `createLinkSchema`, `createPromptSchema`, `updateItemSchema`, `cursorSchema`; DB `CHECK` de `kind`/URL/tamanhos/`prompt_content<=50000` | Unit (Zod, normaliza??o URL/dom?nio), Integr. RLS (A n?o l?/edita/deleta B), E2E (CRUD link & prompt) |
| **UC-08, UC-09, UC-10** | `features/tags/schemas.ts`, `features/tags/tree.ts`, `features/tags/repository.ts`, `features/tags/actions.ts` | `(app)/tags/[id]/page.tsx` (ou query param `?tag=`) | `TagTree`, `TagTreeDrawer`, `TagEditorDialog`, `TagBadge`, `TagMultiSelect`, `SidebarSkeleton` | `getTagTreeWithCounts()`, `createTagAction`, `updateTagAction`, `deleteTagAction`, `setItemTagsAction` | `0002_core_tables.sql` (`tags`, `item_tags`, GiST `path`), `0003_triggers_base.sql` (INSERT path/depth), `0004_tag_tree_triggers.sql` (reparenting, anti-ciclo, `depth <= 5`, recalc sub?rvore) | `"owner manages own tags"` + FK composta `(owner_id,parent_id)` `ON DELETE CASCADE`; `item_tags` com `EXISTS` em items/tags do owner | `tagSchema` (nome 1..80, desc <=280, cor enum 6 op??es), bloqueio de ciclo e profundidade > 5 | Unit (?rvore/rollup), Integr. RLS + trigger (ciclo, depth 6, cross-owner parent), E2E (criar/mover/filtrar rollup vs exato) |
| **UC-11** | `features/search/schemas.ts`, `features/search/query.ts`, `features/search/actions.ts` | Integrado em `(app)/page.tsx` e action de busca autenticada | `SearchCommand`, `FilterBar`, `SortSelect` | `searchLibraryAction()` (Server Action de leitura autenticada; resposta private/no-store; **Decis?o pendente** se usar Route Handler GET interno) | `0005_search_fts_and_indexes.sql` (GIN/`pg_trgm`; `immutable_unaccent` em `0001`, `search_document` em `0002`) | Herdada de `items`, `tags`, `item_tags` | `searchParamsSchema` (query m?x. 120 chars, sort enum, tagId UUID, exact boolean, cursor) | Unit (parser de query), Integr. (acentos, dom?nio, tag name, arquivados fora do padr?o, sem vazamento B), Perf (`EXPLAIN ANALYZE` 10k itens) |
| **UC-12** | `features/theme/`, `lib/a11y/` | `app/layout.tsx`, `app/globals.css` | `ThemeToggle`, `AppShell`, `SkipLink`, `Toaster` (sonner **Decis?o pendente**) | `setThemeAction` (cookie validado; server aplica s? light/dark) | N/A | N/A | Schema enum `'light' | 'dark' | 'system'` | E2E viewports `320px`, `768px`, `1280px`; axe-core / teclado / contraste |
| **UC-13, UC-14** | `features/import/parser.ts`, `features/import/schemas.ts`, `features/import/preview-service.ts`, `features/import/confirm-service.ts` | `(app)/importar/page.tsx` | `ImportStepper`, `ImportDropzone`, `ImportPreviewTree`, `ImportDuplicatesTable`, `ImportResultSummary` | `POST /api/import/preview`, `POST /api/import/confirm` (ou Server Actions se decidido na Etapa 0), RPC `import_bookmarks_batch` | `0006_import_sessions_and_rpc.sql` (`import_sessions`, `rate_limit_events`, RPC `SECURITY INVOKER`) | RLS por opera??o em `import_sessions`/`rate_limit_events` + `FORCE RLS` (sem DELETE p/ authenticated) | Upload <= 5 MB, MIME/extens?o `.html`, limite de n?s/profundidade no parser, Zod na pr?via persistida; confirma??o s? `session_id`+decis?es | Unit (HTML malformado, `<script>`, `javascript:`, >5 n?veis), Integr. (rollback transacional, duplicatas, consumo at?mico, rate limit), E2E |
| **UC-15** | `lib/security/headers.ts`, `lib/security/rate-limit.ts`, `lib/observability/logger.ts`, `lib/env.ts`, `lib/env.server.ts` | `next.config.ts`, `src/proxy.ts` (ou `middleware.ts`, nome confirmado na Etapa 0), todos handlers/actions | `ErrorBoundary`, `InlineRecoverableAlert` | `requireUser()`, `assertSameOrigin()`, `logEvent()` | `0006_import_sessions_and_rpc.sql` (`rate_limit_events`) | `FORCE RLS` em todas tabelas; zero policy `anon` | `envSchema` split p?blico/server-only, reda??o de logs (allowlist), headers CSP/HSTS/XCTO, cache privado | Unit (logger redaction), CI (`pnpm audit`, secret scan, headers test, `git check-ignore .env.example`), E2E (CSP sem viola??es) |
---

## Parte 3 — Plano Incremental de Implementação (`Etapa 0` a `Etapa 6`)

### Etapa 0 — Alinhamento de Contrato e Fundação Segura

- **Objetivos:**
- **Objetivos:**
  - Resolver formalmente as inconsist?ncias documentais (`I-01` a `I-11`) antes da primeira linha de c?digo de produto.
  - Inicializar o projeto Next.js 16.3.3, React 19, TypeScript estrito, pnpm com vers?es exatas, Tailwind CSS 4, shadcn/ui e fontes Geist.
  - Configurar CSP/headers por request (decis?o de nonce/proxy), valida??o de env split p?blico/server-only, logger estruturado redigido e pipeline de CI.
- **Casos de uso relacionados:** `UC-15` (base de `UC-12`).
- **Depend?ncias:** Nenhuma (etapa inicial; requer apenas defini??o do projeto Supabase de dev/preview/prod e revis?o do contrato de produto).
- **M?dulos envolvidos:**
  - Raiz: `package.json` (sem `^`/`~`, `packageManager`), `pnpm-lock.yaml`, `next.config.ts` (headers est?ticos de assets), `tsconfig.json`, `eslint.config.*`, `.prettierrc`, `.env.example`, `.gitignore`, `.github/workflows/ci.yml`.
  - App: `src/app/layout.tsx`, `src/app/globals.css` (tokens do `DESIGN.md`).
  - Infra: `src/lib/env.ts` (p?blico), `src/lib/env.server.ts` (server-only), `src/lib/observability/logger.ts` (server-only), `src/lib/security/headers.ts` (builder ?nico), `src/proxy.ts` ou `src/middleware.ts` (nome ?nico confirmado aqui), `src/components/ui/*` (base shadcn).
- **Altera??es no banco:** Nenhuma altera??o de dados de neg?cio ainda; apenas cria??o/vincula??o do projeto Supabase e configura??o inicial de CLI/migrations (`supabase/config.toml`).
- **Requisitos de seguran?a:**
  - Vers?es exatas (sem `^`/`~`) e `pnpm install --frozen-lockfile` em CI; `@latest` s? se inevit?vel no bootstrap e j? normalizado no mesmo commit.
  - `script-src` sem `unsafe-inline`/`unsafe-eval` com nonce por request no proxy (n?o em `headers()` est?tico); `style-src`/`style=` tratados separadamente (exce??o s? com revis?o/teste, `CLAUDE.md` L27). `img-src 'self' data:`; `frame-ancestors 'none'`; `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`; HSTS em produ??o; `Permissions-Policy` m?nima.
  - `server-only` em m?dulos exclusivos de servidor; env split: p?blico (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) e server-only (`SUPABASE_SERVICE_ROLE_KEY`/`SENTRY_DSN` opcionais, nunca no client).
  - Logger com allowlist ?nica (`requestId`, `action`, `userIdHash` opaco, `outcome`, `errorCode`; em importa??o tamb?m `sessionId` + contagens). Reda??o/denylist s? defesa em profundidade. Nunca logar URLs completas, prompts, cookies, tokens, payloads.
- **Crit?rios de aceite:**
  - Decis?es pendentes registradas (sem presumir aprovadas): I-01 fechado (sem thumbnail/nota no MVP); `prompt_content` 50k (PRD); import >5 achatado (PRD); excluir tag pai = cascade preservando itens (PRD); arquivados fora da busca/rollup padr?o (PRD). **Pendentes:** regra can?nica/uniqueness de `normalized_url` (Etapas 2/5); duplicata arquivada na importa??o (Etapa 5); unicidade can?nica de `tags.name` (Etapa 2); cap de profundidade do parser (Etapa 5); provedor Auth + usu?rios A/B de CI/E2E (Etapa 1); estrat?gia nonce/`system` sem FOUC (Etapa 1/2); limites/atomicidade de rate limit (Etapa 5); sonner (Etapa 2); Sentry ligado/n?o (Etapa 6).
  - Build de produ??o (`pnpm build`) executa sem erros nem warnings de TypeScript estrito.
  - `next start` serve CSP com nonce distinto por request; sem `private,no-store` indevido em `_next/static`; `git check-ignore -v .env.example` sem sa?da.
  - CI bloqueia PRs em falha de `lint`, `typecheck`, `test`, `build`, `pnpm install --frozen-lockfile` ou `pnpm audit --prod`.
- **Testes necess?rios:**
  - Unit?rio: `env.ts`/`env.server.ts` (falha quando faltam obrigat?rias; server schema n?o import?vel no client); `logger.ts` (allowlist aplicada; campos sens?veis n?o vazam).
  - Smoke/Build: headers HTTP de `next start` (CSP/nonce por request, cache privado s? em rotas privadas), `git check-ignore -v .env.example`, scan de `^/~` no `package.json` e busca de segredo em `.next/static`.
- **Condi??es objetivas para considerar a etapa conclu?da:**
  1. `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm build` passam com c?digo de sa?da `0`.
  2. Nenhum segredo/`SUPABASE_SERVICE_ROLE_KEY` aparece em `.next/static`.
  3. GitHub Actions CI verde com `.env.example` rastreado (`!.env.example` ap?s `.env*`).

### Etapa 1 — Autenticação, Sessão SSR e Proteção de Rotas

- **Objetivos:**
  - Implementar fluxo completo de autenticação com Supabase Auth (PKCE), cookies `HttpOnly`/`Secure`/`SameSite=Lax` via `@supabase/ssr` e middleware de renovação de sessão.
  - Garantir negação por padrão em todas as páginas e rotas privadas.
- **Casos de uso relacionados:** `UC-01`, `UC-02`.
- **Dependências:** Etapa 0 concluída e projeto Supabase com URL de callback configurada.
- **Módulos envolvidos:**
  - `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/middleware.ts`.
  - `src/lib/security/redirect.ts`, `src/lib/security/auth-guard.ts` (`requireUser()`).
  - `src/middleware.ts` (ou convenção equivalente do Next.js 16 verificada na Etapa 0).
  - `src/features/auth/*`, `src/app/login/page.tsx`, `src/app/auth/callback/route.ts`, `src/app/(app)/layout.tsx`.
- **Alterações no banco:** Nenhuma tabela própria ainda; configuração de provedor Auth (Magic Link e/ou OAuth definido na Etapa 0) e redirect allowlist no Supabase.
- **Requisitos de segurança:**
  - Toda verificação de autenticação no servidor usa `supabase.auth.getUser()` (nunca confiar apenas em `getSession()`).
  - Callback `/auth/callback` valida `code` (PKCE) e sanitiza `next` contra Open Redirect (apenas caminhos internos relativos começando com `/` único).
  - Respostas de rotas autenticadas enviam `Cache-Control: private, no-store`.
  - Mensagens de erro de login genéricas, sem enumeração de contas.
- **Critérios de aceite:**
  - Usuário não autenticado que acessa `/`, `/favoritos`, `/arquivo`, `/importar` ou qualquer Server Action privada é redirecionado/negado (`401`).
  - Usuário autenticado conclui login, mantém sessão ao recarregar página e consegue fazer logout limpando sessão.
- **Testes necessários:**
  - Unitário: `redirect.ts` (bloqueia `https://evil.com`, `//evil.com`, `/\evil.com`, `javascript:...`; aceita `/` e `/importar`).
  - Integração: handler `/auth/callback` com `code` ausente/inválido; guard `requireUser()` rejeita requisição sem sessão.
  - E2E (Playwright): usuário anônimo redirecionado para `/login`; usuário autenticado acessa área privada e encerra sessão.
- **Condições objetivas para considerar a etapa concluída:**
  1. 100% dos testes unitários, integração e E2E de auth passam.
  2. Curl/fetch sem cookie contra rota ou action privada retorna redirecionamento para `/login` ou HTTP `401` sem dados privados no corpo.
  3. `pnpm lint`, `pnpm typecheck`, `pnpm test` e `pnpm build` verdes.

---

### Etapa 2 — Schema Coeso, RLS A/B, AppShell e CRUD de Itens (MVP 1)

- **Objetivos:**
  - Criar a fundação do banco de dados (`items`, `tags`, `item_tags`, índices e `FORCE ROW LEVEL SECURITY`) com testes automatizados de isolamento entre dois usuários (A e B).
  - Implementar o `AppShell` responsivo com alternância de tema claro/escuro sem FOUC e o CRUD completo de `link` e `prompt` com paginação por cursor.
- **Casos de uso relacionados:** `UC-03`, `UC-04`, `UC-05`, `UC-06`, `UC-07`, `UC-12`.
- **Dependências:** Etapa 1 concluída.
- **Módulos envolvidos:**
  - `src/features/items/*` (`schemas.ts`, `normalize.ts`, `repository.ts`, `actions.ts`).
  - `src/features/theme/*` (cookie de tema + `ThemeToggle`).
  - `src/components/layout/*` (`AppShell`, `Header`, `SidebarShell`, `MobileDrawer`).
  - `src/components/items/*` (`LibraryGrid`, `LibraryCard`, `PromptCard`, `PromptViewerDialog`, `ItemEditor`, `EmptyState`, `GallerySkeleton`).
  - `src/app/(app)/page.tsx`, `src/app/(app)/favoritos/page.tsx`, `src/app/(app)/arquivo/page.tsx`.
  - `src/types/database.ts` (gerado via Supabase CLI).
- **Alterações no banco:**
  - `0001_extensions_and_types.sql`: extensões `pgcrypto`, `ltree`, `unaccent`, `pg_trgm`; enum `public.item_kind ('link', 'prompt')`.
  - `0002_core_tables.sql`:
    - `public.tags` (com `unique (owner_id, id)` e `unique nulls not distinct (owner_id, parent_id, name)` + FK composta `(owner_id, parent_id)` para impedir cross-owner parent).
    - `public.items` (incluindo `domain text`, `normalized_url text`, `check (char_length(prompt_content) <= 50000)`, constraint de modalidade `link`/`prompt` e índices para cursor por `created_at`, `updated_at`, `title` e `(owner_id, normalized_url)`).
    - `public.item_tags` (com PK `(item_id, tag_id)` e índices).
    - `ENABLE ROW LEVEL SECURITY` e `FORCE ROW LEVEL SECURITY` em todas as tabelas; policies `owner manages own *` para `authenticated`, zero policies para `anon`.
  - `0003_triggers_base.sql`: triggers para `updated_at` e normalização/proteção de `owner_id` (derivado/validado contra `auth.uid()`).
- **Requisitos de segurança:**
  - `owner_id`, `created_at`, `updated_at`, `domain` e `normalized_url` nunca são aceitos como campos confiáveis do cliente; sempre definidos/derivados no servidor e protegidos no banco.
  - Zod remove campos desconhecidos (`.strict()`), faz `.trim()`, valida URL `http:`/`https:` (rejeita `javascript:`, `data:`, `file:`) e limita tamanhos.
  - Links externos renderizados sempre com `target="_blank" rel="noopener noreferrer"`.
  - Erros de banco convertidos para mensagens seguras em `pt-BR` sem expor SQL ou existência de IDs alheios.
- **Critérios de aceite:**
  - Usuário autenticado cria, visualiza, edita, copia (prompt), favorita, arquiva/restaura e exclui seus próprios links e prompts.
  - Galeria exibe estados explícitos: skeleton, vazio instrutivo, erro recuperável e toast de sucesso.
  - Paginação por cursor funciona nas ordenações por recente, atualização e título sem duplicar nem pular registros.
  - Tema claro/escuro persiste sem flash visual e interface opera em `320px`, `768px` e desktop.
- **Testes necessários:**
  - Unitário: schemas Zod de link/prompt; extração de `domain` e `normalized_url`; encoding/decoding de cursor.
  - Integração (Banco/RLS): Usuário A cria item; Usuário B tenta `SELECT`, `INSERT` com `owner_id = A`, `UPDATE` e `DELETE` — todos devem falhar/retornar 0 linhas; `anon` recebe negação em todas operações.
  - E2E (Playwright): criação de link, criação e cópia de prompt, favoritar, arquivar, excluir, alternar tema e navegação em 320px e desktop.
- **Condições objetivas para considerar a etapa concluída:**
  1. Migrations aplicam de forma idempotente em banco limpo (`supabase db reset`).
  2. Suíte de testes de isolamento RLS A/B passa com 0 falhas.
  3. `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` e `pnpm build` passam integralmente.

---

### Etapa 3 — Árvore de Tags Hierárquicas, Rollup e Associação M:N (MVP 2A)

- **Objetivos:**
  - Implementar CRUD completo da árvore de tags (`ltree`, até profundidade 5, 6 cores permitidas, proteção contra ciclos e cross-owner).
  - Implementar `TagTree` na sidebar/drawer com disclosure, contadores de rollup sem dupla contagem, filtro "tag exata vs rollup" e associação múltipla no `ItemEditor`.
- **Casos de uso relacionados:** `UC-08`, `UC-09`, `UC-10`, `UC-06` (associação de tags).
- **Dependências:** Etapa 2 concluída (`tags` e `item_tags` criados).
- **Módulos envolvidos:**
  - `src/features/tags/*` (`schemas.ts`, `tree.ts`, `repository.ts`, `actions.ts`).
  - `src/components/tags/*` (`TagTree`, `TagTreeNode`, `TagEditorDialog`, `TagDeleteDialog`, `TagMultiSelect`, `TagBadge`).
  - Atualização de `ItemEditor`, `LibraryCard`, `PromptCard` e `src/app/(app)/page.tsx` para suportar filtro por `?tag=<id>&exact=true|false`.
- **Alterações no banco:**
  - `0004_tag_tree_triggers.sql`:
    - Trigger `BEFORE INSERT OR UPDATE OF parent_id, owner_id` em `public.tags`: calcula `path` com label `t_<uuid_sem_hifens>`, calcula `depth`, rejeita `depth > 5`, impede ciclo (`new_parent.path <@ old.path`) e impede pai de outro `owner_id`.
    - Trigger `AFTER UPDATE OF path` (ou lógica coordenada na trigger) para recalcular `path` e `depth` de **toda a subárvore descendente** ao mover uma tag, validando que `max(descendant.depth) <= 5`.
    - Função auxiliar de leitura agregada `SECURITY INVOKER` (ou query otimizada) para contadores de rollup distintos por tag.
- **Requisitos de segurança:**
  - Cliente nunca envia `path` ou `depth`; banco é a autoridade absoluta.
  - Policy de `item_tags` validada garantindo que tanto `item_id` quanto `tag_id` pertencem a `auth.uid()`.
  - Cores das 6 tags validadas em enum estrito e mapeadas com contraste >= 4.5:1 (AA) + ícone/texto para não depender só de cor.
- **Critérios de aceite:**
  - Usuário cria tags até nível 5 (profundidade 0..5); tentativa de criar no nível 6 retorna erro claro e recuperável.
  - Mover tag filha para um pai que criaria ciclo ou ultrapassaria profundidade 5 é bloqueado no banco e na UI.
  - Abrir tag pai exibe itens dela e de todas as descendentes sem duplicar itens com múltiplas tags; alternar para "Somente esta tag" restringe à tag exata.
  - Excluir tag segue regra definida na Etapa 0 com confirmação explícita e sem apagar `items`.
- **Testes necessários:**
  - Unitário: construção da árvore em memória, validação de cores/nomes, cálculo de altura de subárvore.
  - Integração (Banco/RLS/Triggers): criar profundidade 5 (ok) e 6 (erro); tentar ciclo direto e indireto (erro); reparentar subárvore validando recálculo de `path`/`depth` nos netos; Usuário B tentando associar item seu à tag de A em `item_tags` (negado por RLS); contagem rollup com item tendo 2 tags na mesma subárvore (conta 1 vez).
  - E2E (Playwright): criar árvore pai/filho, associar a item, navegar por rollup vs exato, mover tag, excluir tag.
- **Condições objetivas para considerar a etapa concluída:**
  1. Todos os testes de trigger `ltree` (ciclo, profundidade 5/6, reparenting em cascata) e RLS cruzada passam.
  2. Acessibilidade por teclado na `TagTree` (navegação/expandir/recolher) verificada.
  3. `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` e `pnpm build` verdes.

---

### Etapa 4 — Busca Instantânea, Filtros Combinados e Benchmark de 10k Itens (MVP 2B)

- **Objetivos:**
  - Implementar busca instantânea case/accent-insensitive cobrindo `title`, `description`, `domain`, `prompt_content` e `tags.name`.
  - Integrar `SearchCommand` com debounce (`150–250ms`), `aria-live` para contagem, filtros combinados (tipo, favoritos, arquivo, tag) e paginação por cursor.
  - Validar performance real com carga sintética de 10.000 itens.
- **Casos de uso relacionados:** `UC-11`, `UC-03`.
- **Dependências:** Etapas 2 e 3 concluídas.
- **Módulos envolvidos:**
  - `src/features/search/*` (`schemas.ts`, `query.ts`, `actions.ts`).
  - `src/components/search/*` (`SearchCommand`, `FilterBar`, `SortSelect`).
  - `supabase/seeds/synthetic_10k.sql` (ou script de benchmark em `supabase/tests/` não executado em produção).
- **Alterações no banco:**
  - `0005_search_fts_and_indexes.sql`:
    - Função wrapper `public.immutable_unaccent(text)` (`IMMUTABLE STRICT`, `set search_path = public`).
    - Atualização de `items.search_document` (coluna gerada ou mantida por trigger) usando `immutable_unaccent` sobre `title`, `description`, `domain` e `prompt_content`.
    - Índice GIN em `items.search_document`, índices `pg_trgm` em `immutable_unaccent(title)`, `domain` e `immutable_unaccent(tags.name)` conforme plano de execução.
    - Refinamento de índices compostos para ordenações combinadas com filtros.
- **Requisitos de segurança:**
  - Zero concatenação SQL: consultas construídas com parâmetros vinculados; ordenação mapeada por whitelist estrita no Zod/servidor.
  - Busca executada exclusivamente sob sessão autenticada (`getUser()` + RLS).
  - Termo de busca com tamanho máximo validado (ex.: 120 caracteres) e caracteres especiais de `tsquery` sanitizados (`websearch_to_tsquery` / tokens escapados).
- **Critérios de aceite:**
  - Buscar sem acento encontra termo acentuado (e vice-versa) e ignora maiúsculas/minúsculas.
  - Busca encontra itens por trecho do título, descrição, domínio, conteúdo de prompt e nome de tag associada.
  - `SearchCommand` faz debounce entre 150–250 ms, anuncia resultados via `aria-live` e respeita paginação por cursor.
  - `EXPLAIN (ANALYZE, BUFFERS)` em dataset de 10.000 itens comprova uso de índices sem sequential scan custoso e tempo de execução compatível com a meta de <= 250 ms percebidos.
- **Testes necessários:**
  - Unitário: sanitização de termos de busca, parser de filtros e validação de ordenação.
  - Integração (Banco/RLS/Performance): busca acentuada/sem acento, busca por domínio e tag, isolamento A/B na busca, script de benchmark com 10.000 itens + registro dos tempos p95.
  - E2E (Playwright): digitação na busca, seleção via atalho de teclado, combinação com filtro de tag e paginação "carregar mais".
- **Condições objetivas para considerar a etapa concluída:**
  1. Relatório de `EXPLAIN ANALYZE` em 10.000 itens anexado/validado atendendo tempo de query < 100 ms no Postgres (para margem segura até 250 ms percebidos).
  2. 0 vazamentos entre usuários nos testes de busca.
  3. `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` e `pnpm build` passam.

---

### Etapa 5 — Importação Segura de Favoritos HTML (MVP 3)

- **Objetivos:**
  - Implementar pipeline server-side de parsing seguro de favoritos HTML (até 5 MB, sem renderizar DOM), prévia persistida em sessão temporária, detecção de duplicatas e gravação transacional em lote.
  - Entregar UI `ImportStepper` com 4 etapas acessíveis (seleção, prévia/duplicatas, confirmação, relatório final).
- **Casos de uso relacionados:** `UC-13`, `UC-14`, `UC-15`.
- **Dependências:** Etapas 2 e 3 concluídas (dependência recomendada da Etapa 4 pela normalização/índices consolidados).
- **Módulos envolvidos:**
  - `src/features/import/*` (`parser.ts`, `schemas.ts`, `preview-service.ts`, `confirm-service.ts`).
  - `src/app/api/import/preview/route.ts`, `src/app/api/import/confirm/route.ts` (ou Server Actions com limite de body verificado).
  - `src/app/(app)/importar/page.tsx`.
  - `src/components/import/*` (`ImportStepper`, `ImportDropzone`, `ImportPreviewTree`, `ImportDuplicatesTable`, `ImportResultSummary`).
  - `src/lib/security/rate-limit.ts`.
- **Alterações no banco:**
  - `0006_import_sessions_and_rpc.sql`:
    - Tabela `public.import_sessions` (`id`, `owner_id`, `status`, `parsed_tree jsonb`, `stats jsonb`, `expires_at timestamptz`, `created_at`) com `FORCE ROW LEVEL SECURITY`.
    - Tabela `public.rate_limit_events` (`id`, `owner_id`, `action`, `created_at`) com RLS e índice `(owner_id, action, created_at desc)`.
    - Função RPC `public.import_bookmarks_batch(p_session_id uuid, p_duplicate_decisions jsonb)` em modo **`SECURITY INVOKER`**, `set search_path = public`: verifica `auth.uid()`, valida sessão não expirada/não consumida, cria tags faltantes respeitando limite de profundidade 5, insere links em bulk e associa `item_tags` atomicamente na mesma transação.
- **Requisitos de segurança:**
  - Validação rígida de tamanho (<= 5 MB lidos do stream, não apenas confiando em header `Content-Length`), tipo `.html`/`text/html`, limite máximo de nós (ex.: 25.000) e profundidade de parser.
  - Parser trata entrada puramente como dados: descarta `<script>`, `<style>`, atributos de evento (`on*`), `javascript:`, `data:` e URLs inválidas.
  - Rate limit por usuário autenticado tanto no preview quanto na confirmação.
  - Checagem de origem (`Origin`) + sessão `getUser()` obrigatória nos Route Handlers.
  - Logs registram apenas `requestId`, `sessionId` e contagens agregadas (importados, pulados, rejeitados) — **nunca** URLs ou títulos importados.
- **Critérios de aceite:**
  - Importação de arquivo real (Chrome/Firefox/Safari) preserva 100% da hierarquia válida (até nível 5) como tags e associa os links corretamente.
  - Duplicatas são detectadas via `normalized_url` e exibidas para decisão (padrão: pular).
  - Falha forçada no meio do lote não deixa nenhuma tag ou item parcialmente gravado (atomicidade total).
  - Relatório final mostra contagens exatas de importados, duplicatas puladas e URLs/itens rejeitados com resumo acessível.
- **Testes necessários:**
  - Unitário: parser com HTML malformado (tags abertas estilo Netscape), payloads XSS (`<script>`, `onload=`, `javascript:alert(1)`), arquivo > 5 MB, árvore > 5 níveis e > 25.000 nós.
  - Integração (Banco/RPC): transacionalidade (rollback em erro no lote), isolamento de `import_sessions` entre Usuário A e B, sessão expirada rejeitada, rate limit excedido retorna 429.
  - E2E (Playwright): fluxo completo do `ImportStepper` com arquivo fixture válido + duplicatas + URL inválida.
- **Condições objetivas para considerar a etapa concluída:**
  1. Todos os testes adversariais do parser HTML e de rollback transacional passam.
  2. Nenhum conteúdo de URL ou título do arquivo importado aparece nos logs de execução do servidor.
  3. `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e` e `pnpm build` passam.

---

### Etapa 6 — Hardening, Acessibilidade, E2E Completo e Release de Produção (MVP Completo)

- **Objetivos:**
  - Executar revisão final de segurança (OWASP Top 10 / CSP / Auth / RLS), acessibilidade (WCAG 2.2 AA), observabilidade sem vazamento de dados e validação de deploy em produção.
- **Casos de uso relacionados:** Todos (`UC-01` a `UC-15`).
- **Dependências:** Etapas 0 a 5 concluídas.
- **Módulos envolvidos:** Todos os módulos do projeto + documentação operacional de deploy/rollback e scripts de auditoria.
- **Alterações no banco:** Nenhuma mudança estrutural prevista; apenas auditoria de `pg_policies`, revisão de `EXPLAIN ANALYZE` em ambiente staging/preview e confirmação de backups/retenção no plano Supabase.
- **Requisitos de segurança:**
  - Revisão completa do checklist de PR (`CLAUDE.md`) e tabela OWASP de `ARCHITECTURE.md` (A01–A10).
  - Source maps públicos desabilitados em produção (`productionBrowserSourceMaps: false`).
  - Conferência das URLs exatas de redirecionamento do Supabase Auth para `preview` e `production`.
  - `pnpm audit --prod` sem vulnerabilidades altas/críticas não mitigadas.
  - Verificação de que `SENTRY_DSN` (se habilitado) possui hook `beforeSend` redigindo URLs, tokens, cookies e conteúdo de prompts.
- **Critérios de aceite:**
  - Suíte E2E completa cobrindo todas as jornadas críticas (login, CRUD link/prompt, árvore de tags + rollup, busca, importação HTML, tema, responsividade).
  - Auditoria de acessibilidade (navegação completa por teclado, foco visível em Lime 2px, contraste AA, `aria-live`, `prefers-reduced-motion`) aprovada em 320px, 768px e desktop.
  - Deploy em Preview e Produção validado com checklist de release e plano de rollback documentado.
- **Testes necessários:**
  - E2E completo (`pnpm test:e2e`) incluindo verificações automatizadas de acessibilidade (ex.: `@axe-core/playwright`) e ausência de violações CSP no console do browser.
  - Teste de fumaça em Preview URL (Auth PKCE real, headers HTTP/CSP, fluxos principais).
  - Auditoria de segurança: `pnpm audit --prod`, scan de segredos no histórico/bundle e revisão de todas as policies RLS.
- **Condições objetivas para considerar a etapa concluída:**
  1. `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm test:e2e`, `pnpm build` e `pnpm audit --prod` passam sem bloqueios.
  2. Zero violações críticas/sérias de acessibilidade no Playwright/axe e zero violações de CSP em runtime.
  3. Todos os critérios da Fase 4 do `ROADMAP.md` verificados em Preview/Produção com plano de rollback validado.

---

## Parte 4 — Decisões Imediatas Antes de Iniciar a Etapa 0

Antes de escrever código na Etapa 0, recomenda-se confirmar rapidamente estas 4 decisões de produto/engenharia para eliminar retrabalho:
1. **Escopo de Link no MVP (`I-01`):** Remover "favicon/thumbnail manual e nota curta" do `PRD.md` (usando apenas título, URL, descrição e fallback de monograma/domínio no card) ou adicionar `short_note` no schema mantendo zero imagens remotas?
2. **Exclusão de Tag Pai:** Confirmar se excluir uma tag pai apaga a subárvore em cascata (mantendo itens) conforme `parent_id on delete cascade` em `ARCHITECTURE.md`, ou se promove os filhos / bloqueia enquanto houver filhos.
3. **Pastas > 5 níveis na Importação:** Confirmar se pastas além da profundidade 5 devem ser achatadas no nível 5 (preservando os links) ou rejeitadas na prévia.
4. **Provedor Auth inicial:** Confirmar se o MVP inicia apenas com **Magic Link** (ou Magic Link + GitHub/Google OAuth) e qual estratégia será usada para usuários A/B em CI/E2E local.

---

## Registro de decisão — Prompt 04 (Design System + Storybook)

- **Storybook:** adotado `storybook@11.0.7` com framework `@storybook/nextjs-vite` (compatível com Next 16 + Vite) como ambiente oficial de desenvolvimento/documentação/validação visual. Addons: `@storybook/addon-docs` e `@storybook/addon-a11y` (`test: "todo"`).
- **Foundations:** `src/app/globals.css` permanece como fonte de tokens (cores, radius, spacing, sombra, motion, tipografia). Tokens adicionados: escala `--space-*`, `--shadow-soft`, `--transition-*`.
- **Componentes base (`src/components/ui`):** Button (variantes `default/secondary/outline/ghost/destructive`), Input, Textarea, Label, Field, Select, Badge, Card, Dialog, DropdownMenu, Tooltip, Skeleton, Spinner, Alert, Container, EmptyState.
- **AppShell:** `UserMenu` recebeu `signOutAction` por prop e `AppShell` repassa prop; desacopla server action do componente cliente para composição/story.
- **Acessibilidade:** foco visível global (`:focus-visible`), labels/erro por `Field` (`aria-invalid`/`aria-describedby`), Dialog com trap de foco/Escape/restore focus, Dropdown com teclado/Escape, Tooltip com `role="tooltip"`, reduced-motion preservado.
- **Limite da etapa:** sem CRUD novo de Tags/Items; sem features novas; stories cobrem foundations e componentes estruturais/base.

