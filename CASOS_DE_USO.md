`#` Muvuca — Casos de Uso

**Documento:** `CASOS_DE_USO.md`  
**Produto:** Muvuca  
**Versão:** 1.0  
**Escopo:** MVP  
**Status:** Especificação inicial

---

## 1. Visão geral

O Muvuca é uma biblioteca pessoal com interface de dashboard para centralizar, organizar e recuperar links, páginas favoritas e prompts em um único ambiente. A proposta é oferecer uma experiência visual simples e elegante, reduzindo a fragmentação entre favoritos do navegador, Notion e ferramentas semelhantes.

O MVP prioriza:

- Cadastro e autenticação de usuários.
- Biblioteca pessoal de itens (links, páginas e prompts).
- Organização flexível por tags, incluindo hierarquia, cor e descrição.
- Importação de favoritos do navegador a partir de arquivo HTML, preservando a estrutura de pastas quando possível.
- Pesquisa instantânea, filtros e ordenação.
- Tema claro e escuro.
- Experiência responsiva na interface web. Uma experiência mobile mais completa poderá evoluir em etapa futura.

### 1.1 Atores

| Ator | Descrição |
|---|---|
| **Visitante** | Pessoa que ainda não possui sessão autenticada e pode acessar os fluxos públicos de autenticação. |
| **Usuário autenticado** | Pessoa que utiliza sua biblioteca pessoal para cadastrar, organizar, pesquisar, importar e administrar seus itens. |
| **Provedor de autenticação** | Serviço externo Supabase Auth, responsável por autenticar usuários e administrar sessões. |
| **Banco de dados** | Supabase PostgreSQL, responsável por persistir os dados e aplicar as políticas de acesso (RLS). |
| **Navegador** | Ambiente que apresenta a aplicação e permite selecionar o arquivo de favoritos para importação. |

> Supabase Auth, PostgreSQL e navegador são sistemas externos/de suporte, não atores humanos. São listados para explicitar as interações técnicas relevantes.

### 1.2 Objetos de domínio

| Objeto | Descrição |
|---|---|
| **Usuário** | Identidade proprietária dos dados da biblioteca. |
| **Item** | Registro central da biblioteca, identificado por tipo. |
| **Link** | Item que contém um endereço web e seus metadados. |
| **Página favorita** | Página web salva pelo usuário para acesso posterior; pode ser representada como um item do tipo link com metadados próprios. |
| **Prompt** | Texto reutilizável salvo pelo usuário, com título e conteúdo. |
| **Tag** | Marcador usado para classificar itens, com nome, cor e descrição. |
| **Hierarquia de tags** | Relação pai-filho entre tags, permitindo agrupamentos e roll-up hierárquico. |
| **Associação Item–Tag** | Relação que vincula um ou mais itens a tags. |
| **Pasta importada** | Agrupamento de origem presente no arquivo de favoritos; sua estrutura deve ser preservada durante a importação, conforme os dados disponíveis. |
| **Lote de importação** | Registro lógico de uma operação de importação, útil para apresentar resultado e erros. |
| **Preferência de interface** | Configuração do usuário, como tema claro ou escuro. |
| **Sessão** | Estado de autenticação mantido pelo provedor de autenticação. |

### 1.3 Regras gerais

1. Os dados da biblioteca pertencem ao usuário autenticado.
2. Um usuário não pode consultar, alterar ou excluir dados pertencentes a outro usuário.
3. As políticas de Row Level Security (RLS) devem reforçar o isolamento de dados no banco.
4. Um item pode estar associado a várias tags.
5. Tags podem possuir uma tag pai, formando uma hierarquia; a aplicação deve impedir ciclos e relações inválidas.
6. A pesquisa deve considerar os campos textuais relevantes dos itens e retornar resultados de forma rápida.
7. A importação deve validar o arquivo antes de persistir os registros e informar sucessos e falhas.
8. Estados de carregamento, vazio, erro e sucesso devem ser apresentados de forma clara.
9. O MVP não contempla colaboração, compartilhamento público, sincronização automática com navegadores ou aplicativo mobile nativo.

---

## 2. Casos de uso

### CU001 — Criar conta

**Objetivo:** Permitir que um visitante crie uma conta para utilizar o Muvuca.

**Ator principal:** Visitante.  
**Atores secundários:** Supabase Auth.  
**Objetos envolvidos:** Usuário, Sessão.

**Pré-condições:**
- O visitante não está autenticado.
- A aplicação está disponível.

