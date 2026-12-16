# Muvuca — Roteiro de Desenvolvimento com IA

## Regra geral

Para todas as etapas:

- Leia os documentos relevantes antes de alterar código.
- Não invente requisitos que não estejam documentados.
- Não altere decisões arquiteturais sem justificar.
- Trabalhe apenas na etapa solicitada.
- Não avance automaticamente para a próxima etapa.
- Preserve compatibilidade com `ARCHITECTURE.md`, `DESIGN.md`, `PRD.md` e `CASOS_DE_USO.md`.
- Priorize segurança, acessibilidade, manutenibilidade e simplicidade.
- Evite abstrações prematuras.
- Evite dependências desnecessárias.
- Todo código novo deve passar por lint, typecheck e testes aplicáveis.
- Revise o diff antes de considerar a etapa concluída.
- Atualize `docs/IMPLEMENTATION_PLAN.md` quando decisões técnicas relevantes forem tomadas.

---

# Checklist geral

## 00 — Preparação
- [ ] Repositório Git inicializado
    1. git init
    2. git status
    3. git add .
    4. git commit -m "Iniciando o projeto com os arquivos de contexto"
    5. git branch -M main
    > 6. Criar repositório no GitHub
    7. git remote add origin URL-DO-REPOSITORIO
    8. git push -u origin main
- [ ] Baseline da documentação commitada
- [ ] `CLAUDE.md` configurado para Claude Code
- [ ] `AGENTS.md` configurado para Codex
- [ ] Documentos do projeto revisados
- [ ] `IMPLEMENTATION_PLAN.md` criado

## 01 — Fundação
- [ ] Scaffold da aplicação
- [ ] TypeScript configurado
- [ ] Tailwind configurado
- [ ] Shadcn/ui configurado
- [ ] Geist configurada
- [ ] ESLint configurado
- [ ] Formatter configurado
- [ ] Testes configurados
- [ ] `.env.example` revisado
- [ ] Build funcionando

## 02 — Banco de dados
- [ ] Supabase configurado
- [ ] Schema inicial criado
- [ ] Tabela de usuários/perfis
- [ ] Tabela de itens
- [ ] Tabela de tags
- [ ] Relação Item ↔ Tag
- [ ] Hierarquia Tag ↔ Tag
- [ ] Preferências
- [ ] Constraints
- [ ] Índices
- [ ] Migrations versionadas

## 03 — Autenticação e segurança
- [ ] Supabase Auth
- [ ] Sessão SSR
- [ ] Rotas protegidas
- [ ] RLS deny-by-default
- [ ] Policies para Items
- [ ] Policies para Tags
- [ ] Policies para relações
- [ ] Validação de ownership
- [ ] Validação server-side
- [ ] Testes de isolamento entre usuários

## 04 — Fundação visual
- [ ] Tokens do `DESIGN.md`
- [ ] Tipografia
- [ ] Cores
- [ ] Espaçamento
- [ ] Radius
- [ ] Componentes básicos
- [ ] App Shell
- [ ] Sidebar/navegação
- [ ] Header
- [ ] Estados de loading
- [ ] Estados vazios
- [ ] Estados de erro
- [ ] Dark/light mode, se previsto

## 05 — Tags
- [ ] Criar tag
- [ ] Editar tag
- [ ] Excluir tag
- [ ] Cor
- [ ] Descrição
- [ ] Tags filhas
- [ ] Alterar parent
- [ ] Prevenção de ciclos
- [ ] Navegação hierárquica
- [ ] Testes

## 06 — Items
- [ ] Criar item
- [ ] Editar item
- [ ] Excluir item
- [ ] URL
- [ ] Título
- [ ] Descrição
- [ ] Tipo
- [ ] Metadados
- [ ] Associar múltiplas tags
- [ ] Remover tags
- [ ] Testes

## 07 — Galeria e navegação
- [ ] Galeria principal
- [ ] Cards
- [ ] Visualização por tag
- [ ] Rollup de tags filhas
- [ ] Breadcrumbs
- [ ] Navegação entre hierarquias
- [ ] Estados vazios
- [ ] Responsividade
- [ ] Acessibilidade

