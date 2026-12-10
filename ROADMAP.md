# Roadmap — Muvuca

## Princípios de entrega

Entregar fatias verticais, cada uma segura, testável e utilizável. Uma fase só avança quando os critérios de aceite e a revisão de segurança forem atendidos. Evitar “polimento” que não habilite uma jornada central.

## Fase 0 — Fundação segura

- Criar Next.js, TypeScript estrito, pnpm, Tailwind 4, shadcn/ui e fontes Geist.
- Configurar ambientes development/preview/production, Supabase Auth e GitHub.
- Criar migrations iniciais, extensões, constraints, RLS deny-by-default e testes de isolamento A/B.
- Configurar headers, CSP, middleware de sessão, lint, formatter, testes e GitHub Actions.
- Adicionar `.gitignore`, secret scanning, proteção de branch e atualizações de dependência automatizadas.

**Aceite:** build e CI passam; uma requisição sem sessão é negada; usuário A não lê/altera dados do B; nenhum segredo chega ao bundle do browser.

## Fase 1 — Biblioteca essencial (MVP 1)

- App shell, tema claro/escuro e navegação responsiva conforme DESIGN.md.
- CRUD de links e prompts com schemas Zod, constraints e feedback completo.
- Galeria de cards, favoritos, arquivo, paginação por cursor e estados vazio/loading/erro/sucesso.
- Testes de actions e fluxos essenciais de criação/edição/remoção.

**Aceite:** pessoa autenticada cria, encontra, edita, arquiva e exclui somente seus próprios itens em desktop e mobile.

## Fase 2 — Organização e descoberta (MVP 2)

- CRUD de árvore de tags com nome, cor, descrição, limites de profundidade e proteção contra ciclos.
- Rollup de descendentes, associação múltipla item–tag e contadores.
- Busca instantânea com Postgres FTS, filtros e classificação.
- Avaliar planos de execução e índices com dados de carga sintética.

**Aceite:** tags filhas retornam o conjunto correto sem vazamento; busca funciona em biblioteca de 10 mil itens dentro da meta percebida; navegação permanece simples.

## Fase 3 — Importação de favoritos (MVP 3)

- Parser seguro server-side para HTML de favoritos com limites de arquivo/nós/profundidade.
- Prévia, detecção de duplicatas, confirmação e gravação transacional.
- Resultado acessível com contagens de importados, ignorados e rejeitados.
- Rate limit e testes com HTML malformado, URLs inválidas e árvore profunda.

**Aceite:** estrutura válida de pastas é preservada como tags; importação não executa/renderiza conteúdo do arquivo nem deixa dados parciais em erro.

## Fase 4 — Preparação de produção (MVP completo)

- Testes end-to-end dos caminhos críticos, auditoria de dependências e teste de headers/CSP.
- Revisão OWASP, logs redigidos com request ID e monitoramento de erros sem payloads sensíveis.
- Deploy preview, checklist de produção, domínio e URLs de redirecionamento Auth exatas.
- Validação manual de acessibilidade, responsividade e recuperação de falhas.

**Aceite:** checklist de release assinado, métricas de erro configuradas, rollback documentado e custo operacional revisado.

## Pós-MVP — V1 (somente após uso real)

1. PWA instalável e experiência mobile offline leve.
2. Exportação portável de itens e tags.
3. Extração opcional e segura de metadados, somente com worker isolado e controles SSRF completos.
4. Extensão de navegador.
5. Compartilhamento, caso a privacidade, modelo de autorização e custo sejam redesenhados para esse novo domínio.

## O que não entra no V1 sem nova decisão

IA, colaboração em tempo real, anexos, editor de documentos, pagamentos, automações e scraping em massa. Cada um muda custo, ameaça e complexidade do produto.