**Fluxo principal:**
1. O visitante acessa a tela de cadastro.
2. O sistema apresenta os campos necessários para criação da conta.
3. O visitante informa os dados solicitados.
4. O sistema valida os campos e verifica os requisitos de cadastro.
5. O sistema encaminha a solicitação ao provedor de autenticação.
6. O provedor confirma a criação da identidade.
7. O sistema apresenta a confirmação e, conforme a configuração de autenticação, inicia uma sessão ou solicita a confirmação do e-mail.
8. O usuário é encaminhado ao ambiente autenticado quando a conta estiver apta a acessar a aplicação.

**Fluxos alternativos e exceções:**
- 4a. Existem campos inválidos ou obrigatórios ausentes: o sistema informa os erros e solicita correção.
- 5a. O e-mail já está cadastrado: o sistema informa que não foi possível criar a conta e orienta o usuário a entrar ou recuperar o acesso.
- 6a. O provedor está indisponível: o sistema apresenta uma mensagem de erro e permite nova tentativa.

**Pós-condições:**
- Uma identidade de usuário é criada no provedor de autenticação.
- O usuário pode acessar o Muvuca após cumprir as exigências de autenticação configuradas.

---

### CU002 — Entrar na conta

**Objetivo:** Autenticar um usuário e permitir acesso à sua biblioteca.

**Ator principal:** Visitante ou usuário não autenticado.  
**Atores secundários:** Supabase Auth.  
**Objetos envolvidos:** Usuário, Sessão.

**Pré-condições:**
- O usuário possui uma conta cadastrada.
- Não existe sessão autenticada ativa no contexto atual.

**Fluxo principal:**
1. O usuário acessa a tela de login.
2. O sistema apresenta os campos de autenticação.
3. O usuário informa suas credenciais.
4. O sistema valida o preenchimento.
5. O sistema solicita a autenticação ao Supabase Auth.
6. O provedor valida as credenciais e retorna o resultado.
7. O sistema estabelece o estado autenticado.
8. O usuário é direcionado ao dashboard.

**Fluxos alternativos e exceções:**
- 4a. Dados obrigatórios ausentes: o sistema solicita o preenchimento.
- 6a. Credenciais inválidas: o sistema informa que a autenticação falhou sem revelar detalhes sensíveis.
- 6b. Conta exige confirmação ou outra etapa: o sistema apresenta a orientação correspondente.
- 6c. Serviço indisponível: o sistema informa a falha e permite nova tentativa.

**Pós-condições:**
- Uma sessão válida está ativa.
- O usuário pode acessar somente os dados autorizados para sua identidade.

---

### CU003 — Encerrar sessão

**Objetivo:** Permitir que o usuário encerre sua sessão no Muvuca.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Supabase Auth.  
**Objetos envolvidos:** Sessão.

**Pré-condições:**
- O usuário está autenticado.

**Fluxo principal:**
1. O usuário aciona a opção de sair.
2. O sistema solicita o encerramento da sessão ao provedor.
3. O provedor invalida ou encerra a sessão conforme seu mecanismo.
4. O sistema remove o estado autenticado da interface.
5. O usuário é redirecionado para uma tela pública.

**Fluxos alternativos e exceções:**
- 3a. O serviço de autenticação apresenta falha: o sistema não deve declarar o encerramento como confirmado; deve tratar o erro e impedir que a interface continue exibindo dados privados sem uma sessão válida.

**Pós-condições:**
- A sessão deixa de estar disponível para uso na aplicação.
- As rotas privadas exigem nova autenticação.

---

### CU004 — Visualizar dashboard e biblioteca

**Objetivo:** Exibir a biblioteca pessoal e seus recursos de navegação.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Usuário, Item, Link, Página favorita, Prompt, Tag, Preferência de interface.

**Pré-condições:**
- O usuário está autenticado.

**Fluxo principal:**
1. O usuário acessa o dashboard.
2. O sistema verifica a sessão e a autorização.
3. O sistema consulta os itens pertencentes ao usuário.
4. O sistema recupera as informações necessárias para exibir tags e agrupamentos.
5. O sistema apresenta a biblioteca em uma interface visual organizada.
6. O usuário visualiza os itens e os recursos de navegação disponíveis.
7. O sistema apresenta um estado adequado conforme a situação da biblioteca.

**Fluxos alternativos e exceções:**
- 3a. O usuário ainda não possui itens: o sistema apresenta um estado vazio com orientação para adicionar o primeiro item ou importar favoritos.
- 3b. Ocorre falha na consulta: o sistema apresenta mensagem de erro e uma opção de tentar novamente.
- 3c. A consulta está em andamento: o sistema apresenta um estado de carregamento.

