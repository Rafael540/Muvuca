# PRD — Muvuca

## Visão

Muvuca é a casa visual dos recursos que uma pessoa quer lembrar e reutilizar: links, páginas e prompts. A experiência deve parecer uma galeria pessoal organizada, não uma ferramenta de notas que exige manutenção constante.

## Problema

Favoritos do navegador preservam pastas, mas são difíceis de explorar. Notion e Obsidian são flexíveis demais para a tarefa de guardar referências rápidas. Resultado: links salvos somem, prompts se perdem e listas de desejo ficam espalhadas.

## Público e necessidade

Pessoas individuais que colecionam referências digitais, principalmente criadores, designers e desenvolvedores. Elas precisam salvar algo em segundos e reencontrar depois por busca, tag ou exploração visual, em desktop e celular.

## Objetivos do MVP

1. Criar uma conta e acessar somente a própria biblioteca.
2. Criar, editar, arquivar e remover links e prompts.
3. Organizar itens com tags hierárquicas, nome, cor e descrição.
4. Importar favoritos HTML do navegador, preservando a árvore de pastas como tags.
5. Pesquisar instantaneamente e classificar a galeria.
6. Usar o produto com conforto em tema claro ou escuro e em tela pequena.

## Fora do escopo do MVP

- Colaboração, equipes, compartilhamento público e permissões entre usuários.
- Editor de documentos, anexos, web clipper/extensão e sincronização bidirecional com navegador.
- Captura automática de screenshots, scraping, resumo por IA, prévia remota de URL, favicon/thumbnail manual e nota curta separada.
- App nativo, notificações, pagamentos e API pública.

## Requisitos funcionais

### Itens

- Um item é `link` ou `prompt`.
- Link tem URL obrigatória HTTPS/HTTP válida e título obrigatório; descrição é opcional, e o card visual utiliza monograma/domínio como fallback.
- Prompt tem título obrigatório e conteúdo obrigatório de até 50.000 caracteres (para proteção de desempenho e FTS); URL é proibida nessa modalidade.
- Itens podem ter várias tags, ser favoritados, arquivados e ordenados por recente, título ou atualização.
- Itens arquivados não aparecem na galeria principal, na busca padrão nem nos contadores ativos de tags, ficando acessíveis no filtro/visão de Arquivados.

### Tags e rollup

- Uma tag pertence a uma única pessoa e tem, no máximo, um pai.
- A árvore suporta profundidade máxima de 5 no MVP para preservar a encontrabilidade.
- Ao abrir uma tag, o rollup mostra itens da tag e de todos os descendentes; filtros podem restringir à tag exata.
- Não é permitido criar ciclos, apontar para tag de outra pessoa nem ultrapassar a profundidade máxima de 5; mover uma tag valida que a subárvore inteira permanece sem ciclos e dentro da profundidade máxima 5.
- Excluir uma tag pai remove sua subárvore de tags mediante confirmação explícita, preservando os itens (apenas desassociando-os das tags removidas).
- Uma tag possui nome, cor em lista permitida e descrição opcional.

### Importação

- Aceitar somente arquivo HTML de favoritos exportado pelo navegador, limite de 5 MB e processamento no servidor.
- Analisar sem renderizar HTML: ignorar scripts, atributos não necessários e URLs inválidas.
- Criar uma sessão de importação, prévia e confirmação explícita antes de gravar.
- Pastas se tornam tags; favoritos se tornam links associados à tag-pasta. Pastas em profundidade superior a 5 são achatadas no nível 5, com aviso na prévia.
- Duplicatas usam normalização canônica de URL e são exibidas na prévia para decisão do usuário, com opção de pular (padrão) ou associar as novas tags ao item existente.
- A importação é transacional por lote: falha não deixa uma árvore parcialmente criada.

### Busca e experiência

- Busca por título, descrição, domínio, conteúdo de prompt e nome de tag, com debounce de 150–250 ms.
- Resultados sempre ficam dentro da identidade autenticada; busca é case/accent-insensitive e paginada.
- A galeria principal, a busca padrão e os contadores ativos de tags exibem apenas itens não arquivados; itens arquivados ficam acessíveis pelo filtro/visão de Arquivados.
- Galeria responsiva de cards, com navegação lateral de tags no desktop e drawer no mobile.
- Estados explícitos: vazio instrutivo, skeleton de carregamento, erro recuperável e confirmação de sucesso acessível.

## Requisitos não funcionais

- Ações comuns devem responder em até 300 ms no p95 sem incluir rede externa; busca em até 250 ms percebidos para bibliotecas de até 10 mil itens.
- WCAG 2.2 AA: navegação por teclado, foco visível, contraste e semântica.
- Privacidade: nenhuma biblioteca de uma pessoa pode ser lida ou alterada por outra.
- Observabilidade sem conteúdo de itens, URLs completas, cookies, tokens ou dados de prompts nos logs.

## Métricas de sucesso

- Usuário autenticado conclui primeiro salvamento em menos de 60 segundos.
- Importação preserva 100% da hierarquia válida e reporta claramente itens rejeitados/duplicados.
- 0 violações de isolamento identificadas em testes de RLS.
- Taxa de sucesso de criação/edição acima de 99% em ambiente de produção.

## Riscos e decisões

- Uma taxonomia ilimitada vira labirinto: limite de profundidade e rollup tornam a estrutura compreensível.
- Busca full-text pode exigir evolução de índice conforme volume: começar com Postgres FTS e índices adequados; não introduzir serviço externo antes de haver evidência.
- Obter metadados de URLs é atrativo, mas abre SSRF, custos e resultados inconsistentes: adiado para depois do MVP.

## Futuro (após validar o MVP)

Aplicativo PWA instalável e offline leve; captura de metadados via worker com allow/deny list e proteção SSRF; extensão de navegador; exportação; coleções compartilhadas e colaboração, cada qual com nova revisão de segurança e privacidade.