## 08 — Busca e organização
- [ ] Busca textual
- [ ] Filtro por tags
- [ ] Filtro por tipo
- [ ] Ordenação
- [ ] Combinação de filtros
- [ ] Estado na URL quando adequado
- [ ] Performance das queries
- [ ] UX para nenhum resultado

## 09 — Importação de favoritos
- [ ] Upload de HTML
- [ ] Parser local
- [ ] Leitura de pastas
- [ ] Conversão pasta → tag
- [ ] Preview
- [ ] Duplicatas
- [ ] Confirmação
- [ ] Importação transacional
- [ ] Relatório do resultado
- [ ] Proteção contra entradas maliciosas

## 10 — Prompts e conteúdo
- [ ] Item do tipo Prompt
- [ ] Visualização adequada
- [ ] Copy rápida
- [ ] Edição
- [ ] Tags
- [ ] Busca
- [ ] Organização
- [ ] Tratamento seguro de conteúdo

## 11 — Preferências
- [ ] Configurações de usuário
- [ ] Preferência visual
- [ ] Preferências persistidas
- [ ] Configurações de galeria
- [ ] Estados padrão
- [ ] Conta/logout

## 12 — Qualidade e hardening
- [ ] Testes unitários
- [ ] Testes de integração
- [ ] Testes E2E
- [ ] Testes RLS
- [ ] Lint
- [ ] Typecheck
- [ ] Build
- [ ] WCAG AA
- [ ] Navegação por teclado
- [ ] Performance
- [ ] Responsividade
- [ ] Error boundaries
- [ ] Segurança
- [ ] Secrets
- [ ] Dependências

## 13 — Produção
- [ ] Ambiente de produção
- [ ] Supabase produção
- [ ] Variáveis de ambiente
- [ ] Migrations
- [ ] Deploy
- [ ] Domínio
- [ ] Logs
- [ ] Monitoramento
- [ ] Backup
- [ ] Smoke tests
- [ ] Release MVP

---

# PROMPT 00 — Auditoria e plano técnico

```
Leia integralmente a documentação existente do Muvuca antes de fazer qualquer alteração.

Considere principalmente:

- `README.md`
- `PRD.md`
- `ARCHITECTURE.md`
- `DESIGN.md`
- `ROADMAP.md`
- `CASOS_DE_USO.md`
- diagramas Mermaid
- `CLAUDE.md`
- `AGENTS.md`, caso exista

Não implemente código nesta etapa.

Analise o projeto como um Principal Software Engineer.

Identifique:

1. dependências entre funcionalidades;
2. inconsistências entre documentos;
3. requisitos ambíguos;
4. decisões arquiteturais ainda ausentes;
5. riscos técnicos;
6. riscos de segurança;
7. possíveis gargalos;
8. dívida técnica que pode surgir das decisões atuais;
9. ordem correta de implementação;
10. relação entre casos de uso e componentes técnicos.

Mapeie os casos de uso para:

- módulos;
- páginas;
- componentes;
- serviços;
- banco de dados;
- migrations;
- políticas RLS;
- validações;
- testes.

Depois crie:

`docs/IMPLEMENTATION_PLAN.md`

O plano deve dividir o desenvolvimento em etapas incrementais.

Para cada etapa documente:

- objetivo;
- casos de uso relacionados;
- dependências;
- módulos envolvidos;
- alterações no banco;
- requisitos de segurança;
- critérios de aceite;
- testes necessários;
- condição objetiva para considerar a etapa concluída.

Commite as modificações quando terminar.
Não modifique nenhum outro arquivo.
```

---

# PROMPT 01 — Scaffold e fundação