**Pós-condições:**
- A biblioteca é exibida sem expor dados de outros usuários.

---

### CU005 — Cadastrar link ou página favorita

**Objetivo:** Salvar um endereço web na biblioteca pessoal.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Item, Link, Página favorita, Tag, Associação Item–Tag.

**Pré-condições:**
- O usuário está autenticado.
- A biblioteca está disponível.

**Fluxo principal:**
1. O usuário aciona a opção de adicionar link.
2. O sistema apresenta o formulário de cadastro.
3. O usuário informa o endereço web e os metadados disponíveis, como título e descrição.
4. O usuário pode selecionar tags existentes para classificar o item.
5. O sistema valida os dados, incluindo o formato do endereço.
6. O sistema grava o item vinculado ao usuário autenticado.
7. O sistema grava as associações com as tags selecionadas.
8. O sistema confirma o cadastro e atualiza a biblioteca.

**Fluxos alternativos e exceções:**
- 3a. O usuário informa somente o endereço: o sistema permite o cadastro com os metadados mínimos definidos para o MVP.
- 4a. O usuário não seleciona tags: o item é salvo sem classificação.
- 5a. O endereço é inválido ou obrigatório está ausente: o sistema apresenta validação e não persiste o item.
- 6a. A persistência falha: o sistema informa o erro e preserva os dados preenchidos sempre que possível.

**Pós-condições:**
- O item está registrado na biblioteca do usuário.
- As tags selecionadas estão associadas ao item.

---

### CU006 — Cadastrar prompt

**Objetivo:** Salvar um prompt textual para consulta e reutilização.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Item, Prompt, Tag, Associação Item–Tag.

**Pré-condições:**
- O usuário está autenticado.

**Fluxo principal:**
1. O usuário aciona a opção de adicionar prompt.
2. O sistema apresenta o formulário de cadastro.
3. O usuário informa o título e o conteúdo do prompt.
4. O usuário pode selecionar tags para classificação.
5. O sistema valida os campos obrigatórios.
6. O sistema persiste o prompt como um item pertencente ao usuário.
7. O sistema registra as associações com as tags selecionadas.
8. O sistema confirma o cadastro e atualiza a biblioteca.

**Fluxos alternativos e exceções:**
- 3a. Título ou conteúdo obrigatório está ausente: o sistema solicita a correção.
- 4a. Nenhuma tag é selecionada: o prompt é salvo sem tags.
- 6a. Ocorre falha na persistência: o sistema informa o erro e permite nova tentativa.

**Pós-condições:**
- O prompt está disponível na biblioteca pessoal do usuário.

---

### CU007 — Visualizar detalhes de um item

**Objetivo:** Consultar os dados completos de um link, página favorita ou prompt salvo.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Item, Link, Página favorita, Prompt, Tag.

**Pré-condições:**
- O usuário está autenticado.
- O item existe e pertence ao usuário.

**Fluxo principal:**
1. O usuário seleciona um item na biblioteca.
2. O sistema verifica a autorização de acesso.
3. O sistema recupera os dados do item e suas tags.
4. O sistema apresenta os detalhes correspondentes ao tipo do item.
5. Para links e páginas favoritas, o sistema disponibiliza o endereço web.
6. Para prompts, o sistema apresenta o conteúdo textual.

**Fluxos alternativos e exceções:**
- 2a. O item não pertence ao usuário ou não existe: o sistema não exibe os dados e apresenta uma resposta apropriada.
- 3a. Ocorre falha na consulta: o sistema informa o erro e permite nova tentativa.

**Pós-condições:**
- Nenhum dado é alterado.

---

### CU008 — Editar item

**Objetivo:** Atualizar informações de um link, página favorita ou prompt existente.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Item, Link, Página favorita, Prompt, Tag, Associação Item–Tag.

**Pré-condições:**
- O usuário está autenticado.
- O item existe e pertence ao usuário.

**Fluxo principal:**
1. O usuário seleciona a opção de editar um item.
2. O sistema verifica a autorização.
3. O sistema apresenta o formulário preenchido com os dados atuais.
4. O usuário altera os campos desejados.
5. O usuário pode modificar as tags associadas.
6. O sistema valida os dados.
7. O sistema persiste as alterações.
8. O sistema confirma a atualização e reflete os novos dados na biblioteca.

