# Coletor de Requisitos de Software

Aplicação web em React para coletar, organizar e exportar requisitos de software.

O projeto usa uma estrutura hierárquica de **Cliente → Aplicação → Funcionalidade** e integra autenticação, dados e compartilhamento com Firebase.

## Recursos

- Cadastro, edição, visualização e remoção de clientes
- Aplicações vinculadas a cada cliente
- Funcionalidades com descrição, pontos importantes, usuários, ações, entidades, campos e relacionamentos
- Compartilhamento de clientes entre usuários
- Atualização automática da data da última alteração
- Formulários de briefing configuráveis
- Respostas de briefing vinculadas às aplicações
- Calculadora de estimativa de preço por aplicação
- Histórico de cálculos e cotação do dólar
- Exportação da aplicação em JSON e PDF
- Autenticação por e-mail e senha
- Tutoriais públicos e área protegida por login
- Deploy no GitHub Pages

## Stack

- React 19
- TypeScript
- Vite 8
- React Router
- React Hook Form
- Zod
- Firebase Authentication
- Cloud Firestore
- Firebase Admin SDK
- React PDF
- React Flow
- Tailwind CSS

## Estrutura

```text
coletor-requisitos-software/
├── src/
│   ├── components/
│   ├── context/
│   ├── hooks/
│   ├── pages/
│   ├── services/
│   ├── types/
│   └── utils/
├── scripts/
├── public/
├── .env.example
├── package.json
└── vite.config.ts
```

As regras do Firestore ficam na raiz do repositório, em `firestore.rules`.

## Pré-requisitos

- Node.js 20.19+ ou 22+
- npm
- Projeto Firebase com Authentication e Cloud Firestore habilitados

## Instalação

```bash
cd coletor-requisitos-software
npm install
```

## Configuração Firebase

Copie o arquivo de exemplo:

```bash
copy .env.example .env
```

No Windows PowerShell, use:

```powershell
Copy-Item .env.example .env
```

Preencha as variáveis:

```env
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
VITE_BASE_URL=/coletor-requisitos-software/
```

`VITE_BASE_URL` pode ser omitida em desenvolvimento local.

Crie usuários no Firebase Authentication com o método de autenticação por e-mail e senha.

## Execução local

```bash
npm run dev
```

A aplicação usa por padrão `http://localhost:5173`.

## Build

```bash
npm run build
npm run preview
```

O build de produção é gerado em `coletor-requisitos-software/dist`.

## Scripts disponíveis

```bash
npm run dev
npm run build
npm run lint
npm run preview
npm run deploy
```

## Migração do Firestore

Os dados de respostas e cálculos podem ser migrados das coleções legadas para subcoleções de clientes.

Configure as variáveis:

```env
FIREBASE_PROJECT_ID=seu_project_id
GOOGLE_APPLICATION_CREDENTIALS=/caminho/service-account.json
```

Execute primeiro em modo de teste:

```bash
npm run firestore:migrate:dry-run
```

Depois aplique e confirme:

```bash
npm run firestore:migrate:apply
npm run firestore:migrate:verify
```

A migração não modifica nem remove documentos das coleções legadas.

## Exportação

A partir da tela da aplicação, é possível exportar:

- JSON com dados do cliente, aplicação, funcionalidades e respostas concluídas de briefing
- PDF com dados da aplicação e cálculo selecionado

## Persistência e acesso

Os dados operacionais são armazenados no Cloud Firestore.

O acesso é controlado pelo Firebase Authentication e pelas regras em `firestore.rules`.

- O proprietário gerencia o cliente e pode compartilhar com outros usuários.
- Usuários compartilhados podem acessar e alterar os dados permitidos.
- Respostas e cálculos são mantidos em subcoleções do cliente.
- Os formulários de briefing são protegidos por autenticação.

## Deploy no GitHub Pages

O `homepage` e a configuração `base` já apontam para o projeto no GitHub Pages.

```bash
npm run deploy
```

Antes do deploy, configure as variáveis Firebase do ambiente de publicação.

## Status

Projeto em desenvolvimento ativo com autenticação, CRUD de requisitos, formulários de briefing, calculadora, exportação e compartilhamento de dados.
