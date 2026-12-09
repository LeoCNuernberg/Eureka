# Eureka!

**Uma dúvida pode virar uma grande descoberta.**

Plataforma educacional colaborativa de perguntas e respostas entre estudantes, desenvolvida em 2026 como projeto integrador do curso Técnico em Informática para Internet do Senac Santa Catarina.

## Sobre o projeto

O Eureka tem como objetivo facilitar a troca de conhecimentos entre estudantes. O aplicativo permite publicar dúvidas, encontrar conteúdos por disciplina, responder perguntas e reconhecer contribuições úteis da comunidade.

## Funcionalidades

- Cadastro, login e gerenciamento de perfil
- Publicação de perguntas e respostas
- Pesquisa e filtros por disciplina e por solução
- Perguntas salvas e marcação de respostas úteis
- Seleção da melhor resposta
- Ranking e progressão por pontos de experiência (XP)
- Notificações de interações
- Persistência de dados em MySQL

## Telas do aplicativo

Capturas da versão de demonstração executada localmente em formato mobile. Os conteúdos e as interações ilustram as funcionalidades do projeto.

### Acesso e comunidade

| Abertura | Login | Cadastro |
| :---: | :---: | :---: |
| ![Tela de abertura](docs/screenshots/01-abertura.jpg) | ![Tela de login](docs/screenshots/02-login.jpg) | ![Tela de cadastro](docs/screenshots/03-cadastro.jpg) |

| Início | Explorar | Publicar pergunta |
| :---: | :---: | :---: |
| ![Página inicial](docs/screenshots/04-inicio.jpg) | ![Explorar por disciplina](docs/screenshots/05-explorar.jpg) | ![Formulário de pergunta](docs/screenshots/06-perguntar.jpg) |

### Interações e perfil

| Perguntas e respostas | Ranking | Notificações |
| :---: | :---: | :---: |
| ![Pergunta e respostas](docs/screenshots/07-respostas.jpg) | ![Ranking de usuários](docs/screenshots/08-ranking.jpg) | ![Notificações](docs/screenshots/09-notificacoes.jpg) |

| Perfil |
| :---: |
| ![Perfil e progresso do usuário](docs/screenshots/10-perfil.jpg) |

## Tecnologias utilizadas

| Camada | Tecnologias |
| --- | --- |
| Aplicativo | React Native, Expo e TypeScript |
| API | Node.js e Express |
| Banco de dados | MySQL |
| Autenticação | JWT e bcryptjs |
| Controle de versões | Git e GitHub |

## Execução local

O projeto utiliza um aplicativo Expo, uma API Node.js na porta 3001 e um banco MySQL local.

A configuração requer Node.js, npm e MySQL, a criação do banco `usuario` com o arquivo `backend/schema.sql` e a configuração dos arquivos `.env` locais a partir dos respectivos `.env.example`. Utilize credenciais próprias e mantenha os arquivos `.env` fora do Git.

No PowerShell, a partir da pasta do projeto, instale as dependências:

```powershell
npm.cmd install
cd backend
npm.cmd install
```

Com o MySQL e o ambiente configurados, inicie a API no terminal da pasta `backend`:

```powershell
npm.cmd start
```

Em outro terminal, na pasta principal do projeto, inicie o aplicativo:

```powershell
npx.cmd expo start --web --localhost
```

## Contexto acadêmico

Senac Santa Catarina — Criciúma, SC  
Ensino Médio integrado ao Técnico em Informática para Internet  
Projeto integrador — 2026

Projeto acadêmico desenvolvido com base na estrutura disponibilizada pelo professor e mantido como portfólio de aprendizado.