**Fluxos alternativos e exceções:**
- 4a. O usuário cancela a edição: nenhuma alteração é persistida.
- 6a. Existem dados inválidos: o sistema informa os campos que precisam de correção.
- 7a. O item foi removido ou deixou de pertencer ao usuário: o sistema interrompe a operação.
- 7b. Ocorre falha na persistência: o sistema informa o erro e mantém a possibilidade de nova tentativa.

**Pós-condições:**
- O item e suas associações refletem os dados atualizados.

---

### CU009 — Excluir item

**Objetivo:** Remover um item da biblioteca pessoal.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Item, Link, Página favorita, Prompt, Associação Item–Tag.

**Pré-condições:**
- O usuário está autenticado.
- O item existe e pertence ao usuário.

**Fluxo principal:**
1. O usuário seleciona a opção de excluir o item.
2. O sistema solicita confirmação da operação.
3. O usuário confirma a exclusão.
4. O sistema verifica a autorização.
5. O sistema remove o item e trata suas associações conforme as regras de integridade.
6. O sistema atualiza a biblioteca e confirma a operação.

**Fluxos alternativos e exceções:**
- 3a. O usuário cancela: o item permanece na biblioteca.
- 4a. O item não pertence ao usuário: a operação é negada.
- 5a. Ocorre falha na exclusão: o sistema informa o erro e não apresenta a remoção como concluída.

**Pós-condições:**
- O item não aparece mais na biblioteca do usuário.
- As associações dependentes são tratadas sem deixar referências inválidas.

---

### CU010 — Criar tag

**Objetivo:** Criar uma tag para classificar itens da biblioteca.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Tag, Hierarquia de tags.

**Pré-condições:**
- O usuário está autenticado.

**Fluxo principal:**
1. O usuário acessa o gerenciamento de tags.
2. O usuário seleciona a opção de criar tag.
3. O sistema apresenta os campos de nome, cor e descrição.
4. O usuário informa os dados da tag.
5. Opcionalmente, o usuário seleciona uma tag pai.
6. O sistema valida os dados e a relação hierárquica.
7. O sistema salva a tag vinculada ao usuário.
8. O sistema atualiza a lista de tags.

**Fluxos alternativos e exceções:**
- 4a. O nome obrigatório está ausente: o sistema solicita correção.
- 5a. A tag pai selecionada não pertence ao usuário ou é inválida: o sistema impede a associação.
- 6a. A relação criaria um ciclo: o sistema rejeita a operação.
- 7a. Ocorre falha na persistência: o sistema informa o erro.

**Pós-condições:**
- A tag está disponível para classificação dos itens do usuário.

---

### CU011 — Editar tag

**Objetivo:** Alterar nome, cor, descrição ou posição hierárquica de uma tag.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Tag, Hierarquia de tags.

**Pré-condições:**
- O usuário está autenticado.
- A tag existe e pertence ao usuário.

**Fluxo principal:**
1. O usuário acessa o gerenciamento de tags.
2. O usuário seleciona uma tag para edição.
3. O sistema apresenta os dados atuais.
4. O usuário altera nome, cor, descrição ou tag pai.
5. O sistema valida os dados e a hierarquia resultante.
6. O sistema persiste as alterações.
7. O sistema atualiza as visualizações que utilizam a tag.

**Fluxos alternativos e exceções:**
- 4a. O usuário cancela a edição: nenhuma alteração é persistida.
- 5a. A alteração cria um ciclo ou uma relação inválida: o sistema rejeita a mudança.
- 6a. A tag não pertence ao usuário ou não existe: a operação é negada.
- 6b. Ocorre falha na persistência: o sistema informa o erro.

**Pós-condições:**
- A tag passa a refletir os dados atualizados.
- Os itens associados continuam vinculados à tag, salvo alteração explícita das associações.

---

### CU012 — Excluir tag

**Objetivo:** Remover uma tag da estrutura de classificação do usuário.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Tag, Hierarquia de tags, Associação Item–Tag.

**Pré-condições:**
- O usuário está autenticado.
- A tag existe e pertence ao usuário.

**Fluxo principal:**
1. O usuário seleciona a opção de excluir uma tag.
2. O sistema informa que a exclusão pode afetar classificações e relações hierárquicas.
3. O sistema solicita confirmação.
4. O usuário confirma.
5. O sistema verifica a autorização e identifica associações e tags descendentes.
6. O sistema aplica a regra de exclusão definida para o produto, removendo ou ajustando associações e relações dependentes de forma consistente.
7. O sistema atualiza a estrutura de tags e confirma a operação.