```
Implemente exclusivamente a fundação técnica da aplicação Muvuca.

Antes de alterar código:

1. leia `ARCHITECTURE.md`;
2. leia `DESIGN.md`;
3. leia `PRD.md`;
4. leia a etapa correspondente em `docs/IMPLEMENTATION_PLAN.md`;
5. analise o estado atual do repositório.

Não implemente funcionalidades de negócio.

Configure a aplicação seguindo as decisões arquiteturais documentadas.

Inclua apenas o necessário para estabelecer a fundação:

- Next.js;
- TypeScript;
- Tailwind CSS;
- Shadcn/ui;
- Geist;
- estrutura de diretórios;
- aliases;
- lint;
- formatter;
- testes;
- variáveis de ambiente;
- integração base com Supabase, sem funcionalidades de domínio;
- scripts necessários para desenvolvimento e CI.

Não adicione bibliotecas sem necessidade comprovada.

Não crie abstrações para problemas que ainda não existem.

Ao finalizar:

- execute lint;
- execute typecheck;
- execute testes aplicáveis;
- execute build;
- revise o diff;
- confirme que nenhuma funcionalidade de negócio foi implementada acidentalmente.

Atualize `docs/IMPLEMENTATION_PLAN.md` somente se alguma decisão técnica relevante tiver sido tomada.

Configure também o Storybook como ambiente oficial de desenvolvimento e documentação dos componentes visuais do Muvuca.

Utilize o setup agentic oficial do Storybook seguindo as instruções geradas pelo próprio Storybook para este projeto.

Após o setup, configure o Storybook MCP para que Claude Code/Codex possa consultar componentes, documentação, stories e executar testes.

**Não crie ainda o Design System completo.**

Nesta etapa, garanta apenas:
- Storybook funcionando;
- integração com o framework atual;
- Tailwind e estilos globais disponíveis nas stories;
- fontes e providers necessários funcionando;
- addon MCP configurado;
- MCP registrado no agente;
- comando de desenvolvimento do Storybook;
- comando de build do Storybook;
- uma story mínima de validação;
- build do Storybook passando.

Commite as modificações quando terminar.
Não avance para a próxima etapa.
```

---

# PROMPT 02 — Modelo de dados

```
Implemente exclusivamente a primeira versão do modelo de dados do Muvuca.

Leia antes:

- `ARCHITECTURE.md`;
- `PRD.md`;
- `CASOS_DE_USO.md`;
- `docs/IMPLEMENTATION_PLAN.md`.

Analise os requisitos relacionados a:

- usuários;
- items;
- tags;
- tags hierárquicas;
- relação N:N entre items e tags;
- preferências.

Projete o schema visando:

- integridade;
- simplicidade;
- segurança;
- performance;
- evolução futura.

Implemente migrations versionadas.

Inclua:

- primary keys;
- foreign keys;
- unique constraints;
- check constraints;
- timestamps;
- índices;
- regras de exclusão adequadas.

Na hierarquia de tags, considere explicitamente prevenção de estados inválidos e ciclos.

Não implemente ainda interface, CRUD ou funcionalidades completas de autenticação.

Não faça mudanças irreversíveis sem necessidade.

Ao finalizar:

- revise todas as migrations;
- valide integridade referencial;
- valide índices;
- execute os testes aplicáveis;
- documente decisões relevantes no plano de implementação.

Commite as modificações quando terminar.
Não avance para a próxima etapa.
```
---

# PROMPT 03 — Autenticação, autorização e RLS

```
Implemente exclusivamente autenticação e autorização do Muvuca.

Leia:

- `ARCHITECTURE.md`;
- `PRD.md`;
- documentação de segurança existente;
- `docs/IMPLEMENTATION_PLAN.md`;
- migrations atuais.

Configure Supabase Auth seguindo as decisões do projeto.

Implemente:

- autenticação;
- persistência segura da sessão;
- autenticação SSR quando aplicável;
- proteção de rotas;
- logout;
- tratamento de sessão expirada.

Implemente Row Level Security seguindo princípio deny-by-default.

Um usuário nunca deve conseguir ler, criar, modificar, relacionar ou excluir dados pertencentes a outro usuário.

Crie políticas para todas as tabelas relevantes.

Não confie apenas em verificações feitas no frontend.

Inclua testes que comprovem:

- usuário A pode acessar seus próprios dados;
- usuário A não pode acessar dados do usuário B;
- usuário A não pode modificar dados do usuário B;
- relações N:N também respeitam ownership;
- acesso sem autenticação é rejeitado quando necessário.

Ao terminar, faça uma revisão específica de segurança.

Execute:

- testes;
- lint;
- typecheck;
- build.

Não implemente ainda Tags ou Items completos.
Commite as modificações quando terminar.
Não avance para a próxima etapa.
```

---

# PROMPT 04 — Fundação do Design System e Storybook

