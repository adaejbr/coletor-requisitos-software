# Plano: calculadora de preços integrada e migração para Firebase

## Problema e abordagem

Migrar a calculadora standalone [calculo_precos_ada.html](D:/Repos/React/coletor-requisitos-software/calculo_precos_ada.html) para uma tela React acessada dentro da aplicação do cliente, preservar sua fórmula e registrar cada cálculo por aplicação. Migrar a persistência existente para Firebase/Firestore, proteger o acesso com autenticação por e-mail e senha e aplicar Tailwind CSS v4 como design system em toda a aplicação, usando o visual do HTML como referência.

## Plano de trabalho

1. **Configurar Firebase e autenticação**
   - Adicionar o SDK Firebase, inicialização por variáveis de ambiente e arquivos de configuração sem credenciais.
   - Criar fluxos de cadastro, login, logout e estado de autenticação por e-mail e senha.
   - Proteger rotas e dados para que usuários sem login não acessem o Firestore.
   - Configurar o modelo de espaço compartilhado: todas as contas autenticadas podem ler e alterar os mesmos clientes, aplicações, formulários, respostas e cálculos.
   - Revisar `src/main.tsx` para não publicar dados de demonstração automaticamente no banco compartilhado.

2. **Migrar repositórios para Firestore**
   - Migrar clientes/aplicações/funcionalidades, formulários de briefing e respostas dos repositórios LocalForage para Firestore, preservando as interfaces usadas por páginas, hooks e exportações.
   - Validar documentos com os schemas Zod existentes e propagar falhas de rede/permissão sem convertê-las em listas vazias.
   - Não importar dados locais existentes, conforme escolhido; deixar os dados atuais no navegador sem usá-los ou apagá-los.
   - Remover LocalForage e seus usos após todos os fluxos persistentes operarem no Firestore.
   - Adicionar regras Firestore que neguem acesso anônimo e permitam acesso aos dados compartilhados somente a usuários autenticados.

3. **Configurar Tailwind e padronizar toda a aplicação**
   - Integrar Tailwind CSS v4 ao Vite, importar sua folha-base e centralizar tokens visuais.
   - Usar como referência do HTML as cores azul, ardósia e âmbar, fundos, bordas, sombras, cartões, formulário, estados e responsividade.
   - Migrar estilos de cabeçalho, navegação, botões, cartões, tabelas, formulários, mensagens e páginas existentes para classes Tailwind.
   - Criar ou adaptar componentes reutilizáveis para os padrões visuais compartilhados; eliminar CSS legado substituído sem alterar regras de negócio nem conteúdo.

4. **Extrair cálculo e integração com Banco Central**
   - Criar tipos e validação para entradas, resultados e histórico, incluindo cliente, aplicação, data, cotação e origem da cotação.
   - Extrair a fórmula do HTML para uma função pura e tipada, preservando campos, tecnologias, custos, complexidades, datas e valores atuais.
   - Consultar a cotação de venda PTAX mais recente disponível pela API pública do Banco Central.
   - Em falha da API, mostrar erro e permitir cotação manual; registrar a taxa usada e sua origem em cada cálculo.
   - Cobrir a fórmula e o tratamento da resposta da cotação com testes focados.

5. **Adicionar tela e histórico por aplicação**
   - Criar rota aninhada de preços dentro da aplicação do cliente e navegação coerente entre detalhes, briefing e cálculos.
   - Montar formulário, resultado detalhado e listagem de cálculos com componentes reutilizáveis e design Tailwind.
   - Salvar automaticamente cada cálculo válido no Firestore, vinculado aos IDs do cliente e da aplicação; exibir os registros daquela aplicação em ordem decrescente de criação.
   - Mostrar estados de carregamento, vazio e erro; manter cotação, entradas e detalhamento do resultado para reproduzir o cálculo histórico.
   - Atualizar breadcrumbs e documentação de configuração do Firebase.

6. **Validar o fluxo completo**
   - Executar testes focados, `npm run build` e `npm run lint`.
   - Verificar autenticação, bloqueio anônimo, acesso compartilhado, persistência de clientes/briefings/respostas e ausência de inserção automática de seed.
   - Verificar criação de cálculo, histórico separado por aplicação, cotação PTAX e fallback manual.
   - Revisar telas existentes em larguras desktop e móvel para confirmar a padronização visual sem regressões de navegação.

## Critérios de aceite

- Login por e-mail e senha é necessário; regras Firestore bloqueiam visitantes anônimos.
- Todas as contas autenticadas compartilham os mesmos dados de negócio, conforme decidido.
- Repositórios de clientes, formulários e respostas usam Firestore; dados antigos do navegador não são importados nem apagados.
- Cada cálculo válido é salvo e aparece somente no histórico da aplicação correspondente.
- O cálculo mantém os parâmetros e a fórmula do HTML; cada registro preserva a cotação efetivamente usada e sua origem.
- A cotação PTAX mais recente é consultada no Banco Central; falha de consulta aparece para o usuário e permite entrada manual.
- A identidade visual do HTML é aplicada à aplicação inteira por meio do Tailwind CSS e componentes reutilizáveis.
- Build, lint e testes focados passam.

## Arquivos e áreas principais

- Referência funcional/visual: `calculo_precos_ada.html` (somente leitura durante a migração).
- Configuração da aplicação: `coletor-requisitos-software/package.json`, `vite.config.ts`, `src/main.tsx`, `src/App.tsx` e `src/config/breadcrumbs.ts`.
- Persistência e domínio: `src/services/storageService.ts`, `src/services/briefingFormRepository.ts`, `src/services/briefingResponseRepository.ts`, `src/types/` e `src/utils/validators.ts`.
- UI: `src/index.css`, `src/App.css`, `src/styles/`, `src/components/` e `src/pages/clientes/aplicacoes/`.
- Novos arquivos previstos: módulo de Firebase/Auth, serviço e tipos da calculadora, tela de preços, testes focados, `.env.example` e regras/configuração do Firestore.

## Decisões e considerações

- Não existe Firebase, autenticação ou infraestrutura de testes no repositório; o plano inclui SDK, configuração, login e testes focados.
- A configuração do projeto Firebase, ativação de Firestore e provedor e-mail/senha, além do domínio de hospedagem autorizado, serão necessários para executar a aplicação conectada.
- O modelo compartilhado concede leitura e escrita de todos os registros a qualquer usuário autenticado. Não inclui papéis, permissões por equipe ou isolamento por conta.
- A aplicação atual não possui runner de testes; incluir o menor runner compatível com Vite para testar a lógica pura, sem exigir acesso ao Firebase nesses testes.
- Os dados locais permanecem no navegador como cópia não utilizada; a aplicação não fará migração nem exclusão silenciosa.