**Fluxos alternativos e exceções:**
- 4a. O usuário cancela: a tag permanece.
- 5a. A tag não pertence ao usuário: a operação é negada.
- 6a. A operação não pode ser concluída por falha de integridade ou persistência: o sistema informa o erro e preserva a consistência dos dados.

**Pós-condições:**
- A tag deixa de estar disponível.
- Nenhum item é excluído apenas por causa da exclusão da tag.

**Nota de decisão:** A política exata para tags-filhas (excluir em cascata, promovê-las ao nível superior ou impedir a exclusão enquanto existirem descendentes) deve ser definida antes da implementação.

---

### CU013 — Associar e remover tags de um item

**Objetivo:** Classificar um item com uma ou mais tags existentes.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Item, Tag, Associação Item–Tag.

**Pré-condições:**
- O usuário está autenticado.
- O item e as tags selecionadas pertencem ao usuário.

**Fluxo principal:**
1. O usuário abre o formulário ou detalhe de um item.
2. O sistema apresenta as tags disponíveis.
3. O usuário seleciona uma ou mais tags.
4. O sistema valida a propriedade do item e das tags.
5. O sistema grava as associações.
6. O sistema atualiza a apresentação do item e os agrupamentos relacionados.

**Fluxos alternativos e exceções:**
- 3a. O usuário remove uma tag já associada: o sistema exclui somente a associação correspondente.
- 3b. O usuário não seleciona tags: o item permanece sem classificação.
- 4a. Uma tag não pertence ao usuário: a associação é rejeitada.
- 5a. Ocorre falha na persistência: o sistema informa o erro.

**Pós-condições:**
- As associações refletem a classificação escolhida pelo usuário.

---

### CU014 — Navegar pela hierarquia de tags

**Objetivo:** Explorar tags e seus agrupamentos hierárquicos para localizar conteúdo.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Tag, Hierarquia de tags, Item, Associação Item–Tag.

**Pré-condições:**
- O usuário está autenticado.
- Existem tags cadastradas ou a interface precisa apresentar o estado vazio.

**Fluxo principal:**
1. O usuário acessa a área de tags ou a navegação por categorias.
2. O sistema recupera as tags do usuário e suas relações hierárquicas.
3. O sistema apresenta a estrutura de tags.
4. O usuário seleciona uma tag.
5. O sistema apresenta os itens associados, considerando a regra de roll-up hierárquico definida para o produto.
6. O usuário pode navegar para tags descendentes ou retornar ao nível superior.

**Fluxos alternativos e exceções:**
- 2a. O usuário não possui tags: o sistema apresenta orientação para criar a primeira tag.
- 2b. Ocorre falha ao recuperar a estrutura: o sistema apresenta erro e permite nova tentativa.
- 5a. A tag não possui itens associados: o sistema apresenta estado vazio para aquela seleção.

**Pós-condições:**
- A biblioteca é apresentada conforme a tag e o contexto hierárquico selecionados.

**Nota de decisão:** O comportamento exato do roll-up (incluir ou não itens das tags descendentes ao selecionar uma tag pai) deve ser padronizado na regra de negócio e na pesquisa.

---

### CU015 — Pesquisar itens

**Objetivo:** Localizar rapidamente itens da biblioteca por termos de pesquisa.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Item, Link, Página favorita, Prompt, Tag.

**Pré-condições:**
- O usuário está autenticado.

**Fluxo principal:**
1. O usuário informa um termo no campo de pesquisa.
2. O sistema recebe o termo e inicia a busca.
3. O sistema consulta os campos pesquisáveis dos itens pertencentes ao usuário.
4. O sistema apresenta os resultados correspondentes sem exigir uma ação adicional de envio, conforme o comportamento de pesquisa instantânea.
5. O usuário seleciona um resultado para visualizar seus detalhes.

**Fluxos alternativos e exceções:**
- 1a. O campo está vazio: o sistema apresenta a biblioteca sem filtro de texto.
- 3a. Nenhum resultado é encontrado: o sistema apresenta estado vazio contextualizado.
- 3b. Ocorre falha na pesquisa: o sistema informa o erro e permite nova tentativa.
- 2a. O usuário altera rapidamente o termo: o sistema deve priorizar a consulta mais recente e evitar resultados obsoletos na interface.

**Pós-condições:**
- Os resultados exibidos correspondem ao termo pesquisado e aos dados que o usuário tem autorização para consultar.

---

### CU016 — Filtrar e ordenar biblioteca

**Objetivo:** Refinar a visualização dos itens por critérios disponíveis.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados.  
**Objetos envolvidos:** Item, Link, Página favorita, Prompt, Tag, Associação Item–Tag.

