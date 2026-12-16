# Permissões e migração do Firestore

## Publicar regras

O arquivo [`../firestore.rules`](../firestore.rules) contém as regras para copiar ao editor de regras do projeto correto no Console Firebase. Confira o ID do projeto antes de publicar; este repositório não contém credenciais nem configuração de projeto.

As regras permitem leitura autenticada de formulários e restringem criação, edição e remoção ao proprietário. Clientes podem ser lidos pelo proprietário e usuários compartilhados. Apenas o proprietário pode mudar proprietário ou compartilhamento. Respostas e cálculos usam a autorização do documento pai, tanto nas subcoleções novas quanto nas coleções globais antigas durante a migração.

Coordene a publicação das regras e da nova versão: versões antigas não gravam `ownerId` nos formulários e serão impedidas de criar modelos depois da publicação. Formulários existentes sem proprietário continuam legíveis, mas somente o proprietário registrado pode editá-los; atribua `ownerId` e inicialize `sharedWith` como lista vazia no Console após confirmar a titularidade.

As coleções antigas continuam protegidas por `idCliente` e pelas permissões do cliente pai. Pause gravações de respostas e cálculos na versão antiga durante a migração. Não remova as regras dos caminhos antigos nem os dados antigos até concluir a validação e a janela de reversão.

## Migrar registros

O script da aplicação preserva IDs e campos, não sobrescreve destinos diferentes e não apaga coleções antigas. Por padrão, apenas planeja a migração.

1. Faça backup dos dados e confirme o projeto Firebase ativo.
2. Pause gravações na versão antiga. Configure `FIREBASE_PROJECT_ID` e `GOOGLE_APPLICATION_CREDENTIALS` no ambiente local. A conta de serviço deve ter acesso de leitura e gravação ao Firestore.
3. Publique as regras no Console Firebase.
4. Execute `npm run firestore:migrate:dry-run` na pasta `coletor-requisitos-software`.
5. Revise as contagens. Execute `npm run firestore:migrate:apply` para copiar registros para `clientes/{idCliente}/respostas/{id}` e `clientes/{idCliente}/calculos/{id}`.
6. Execute `npm run firestore:migrate:verify`. O comando falha se algum destino não existir ou divergir da origem.
7. Publique a nova versão do app e valide os três perfis descritos abaixo antes de reabrir gravações.
8. Só depois de confirmar que não restam sessões antigas, confirme os dados e os backups, e remova manualmente as coleções antigas. O script nunca faz essa remoção.

O script interrompe a execução se faltar projeto, credenciais, cliente pai ou identificadores, e não registra dados dos documentos no terminal. Uma execução interrompida pode ser repetida: destinos idênticos são ignorados e destinos divergentes causam erro. Se a versão antiga gravar depois da cópia, pause novamente e resolva divergências antes de tentar migrar esse registro; o script não sobrescreve destinos.

## Validação manual

Use três contas de teste: proprietário do cliente, usuário compartilhado e usuário sem acesso. Teste com dados não sensíveis no projeto correto.

| Operação | Proprietário | Compartilhado | Sem acesso |
| --- | --- | --- | --- |
| Listar e abrir modelos de formulário | Permitido | Permitido | Permitido após autenticar |
| Criar, editar, inativar ou reativar formulário | Permitido | Negado | Negado |
| Ler e gravar respostas do cliente | Permitido | Permitido | Negado |
| Ler, gravar e remover cálculos do cliente | Permitido | Permitido | Negado |
| Ler e editar cliente sem trocar proprietário | Permitido | Permitido | Negado |
| Alterar proprietário ou compartilhamento do cliente | Permitido | Negado | Negado |
| Excluir cliente | Permitido | Negado | Negado |

Repita leituras e gravações de respostas e cálculos em `clientes/{clienteId}`. Verifique também que consultas globais antigas, sem `idCliente` associado a um cliente autorizado, falham durante a janela de migração.
