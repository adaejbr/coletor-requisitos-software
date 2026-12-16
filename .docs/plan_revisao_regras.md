# Plano: corrigir erros de permissão no Firestore

## Problema e evidências

- O console registra falhas de permissão ao listar respostas por aplicação, listar formulários, listar cálculos e salvar cálculos.
- `firestoreFormularioRepository.listar` lê toda a coleção `formularios` e filtra `ownerId`/`sharedWith` só no cliente. Regras Firestore não filtram resultados.
- `firestoreFormularioRepository.salvar` não grava `ownerId` nem `sharedWith`; formulários novos não têm propriedade persistida.
- Respostas e cálculos estão em coleções globais e suas consultas filtram por `idCliente`/`idAplicacao`, sem provar acesso do usuário ao cliente.
- Não há `firestore.rules` nem `firebase.json` neste repositório; as regras atuais estão no Console Firebase.
- `CalculadoraPage` aciona carregamento do histórico e da cotação no mesmo efeito. Mudanças na cotação podem repetir a consulta; `StrictMode` também repete efeitos de montagem em desenvolvimento. Isso pode amplificar os logs, mas não causa a negação.

## Política confirmada

- Qualquer usuário autenticado pode listar modelos de formulário não respondidos.
- Registros de respostas preenchidas e cálculos ficam acessíveis apenas ao proprietário do cliente e usuários compartilhados.
- Respostas e cálculos serão movidos para subcoleções do cliente, usando o documento do cliente como fonte de autorização.
- Regras Firestore são mantidas e publicadas pelo Console Firebase.

## Etapas

1. Confirmar projeto Firebase configurado, regras publicadas e exemplos de documentos; mapear cada operação negada sem expor chaves.
2. Especificar e publicar regras no Console: leitura autenticada de modelos; escrita de modelos restrita ao proprietário; acesso a respostas/cálculos derivado de `ownerId` e `sharedWith` do cliente pai; alterações de cliente protegidas contra troca indevida de proprietário/compartilhamento.
3. Migrar, preservando IDs e dados, documentos existentes de `respostas` e `calculos` para subcoleções em `clientes/{clienteId}`. Tornar a migração repetível e verificar contagens antes de remover dados antigos.
4. Atualizar serviços para consultar/gravar respostas e cálculos nas subcoleções; atribuir proprietário a modelos novos, preservar compartilhamentos, e manter edição/inativação restrita ao proprietário.
5. Separar carregamento do histórico e da cotação na calculadora para evitar consultas extras; garantir que telas aguardem autenticação e parâmetros válidos antes de consultar.
6. Validar regras e fluxos com três perfis: proprietário, usuário compartilhado e usuário sem acesso. Cobrir listagem, leitura, gravação e remoção; confirmar templates visíveis a autenticados e negação para operações não autorizadas.

## Considerações

- Publicar regras e migrar dados são operações distintas; publicar regras compatíveis antes de trocar os clientes e remover coleções antigas somente após validação.
- O repositório não contém configuração de Firebase Emulator nem testes de regras. Confirmar a opção de validação automatizada durante a implementação; não usar regras permissivas como correção temporária.
- A mensagem `Missing or insufficient permissions` não identifica, por si só, qual condição da regra falhou; conferir projeto ativo e regras implantadas antes de atribuir causa final.