**Pré-condições:**
- O usuário está autenticado.
- A biblioteca está acessível.

**Fluxo principal:**
1. O usuário acessa os controles de filtro e ordenação.
2. O sistema apresenta os critérios disponíveis, como tipo de item e tags.
3. O usuário seleciona um ou mais filtros.
4. O usuário escolhe um critério de ordenação disponível.
5. O sistema aplica os critérios à biblioteca.
6. O sistema apresenta a lista atualizada.

**Fluxos alternativos e exceções:**
- 3a. O usuário remove um filtro: o sistema recalcula os resultados sem esse critério.
- 3b. A combinação de filtros não retorna itens: o sistema apresenta estado vazio e permite limpar os filtros.
- 5a. Ocorre falha ao recuperar os resultados: o sistema informa o erro.

**Pós-condições:**
- A biblioteca permanece íntegra; somente sua visualização é refinada.

---

### CU017 — Importar favoritos do navegador

**Objetivo:** Importar links e pastas de favoritos a partir de um arquivo HTML exportado pelo navegador.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Navegador, Banco de dados.  
**Objetos envolvidos:** Arquivo HTML de favoritos, Lote de importação, Item, Link, Pasta importada, Tag (se usada no mapeamento).

**Pré-condições:**
- O usuário está autenticado.
- O usuário possui um arquivo HTML de favoritos em formato compatível (por exemplo, formato Netscape Bookmark).
- A aplicação oferece suporte à importação desse formato.

**Fluxo principal:**
1. O usuário acessa a funcionalidade de importação.
2. O sistema explica o formato aceito e as limitações da importação.
3. O usuário seleciona o arquivo HTML no navegador.
4. O sistema valida o tipo, o tamanho e a estrutura do arquivo.
5. O sistema interpreta os favoritos e a hierarquia de pastas.
6. O sistema apresenta uma prévia ou resumo dos registros identificados, quando aplicável.
7. O usuário confirma a importação.
8. O sistema processa os registros, preservando a estrutura de pastas de origem na representação definida pelo produto.
9. O sistema registra os itens pertencentes ao usuário.
10. O sistema apresenta um resumo com quantidade importada e eventuais falhas.

**Fluxos alternativos e exceções:**
- 4a. O arquivo possui formato não suportado ou está inválido: o sistema interrompe a operação e explica o problema.
- 4b. O arquivo excede o limite definido: o sistema informa o limite e não inicia a importação.
- 5a. Existem entradas sem endereço válido: o sistema ignora ou sinaliza as entradas conforme a política de importação, sem interromper indevidamente todo o lote.
- 8a. Alguns registros falham: o sistema apresenta o resultado parcial e identifica as falhas de forma compreensível.
- 7a. O usuário cancela antes da confirmação: nenhum registro é importado.
- 8b. O processamento é interrompido: o sistema deve evitar duplicação acidental em uma nova tentativa e informar o estado do lote, conforme a estratégia de idempotência implementada.

**Pós-condições:**
- Os favoritos válidos são registrados na biblioteca do usuário.
- A estrutura de pastas é preservada na medida em que o arquivo de origem fornece essa informação.
- O usuário recebe um resumo do processamento.

**Nota de decisão:** Definir estratégia de duplicidade (por exemplo, URL normalizada por usuário), limites de arquivo, tratamento de pastas aninhadas e possibilidade de reprocessar um lote.

---

### CU018 — Alterar tema da interface

**Objetivo:** Permitir que o usuário escolha entre tema claro e escuro.

**Ator principal:** Usuário autenticado.  
**Atores secundários:** Banco de dados (caso a preferência seja persistida).  
**Objetos envolvidos:** Preferência de interface, Usuário.

**Pré-condições:**
- O usuário está acessando a aplicação.

**Fluxo principal:**
1. O usuário aciona o controle de tema.
2. O sistema alterna entre os temas claro e escuro.
3. O sistema atualiza os componentes da interface.
4. O sistema persiste a preferência do usuário, caso essa persistência esteja habilitada no MVP.
5. Nas próximas sessões, o sistema recupera e aplica a preferência salva.

**Fluxos alternativos e exceções:**
- 4a. A persistência falha: o sistema mantém a alteração na sessão atual e informa ou trata a falha sem quebrar a interface.
- 5a. Não existe preferência salva: o sistema aplica o tema padrão definido pelo produto ou a preferência do sistema operacional, conforme decisão de implementação.

