# LowBudgetFlix

## Resumo
O **LowBudgetFlix** é um clone simplificado de plataforma de streaming de vídeos. A aplicação conta com um backend servindo como uma API REST unificada para dois frontends independentes: uma interface **Web** (React + Vite) e um aplicativo **Mobile** nativo (React Native + Expo). Em produção, o próprio backend Express serve os arquivos estáticos do build Web. O sistema conta ainda com um motor de recomendações baseado em preferências e comportamento dos usuários.

## Funcionalidades

### Autenticação & Segurança
- Cadastro e login de usuários com validação de credenciais.
- Usuários com diferentes permissões (incluindo perfil administrativo).
- Autenticação via Token (JWT) para proteção e controle de acesso às rotas da API.

### Gestão de Catálogo
- Cadastro, edição e remoção de filmes e séries categorizados por gênero.
- Cadastro de atores, diretores e suas participações nos filmes.

### Exibição
- Reprodutor de vídeo (Player) integrado tanto no frontend Web quanto no Mobile.
- Informações adicionais dos filmes como sinopse, elenco, direção, roteiro, data de lançamento e avaliações.

### Interação
- Adicionar filmes a "minha lista".
- Avaliar filmes.

### Mecanismos de Busca
- Busca por título, gênero, elenco, direção.

---

## Arquitetura do Projeto

- `backend/` — API REST em Node.js, Express 5, TypeScript, PostgreSQL (`pg`) e Zod, servindo também o build estático da aplicação Web.
- `web/` — Frontend Web desenvolvido em React com Vite e TypeScript.
- `mobile/` — Aplicativo Android desenvolvido em React Native com Expo.

---

## Executar localmente (Desenvolvimento)

### Pré-requisitos

- Node.js e npm instalados.
- Um banco PostgreSQL criado e acessível (ex.: **Neon PostgreSQL**). O usuário da conexão precisa ter permissão para criar tipos e tabelas, pois as migrações preparam o schema.
- O servidor PostgreSQL precisa aceitar conexões SSL/TLS: a API e o comando de migração conectam usando SSL.

### Configuração

No diretório `backend`, crie um arquivo `.env` com as configurações da aplicação:

```env
DATABASE_URL=postgresql://usuario:senha@host:5432/lowbudgetflix
JWT_SECRET=gere-uma-chave-secreta-forte
PORT=3000
```

> **Dica (Neon):** utilize a **`DATABASE_URL` de conexão direta** (sem pooler), especialmente para rodar as migrações e manter o pool do `pg` ativo no servidor.

Substitua `usuario`, `senha` e `host` pelos dados do seu banco. Se a senha tiver caracteres especiais, codifique-os para uso em uma URL. A conexão usa SSL, mas atualmente não valida o certificado do servidor.

`JWT_SECRET` é usado para assinar os tokens e é necessário para autenticação. Defina uma chave aleatória e forte. `PORT` é opcional e, se omitido, a API usa a porta `3000`. Não compartilhe nem versione o arquivo `.env`.

### Instalação, migrações e inicialização

1. Clone o repositório e instale as dependências do backend e do web (instale o `backend` primeiro para que as tipagens/schemas compartilhados sejam resolvidos no build do `web`):

```bash
git clone [https://github.com/CArrudajoaopedro/LowBudgetFlix.git](https://github.com/CArrudajoaopedro/LowBudgetFlix.git)
cd LowBudgetFlix/backend
npm install

cd ../web
npm install
npm run build
```

2. Volte para `backend`, execute as migrações no banco de dados e suba o servidor:

```bash
cd ../backend
npm exec tsx -- migrate.ts
npm run build
npm start
```

Depois de iniciar o servidor:
- **Aplicação Web / API:** `http://localhost:<PORT>`
- **Documentação Swagger:** `http://localhost:<PORT>/api-docs`

*(Para criar um usuário administrador, cadastre uma conta normalmente pela aplicação ou pelo `/api-docs` e atualize a permissão do usuário diretamente no banco / SQL Editor do Neon).*

---

## Deploy em Produção (AWS EC2 + PM2)

1. No servidor Ubuntu, instale **Node.js**, **npm** e **PM2** (`sudo npm install -g pm2`).
2. Certifique-se de que a porta `3000` está liberada nas **Inbound Rules** do Security Group da instância (recomenda-se o uso de um **Elastic IP** para manter o endereço fixo).
3. Envie o código do projeto para a instância (via `git clone` ou `tar` + `scp`).
4. Instale as dependências, gere o build do `web/` e do `backend/` e configure o `.env` em `backend/`.
5. Inicie e salve o processo com o PM2:

```bash
cd ~/LowBudgetFlix/backend
pm2 start dist/app.js --name lowbudgetflix
pm2 save
```

Para acompanhar os logs:
```bash
pm2 logs lowbudgetflix
```

---

## Aplicativo Mobile (Gerando o APK com Expo EAS)

O aplicativo mobile foi configurado com `expo-build-properties` (`usesCleartextTraffic: true` no `app.json`) para permitir comunicação HTTP com o backend na EC2.

1. Na pasta `mobile/`, configure o arquivo `eas.json` apontando para o endereço do seu servidor:

```json
{
  "cli": {
    "version": ">= 12.0.0",
    "appVersionSource": "local"
  },
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      },
      "env": {
        "EXPO_PUBLIC_API_URL": "http://SEU_ELASTIC_IP:3000"
      }
    }
  }
}
```

2. Instale o EAS CLI (se ainda não tiver), faça login e gere o APK:

```bash
npm install -g eas-cli
eas login
eas build --platform android --profile preview
```

Ao final do build, o terminal exibirá o link e o QR Code para download e instalação do APK no Android.