```
Implemente exclusivamente a fundação visual e estrutural da interface e estabeleça o Storybook como ambiente oficial de desenvolvimento, documentação e validação do Design System do Muvuca.

Leia integralmente:

* `DESIGN.md`;
* `ARCHITECTURE.md`;
* a etapa correspondente em `docs/IMPLEMENTATION_PLAN.md`.

Antes de criar ou modificar componentes, consulte o Storybook MCP para verificar:

* componentes já existentes;
* propriedades disponíveis;
* variantes;
* estados;
* exemplos de uso;
* documentação existente.

Não invente uma nova direção visual.

Não invente propriedades ou variantes para componentes existentes sem necessidade justificada.

Transforme as especificações de `DESIGN.md` em uma implementação reutilizável, consistente e documentada.

## Relação entre DESIGN.md e Storybook

Considere:

* `DESIGN.md` como a especificação e direção de design do projeto;
* Storybook como a documentação viva e executável do Design System implementado;
* Storybook MCP como a interface que o agente deve consultar para compreender e reutilizar corretamente esse sistema.

Caso exista conflito entre a implementação atual e `DESIGN.md`, investigue antes de modificar qualquer decisão relevante.

---

## Foundations

Implemente e documente os fundamentos necessários do Design System.

Configure:

* design tokens;
* tipografia;
* cores;
* espaçamentos;
* borders;
* radius;
* sombras;
* ícones, quando aplicável;
* estados de interação;
* focus states;
* motion e transições, quando especificados.

Evite valores arbitrários espalhados pelos componentes quando o valor deveria fazer parte dos tokens do sistema.

Sempre que adequado, represente essas foundations também no Storybook.

---

## Componentes

Implemente apenas os componentes fundamentais necessários para estabelecer a interface da aplicação.

Inclua, quando previstos em `DESIGN.md`:

* App Shell;
* navegação principal;
* sidebar;
* header;
* containers;
* buttons;
* inputs;
* textareas;
* selects;
* dialogs;
* dropdowns;
* tooltips;
* cards básicos;
* badges;
* loading states;
* empty states;
* error states;
* componentes estruturais compartilhados.

Não implemente ainda CRUD completo de Tags ou Items.

Não crie componentes específicos de funcionalidades futuras sem necessidade nesta etapa.

---

## Storybook

Todo componente reutilizável criado nesta etapa deve possuir uma Story correspondente.

Para cada componente:

1. implemente o componente;
2. crie ou atualize sua Story;
3. documente suas principais propriedades;
4. documente variantes;
5. represente estados importantes;
6. represente estados de interação quando relevante;
7. represente edge cases visuais relevantes;
8. documente exemplos reais de utilização;
9. adicione testes de interação quando aplicável;
10. valide acessibilidade quando aplicável.

As Stories devem representar estados reais e úteis do componente, não apenas demonstrações artificiais.

Evite criar dezenas de stories redundantes quando controles, args ou composição permitirem documentar o comportamento de maneira mais clara.

---

## Regra de reutilização

Antes de implementar um componente novo:

1. consulte o Storybook MCP;
2. verifique se já existe componente que resolva o problema;
3. prefira composição ou extensão de componentes existentes;
4. evite duplicar componentes com diferenças apenas cosméticas;
5. não invente APIs que conflitem com os padrões já estabelecidos.

Quando um componente existente precisar evoluir para suportar um caso válido, atualize também:

* sua API;
* sua Story;
* sua documentação;
* seus testes.

---

## Acessibilidade

Garanta desde já no mínimo WCAG AA.

Revise especialmente:

* contraste;
* navegação por teclado;
* focus visível;
* ordem de foco;
* labels;
* HTML semântico;
* headings;
* roles;
* atributos ARIA somente quando necessários;
* dialogs;
* menus;
* inputs;
* estados disabled;
* estados de erro;
* reduced motion quando aplicável.

A acessibilidade deve fazer parte do componente, e não ser adicionada posteriormente como correção.

---

## Responsividade

Os componentes estruturais devem funcionar adequadamente nos breakpoints definidos pelo projeto.

Evite implementar versões desktop e mobile completamente independentes quando a mesma estrutura puder responder de maneira adaptativa.

Teste pelo menos:

* viewport pequeno;
* viewport intermediário;
* desktop;
* conteúdos curtos;
* conteúdos longos;
* overflow.

---

## Critérios para considerar esta etapa concluída

Ao terminar:

1. consulte novamente `DESIGN.md`;
2. compare a implementação com as especificações;
3. consulte o Storybook MCP e valide que os componentes criados estão corretamente expostos;
4. revise consistência entre componentes;
5. revise responsividade;
6. revise acessibilidade;
7. revise estados de interação;
8. execute os testes das Stories;
9. execute testes de acessibilidade disponíveis;
10. execute lint;
11. execute typecheck;
12. execute a suíte de testes aplicável;
13. execute o build da aplicação;
14. execute o build do Storybook;
15. revise o diff completo.

Não considere a etapa concluída caso existam:

* componentes reutilizáveis sem Story;
* erros de acessibilidade relevantes;
* inconsistências conhecidas com `DESIGN.md`;
* duplicação evidente de componentes;
* erros de lint;
* erros de TypeScript;
* testes falhando;
* build da aplicação falhando;
* build do Storybook falhando.

Atualize `docs/IMPLEMENTATION_PLAN.md` caso decisões relevantes sobre o Design System tenham sido tomadas.

Não implemente funcionalidades pertencentes às próximas etapas.
Commite as modificações quando terminar.
Não avance para a próxima etapa.
```