**Pós-condições:**
- A interface utiliza o tema escolhido.
- Quando persistida, a preferência pode ser restaurada em acessos futuros.

---

## 3. Matriz resumida de casos de uso

| ID | Caso de uso | Ator principal | Prioridade MVP |
|---|---|---|---|
| CU001 | Criar conta | Visitante | Alta |
| CU002 | Entrar na conta | Visitante | Alta |
| CU003 | Encerrar sessão | Usuário autenticado | Alta |
| CU004 | Visualizar dashboard e biblioteca | Usuário autenticado | Alta |
| CU005 | Cadastrar link ou página favorita | Usuário autenticado | Alta |
| CU006 | Cadastrar prompt | Usuário autenticado | Alta |
| CU007 | Visualizar detalhes de um item | Usuário autenticado | Alta |
| CU008 | Editar item | Usuário autenticado | Alta |
| CU009 | Excluir item | Usuário autenticado | Alta |
| CU010 | Criar tag | Usuário autenticado | Alta |
| CU011 | Editar tag | Usuário autenticado | Alta |
| CU012 | Excluir tag | Usuário autenticado | Alta |
| CU013 | Associar e remover tags de um item | Usuário autenticado | Alta |
| CU014 | Navegar pela hierarquia de tags | Usuário autenticado | Alta |
| CU015 | Pesquisar itens | Usuário autenticado | Alta |
| CU016 | Filtrar e ordenar biblioteca | Usuário autenticado | Alta |
| CU017 | Importar favoritos do navegador | Usuário autenticado | Alta |
| CU018 | Alterar tema da interface | Usuário autenticado | Média |

---

## 4. Relações e dependências entre casos de uso

- **CU001** e **CU002** são os pontos de entrada para a área autenticada.
- **CU003** encerra o acesso autenticado.
- **CU004** funciona como ponto central de navegação para os casos de gerenciamento e consulta.
- **CU005** e **CU006** criam os diferentes tipos de item da biblioteca.
- **CU007**, **CU008** e **CU009** operam sobre itens já existentes.
- **CU010**, **CU011** e **CU012** administram a estrutura de tags.
- **CU013** estabelece a classificação dos itens.
- **CU014** utiliza a hierarquia de tags para navegação e agrupamento.
- **CU015** e **CU016** refinam a recuperação e a visualização dos itens.
- **CU017** cria itens em lote a partir de uma fonte externa.
- **CU018** altera a apresentação da aplicação, sem modificar os dados da biblioteca.

---

## 5. Requisitos transversais relevantes

Estes requisitos não são casos de uso isolados, mas devem ser considerados na implementação de todos os fluxos aplicáveis.

### Segurança e privacidade
- Todas as operações de leitura e escrita devem respeitar o usuário proprietário dos dados.
- Habilitar e testar RLS nas tabelas que armazenam dados privados.
- Não confiar apenas em filtros aplicados no frontend para proteger dados.
- Validar entradas no servidor e tratar erros sem expor informações internas.
- Proteger rotas e operações privadas com verificação de sessão e autorização.

### Experiência do usuário
- Apresentar estados de vazio, carregamento, erro e sucesso.
- Manter formulários com validação clara e mensagens acionáveis.
- Priorizar navegação simples e uma apresentação visual elegante.
- Utilizar a identidade visual definida para o produto: Geist, shadcn/ui, Tailwind e Lime/400 (`#A3E635`).

### Desempenho e pesquisa
- A pesquisa deve responder rapidamente mesmo com crescimento da biblioteca.
- Considerar PostgreSQL Full Text Search para busca textual.
- Evitar consultas excessivas e resultados fora de ordem quando o usuário digitar rapidamente.
- Aplicar paginação ou carregamento incremental quando o volume de itens justificar.

### Integridade dos dados
- Garantir integridade entre usuários, itens, tags e associações.
- Impedir ciclos na hierarquia de tags.
- Definir transações e estratégia de reprocessamento para importações em lote.
- Definir comportamento explícito para exclusão de tags com descendentes e itens associados.

---

## 6. Fora do escopo do MVP

Para manter o produto enxuto e alinhado à proposta inicial, os itens abaixo não são considerados casos de uso do MVP:

- Aplicativo mobile nativo ou experiência mobile avançada.
- Compartilhamento público de bibliotecas ou colaboração entre usuários.
- Permissões por equipe ou múltiplos níveis de acesso.
- Sincronização automática e contínua com favoritos do navegador.
- Integrações com serviços externos de leitura, produtividade ou inteligência artificial.
- Recursos avançados de automação, recomendações ou análise de uso.

Essas funcionalidades podem ser avaliadas em versões futuras, após validação do núcleo do produto.

---

## 7. Decisões pendentes antes da implementação

1. **Metadados de links:** definir se título e descrição serão sempre manuais ou se haverá tentativa de extração automática de metadados.
2. **Pastas importadas:** decidir se serão mantidas como objeto próprio, convertidas em tags ou representadas por outro agrupamento.
3. **Duplicidade na importação:** definir como identificar URLs já existentes e se o usuário poderá importar duplicatas.
4. **Exclusão de tags:** escolher a política para tags descendentes e associações existentes.
5. **Roll-up hierárquico:** definir se a seleção de uma tag pai inclui automaticamente itens das tags descendentes.
6. **Persistência do tema:** confirmar se a preferência será salva na conta ou apenas no navegador.
7. **Recuperação de conta:** definir o fluxo de recuperação de senha e confirmação de e-mail conforme a configuração do Supabase Auth.
8. **Limites de importação:** estabelecer tamanho máximo do arquivo e quantidade máxima de registros por lote.


## 8. Diagrama UML de Casos de Uso

O diagrama abaixo representa os principais atores e as funcionalidades previstas para o MVP. As associações indicam quais atores iniciam ou participam de cada caso de uso. O Supabase Auth aparece como sistema externo de apoio aos fluxos de autenticação; o navegador participa da seleção do arquivo de favoritos.

```mermaid
classDiagram
    direction LR

    class Visitante["Visitante"]
    class Usuario["Usuário autenticado"]
    class Auth["Supabase Auth"]
    class Navegador["Navegador"]

    namespace Acesso_e_conta {
        class CU001["CU001 - Criar conta"]
        class CU002["CU002 - Entrar na conta"]
        class CU003["CU003 - Encerrar sessão"]
    }

    namespace Biblioteca_pessoal {
        class CU004["CU004 - Visualizar dashboard e biblioteca"]
        class CU005["CU005 - Cadastrar link ou página favorita"]
        class CU006["CU006 - Cadastrar prompt"]
        class CU007["CU007 - Visualizar detalhes de um item"]
        class CU008["CU008 - Editar item"]
        class CU009["CU009 - Excluir item"]
    }

    namespace Organizacao_por_tags {
        class CU010["CU010 - Criar tag"]
        class CU011["CU011 - Editar tag"]
        class CU012["CU012 - Excluir tag"]
        class CU013["CU013 - Associar ou remover tags de um item"]
        class CU014["CU014 - Navegar pela hierarquia de tags"]
    }

    namespace Pesquisa_e_importacao {
        class CU015["CU015 - Pesquisar itens"]
        class CU016["CU016 - Filtrar e ordenar biblioteca"]
        class CU017["CU017 - Importar favoritos do navegador"]
    }

    namespace Preferencias {
        class CU018["CU018 - Alterar tema da interface"]
    }

    Visitante -- CU001
    Visitante -- CU002
    Auth -- CU001
    Auth -- CU002

    Usuario -- CU003
    Usuario -- CU004
    Usuario -- CU005
    Usuario -- CU006
    Usuario -- CU007
    Usuario -- CU008
    Usuario -- CU009
    Usuario -- CU010
    Usuario -- CU011
    Usuario -- CU012
    Usuario -- CU013
    Usuario -- CU014
    Usuario -- CU015
    Usuario -- CU016
    Usuario -- CU017
    Usuario -- CU018
    Auth -- CU003
    Navegador -- CU017

    classDef plantuml fill:#FEFECE,stroke:#A80036,stroke-width:1px,color:#000
    cssClass "Visitante,Usuario,Auth,Navegador,CU001,CU002,CU003,CU004,CU005,CU006,CU007,CU008,CU009,CU010,CU011,CU012,CU013,CU014,CU015,CU016,CU017,CU018" plantuml
```

### 8.1 Observações sobre o diagrama

- O **Visitante** pode criar uma conta ou entrar no sistema. Após autenticação, passa a atuar como **Usuário autenticado**.
- O **Usuário autenticado** é o ator principal dos casos de uso relacionados à biblioteca, organização, pesquisa, importação e preferências.
- O **Supabase Auth** participa dos casos de criação de conta, login e encerramento de sessão.
- O **Navegador** fornece o arquivo HTML selecionado pelo usuário no caso de importação de favoritos.
- O banco de dados não foi representado como ator, pois é parte da infraestrutura interna de persistência do sistema, e não um agente externo que inicia interações com o Muvuca.

---

**Fim do documento.**