---

# PROMPT 05 — CRUD de Tags

```
Implemente exclusivamente o domínio de Tags.

Leia:

- casos de uso relacionados a Tags;
- `PRD.md`;
- `ARCHITECTURE.md`;
- `DESIGN.md`;
- `IMPLEMENTATION_PLAN.md`.

Implemente verticalmente:

- criação;
- visualização;
- edição;
- exclusão;
- cor;
- descrição;
- tag pai;
- tags filhas.

A estrutura deve permitir hierarquias como:

Skills
→ Design
→ Dev

Lista de desejos
→ Escritório
→ Eletrônicos

Implemente validações para impedir:

- uma tag ser filha dela própria;
- ciclos indiretos;
- relações inválidas;
- alteração de tags pertencentes a outro usuário.

Considere cuidadosamente o comportamento ao excluir uma tag pai.

Não invente comportamento: siga a especificação ou escolha a solução mais conservadora e documente-a.

Inclua:

- backend;
- persistência;
- interface;
- validação;
- estados de erro;
- estados vazios;
- testes.

Ao terminar, valide o fluxo completo como usuário.

Não implemente Items ainda.
Commite as modificações quando terminar.
Não avance para a próxima etapa.
```

---

# PROMPT 06 — CRUD de Items

```
Implemente exclusivamente o domínio principal de Items.

Leia primeiro os casos de uso relacionados.

Implemente o fluxo vertical completo:

- criar;
- visualizar;
- editar;
- excluir;
- associar tags;
- remover tags.

Considere os campos especificados no projeto, incluindo quando aplicável:

- título;
- URL;
- descrição;
- tipo;
- conteúdo;
- metadados.

Um Item pode possuir múltiplas Tags.

Garanta atomicidade e integridade na relação Item ↔ Tag.

Todo acesso deve respeitar RLS e ownership.

Use validação server-side para todos os dados relevantes.

A interface deve seguir `DESIGN.md`.

Inclua testes do fluxo completo.

Não implemente ainda busca avançada, importação ou IA.

Ao finalizar:

- execute testes;
- lint;
- typecheck;
- build;
- revise o diff;
- valide CRUD + associações de Tags.

Commite as modificações quando terminar.
Não avance.
```

---

# PROMPT 07 — Galeria, Tag Rollup e navegação

```
Implemente a experiência central de navegação do Muvuca.

O objetivo desta etapa é permitir que o usuário navegue pela própria biblioteca de forma clara e eficiente.

Implemente:

- galeria principal;
- cards de Items;
- visualização por Tag;
- navegação entre Tags pai e filhas;
- breadcrumbs quando adequados;
- Tag Rollup.

Tag Rollup significa que uma Tag pai pode representar também o conteúdo organizado em suas Tags descendentes, seguindo as regras descritas na documentação.

Analise cuidadosamente:

- performance das consultas;
- deduplicação de Items;
- comportamento quando um Item pertence a múltiplas Tags;
- hierarquias profundas;
- empty states.

A experiência visual deve seguir rigorosamente `DESIGN.md`.

Garanta:

- responsividade;
- teclado;
- focus;
- leitura por tecnologias assistivas;
- loading states;
- estados de erro.

Não implemente ainda importação.

Ao terminar, teste hierarquias reais com múltiplos níveis.
Commite as modificações quando terminar.
Não avance.
```

---

# PROMPT 08 — Busca, filtros e ordenação

```
Implemente exclusivamente mecanismos de descoberta e organização.

Adicione:

- busca textual;
- filtro por Tag;
- filtro por tipo quando aplicável;
- ordenação;
- combinação entre filtros.

A busca deve ser simples e previsível.

Não adicione infraestrutura de busca externa sem necessidade comprovada.

Avalie primeiro se PostgreSQL/Supabase atende ao MVP.

Analise:

- índices necessários;
- quantidade de queries;
- paginação;
- performance;
- comportamento com Tag Rollup.

Quando fizer sentido, reflita estado de busca/filtros na URL para permitir navegação previsível.

Implemente estados para:

- carregando;
- nenhum resultado;
- erro;
- filtros ativos.

Inclua testes.
Commite as modificações quando terminar.
Não avance.
```

---

# PROMPT 09 — Importação de favoritos

```
Implemente exclusivamente o fluxo de importação dos favoritos do navegador.

Leia os casos de uso correspondentes antes de modificar código.

O usuário deve conseguir importar um arquivo HTML de bookmarks preservando a estrutura original de pastas por meio da hierarquia de Tags.

Fluxo esperado:

1. selecionar arquivo;
2. validar;
3. fazer parsing;
4. mostrar preview;
5. converter pastas em Tags;
6. identificar links;
7. detectar possíveis duplicatas;
8. permitir revisão;
9. confirmar;
10. persistir.

Faça o parsing de maneira segura.

Não execute HTML enviado.

Não confie em conteúdo do arquivo.

Não faça fetching automático de todas as URLs no backend nesta etapa.

Considere limites de:

- tamanho;
- quantidade de bookmarks;
- profundidade de pastas.

A persistência final deve ser transacional sempre que apropriado.

Mostre ao usuário um resultado com quantidade de:

- Items importados;
- Tags criadas;
- duplicatas;
- erros ignorados.

Inclua testes com arquivos válidos, inválidos e malformados.
Commite as modificações quando terminar.
Não avance.
```

---

# PROMPT 10 — Items do tipo Prompt

```
Implemente e refine o suporte a conteúdo do tipo Prompt.

Leia os requisitos existentes antes de alterar o modelo.

Não transforme o Muvuca em um editor de documentos complexo.

O objetivo é permitir armazenar, encontrar, visualizar, copiar e editar prompts com ótima experiência.

Implemente quando previsto:

- conteúdo textual;
- título;
- descrição;
- tags;
- copiar conteúdo;
- edição;
- visualização apropriada;
- busca.

Evite renderizar conteúdo não confiável como HTML.

Garanta boa experiência para textos longos.

Preserve compatibilidade com o modelo existente de Items.

Inclua testes.
Commite as modificações quando terminar.
Não avance.
```

---

# PROMPT 11 — Preferências e configuração

```
Implemente exclusivamente preferências do usuário previstas no escopo.

Leia `PRD.md` e os casos de uso relacionados.

Inclua apenas configurações realmente documentadas.

Quando previsto, implemente:

- aparência;
- visualização padrão;
- preferências de galeria;
- comportamento de navegação;
- conta;
- logout.

Preferências persistentes devem pertencer ao usuário autenticado e respeitar RLS.

Não crie uma tela de configurações cheia de opções especulativas.

Siga `DESIGN.md`.

Inclua estados padrão adequados para usuários novos.

Teste persistência entre sessões.

Não avance.
```

---

# PROMPT 12 — QA, acessibilidade e hardening

```
Não implemente novas funcionalidades.

Faça uma auditoria completa do MVP atual.

Revise sistematicamente:

## Funcional
- CRUD de Tags;
- hierarquia;
- CRUD de Items;
- associações;
- galeria;
- Tag Rollup;
- busca;
- filtros;
- importação;
- preferências.

## Segurança
- autenticação;
- autorização;
- RLS;
- validação;
- ownership;
- inputs;
- uploads;
- XSS;
- SSRF;
- CSRF quando aplicável;
- secrets;
- logs;
- mensagens de erro.

## Qualidade
- TypeScript;
- lint;
- dead code;
- duplicação;
- abstrações;
- dependências;
- queries;
- migrations.

## UX
- loading;
- erro;
- vazio;
- sucesso;
- feedback;
- teclado;
- responsividade.

## Acessibilidade
Garanta no mínimo WCAG AA.

Revise:

- contraste;
- focus;
- labels;
- teclado;
- semântica;
- headings;
- dialogs;
- aria quando necessário;
- reduced motion.

Execute toda a suíte:

- unit;
- integration;
- E2E;
- lint;
- typecheck;
- production build.

Corrija os problemas encontrados nesta auditoria.

Não adicione features novas.

Produza ao final um relatório curto contendo:

- problemas encontrados;
- problemas corrigidos;
- riscos restantes;
- itens recomendados para pós-MVP.

Commite as modificações quando terminar.
```

---

# PROMPT 13 — Preparação para produção

```
Prepare o Muvuca para o primeiro deploy de produção.

Não adicione funcionalidades.

Revise:

- variáveis de ambiente;
- secrets;
- migrations;
- banco de produção;
- políticas RLS;
- configuração de autenticação;
- URLs;
- callbacks;
- headers;
- cache;
- build;
- logs;
- tratamento de erro.

Garanta que nenhum secret esteja versionado.

Verifique se `.env.example` contém somente nomes e exemplos seguros.

Configure o ambiente de produção conforme a arquitetura documentada.

Execute migrations de forma controlada.

Faça o deploy.

Depois execute smoke tests dos principais fluxos:

1. autenticação;
2. criar Tag;
3. criar Tag filha;
4. criar Item;
5. associar múltiplas Tags;
6. editar Item;
7. buscar;
8. navegar via Tag Rollup;
9. importar favoritos;
10. excluir dados;
11. logout.

Registre qualquer diferença entre ambiente local e produção.

Atualize a documentação necessária.

Não considere o MVP lançado caso exista falha crítica de:

- segurança;
- perda de dados;
- autenticação;
- autorização;
- migration;
- fluxo principal.

Commite as modificações quando terminar.
```

---

# PROMPT DE CONTINUAÇÃO — Entre uma etapa e outra

> Opcional demais. Eu só rodo esse tipo de prompt em tarefas pequenas. No Muvuca eu **precisei demais** economizar tokens, então não rodei nenhuma vez. 🫠


```
Use este prompt antes de iniciar qualquer nova etapa:

Revise o estado atual do projeto antes de iniciar a próxima etapa.

Leia:

- `docs/IMPLEMENTATION_PLAN.md`;
- os documentos relacionados à próxima etapa;
- o código implementado até agora;
- os testes existentes.

Verifique se a etapa anterior realmente atende aos critérios de conclusão definidos.

Execute os testes necessários.

Se houver regressões, inconsistências ou dívida técnica que impeça a próxima etapa, corrija-as primeiro.

Depois apresente um plano curto para implementar exclusivamente a próxima etapa.

Não implemente funcionalidades pertencentes a etapas posteriores.
```

---

# PROMPT DE REVISÃO DE ETAPA

> Opcional também, mesma coisa do de cima.

```
Use após qualquer implementação significativa:

Faça uma revisão crítica do diff produzido nesta etapa.

Não altere código inicialmente.

Analise como um Staff/Principal Engineer.

Procure especificamente:

- bugs;
- edge cases;
- regressões;
- falhas de segurança;
- violações de RLS;
- problemas de ownership;
- falta de validação;
- queries ineficientes;
- race conditions;
- inconsistências de estado;
- código duplicado;
- abstrações prematuras;
- dependências desnecessárias;
- violações de `ARCHITECTURE.md`;
- violações de `DESIGN.md`;
- problemas de acessibilidade;
- testes ausentes.

Classifique os achados por:

- crítico;
- alto;
- médio;
- baixo.

Depois corrija os problemas críticos e altos encontrados.

Para problemas médios e baixos, corrija quando a alteração for segura e pequena; caso contrário, registre no `IMPLEMENTATION_PLAN.md`.

Execute novamente:

- testes;
- lint;
- typecheck;
- build.

Somente considere a etapa concluída quando não houver problemas críticos ou altos conhecidos.
```