# Eureka! — aplicativo conectado ao MySQL

Projeto Integrador / ODS 4 — Educação de qualidade. Frontend em **React Native + Expo + TypeScript**, backend em **Node.js + Express**, banco **MySQL**.

## O que já está conectado

- Cadastro de usuários com e-mail e senha (senha armazenada com bcrypt)
- Login autenticado por token JWT
- Feed/busca de perguntas compartilhadas (lidas do MySQL)
- Publicação de perguntas com identificação do usuário
- Respostas, curtidas e seleção da melhor resposta
- Perguntas salvas por usuário
- Ranking calculado a partir das contribuições reais
- Perfil com quantidade de perguntas/respostas/soluções
- Foto de perfil escolhida da galeria, alterável e removível; salva no MySQL e exibida no perfil, feed, respostas e ranking
- Visual simplificado: cabeçalho somente com a marca, sem ODS 4 no canto ou textos introdutórios; fundo branco-gelo e cartões brancos com cantos arredondados, sem traços de contorno

O React Native **não** acessa diretamente o MySQL: ele fala com a API HTTP, que executa consultas SQL. Nunca coloque senha do banco no app.

## Passo 1 — Instalar e iniciar o MySQL

Inicie o serviço MySQL (por exemplo, no XAMPP, MySQL Workbench ou uma instalação local). Abra o **phpMyAdmin** ou o Workbench e execute o arquivo **`backend/schema.sql`** inteiro. Ele cria o banco `usuario` e todas as tabelas necessárias sem apagar as linhas já cadastradas na versão original. **A API também cria automaticamente a tabela `fotos_perfil` no primeiro início; as fotos já enviadas permanecem no MySQL depois de fechar o aplicativo.** Se você já executou `projetoBanco.sql`, não precisa executá-lo novamente.

**Importante:** o `projetoBanco-original.sql` que você enviou usa a senha literal `1234` para um usuário de exemplo. Essa senha **não** é válida no login novo, que exige hash bcrypt. Crie um usuário novo pela tela de cadastro. Não use a conta fictícia como conta real.

## Passo 2 — Iniciar o backend (API)

No VS Code, abra um terminal na pasta `backend` e execute:

```bash
cd backend
npm install
```

Copie o arquivo **`backend/.env.example`** para **`backend/.env`**. Abra `.env` e configure:

```dotenv
PORT=3001
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=usuario
JWT_SECRET=UMA_CHAVE_ALEATORIA_COM_MAIS_DE_24_CARACTERES
```

No XAMPP, é comum o usuário ser `root` e a senha estar vazia em ambiente local. Use os dados do **seu** MySQL. Gere uma chave JWT difícil de adivinhar (a de exemplo acima não deve ser usada em produção).

Depois rode:

```bash
npm start
```

Com tudo certo, abra **http://localhost:3001/api/health** no navegador. A API deve retornar `{"ok":true,"servico":"Eureka API"}`.

## Passo 3 — Configurar o app

Abra **outro terminal** na pasta raiz (a que contém `package.json`). Copie `.env.example` para `.env` e edite a URL da API.

**Para testar no navegador do mesmo computador:**

```dotenv
EXPO_PUBLIC_API_URL=http://localhost:3001
```

**Para testar pelo celular (Expo Go):** o IP precisa ser o **IP local do computador**, não `localhost`:

```dotenv
EXPO_PUBLIC_API_URL=http://192.168.1.50:3001
```

Esse `192.168.1.50` é só um **exemplo**. Descubra o IP correto pelo comando `ipconfig` (Windows) e procure o endereço IPv4. Computador e celular devem estar na mesma rede Wi-Fi; permita a porta `3001` no firewall, se necessário. Em um emulador Android, geralmente use `http://10.0.2.2:3001`.

Instale as dependências e inicie (as bibliotecas `expo-image-picker` e `expo-image-manipulator` serão instaladas junto com as outras):

```bash
npm install
npx expo start -c
```

Pressione `w` para web ou leia o QR code do Expo Go para celular. **Mantenha os dois terminais abertos**: backend (`npm start`) e Expo (`npx expo start -c`). Se alterar o `.env` do Expo, reinicie o Expo.

## Passo 4 — Testar de ponta a ponta

1. Abra Eureka e cadastre uma conta nova (nome, e-mail e senha com 8+ caracteres).
2. Publique uma pergunta. Verifique se ela aparece na tabela `perguntas` do MySQL.
3. Entre em outro dispositivo ou janela anônima, crie outra conta e abra a pergunta.
4. Responda à pergunta; volte à conta que publicou e marque a melhor resposta.
5. Entre em **Perfil**, toque na foto (ícone de câmera), escolha uma imagem da galeria e confirme que ela aparece no perfil, no feed e no ranking. Feche/reabra o app, faça login novamente se necessário e confira a foto. Teste também **Alterar foto** e **Remover**.
6. Teste salvar, curtir e ranking. Os dados devem aparecer para outras contas e sobreviver ao reinício da API.

## API incluída

| Método | Caminho | Função |
|---|---|---|
| GET | `/api/health` | Verifica conexão com MySQL |
| POST | `/api/auth/register` | Cadastrar usuário |
| POST | `/api/auth/login` | Entrar |
| GET | `/api/me` | Consultar o usuário e a foto atual |
| POST | `/api/me/foto` | Enviar foto JPEG compacta (requer login) |
| DELETE | `/api/me/foto` | Apagar foto de perfil (requer login) |
| GET | `/api/usuarios/:id/foto` | Servir imagem pública do perfil |
| GET | `/api/perguntas` | Listar perguntas e respostas |
| POST | `/api/perguntas` | Publicar pergunta |
| POST | `/api/perguntas/:id/respostas` | Responder |
| PATCH | `/api/perguntas/:id/respostas/:respostaId/melhor` | Escolher solução |
| POST | `/api/respostas/:id/curtir` | Curtir/descurtir |
| GET | `/api/me/salvos` | Listar IDs de perguntas salvas |
| POST | `/api/perguntas/:id/salvar` | Salvar/remover dos salvos |
| GET | `/api/ranking` | Ranking da comunidade |

As rotas que alteram dados, exceto cadastro/login, exigem o token JWT do usuário.

## Observações de segurança e limitações

- A API usa consultas parametrizadas contra SQL injection e bcrypt para senhas. A chave JWT e a senha MySQL ficam **somente no backend**.
- Esta configuração é para **testes em rede local**. Antes de usar na internet, configure HTTPS, CORS restritivo, rate limits, proteção antifraude, moderação/denúncia e hospedagem da API e do MySQL.
- Na versão web, a sessão JWT é mantida no armazenamento do navegador. No Expo Go nativo, **a sessão não é preservada após fechar/reiniciar o aplicativo**; basta entrar novamente. **A foto continua salva no banco e reaparece após o login.** Para uma versão final, implemente armazenamento seguro de credenciais/sessão.
- A listagem de perguntas está limitada às 500 mais recentes. Se necessário, implemente paginação posteriormente.
- Como o banco original não tinha respostas/curtidas/salvos, essas tabelas são criadas pelo `backend/schema.sql`. A tabela de fotos (`fotos_perfil`) é criada pela API no primeiro início, ou pode ser criada antecipadamente pelo mesmo SQL.
- Fotos são reduzidas a JPEG com largura de 320 px antes do envio e limitadas a 500 KB na API. A mídia da foto de perfil é visível publicamente para outros estudantes.
- **Não envie** os arquivos `.env`, senhas reais ou o conteúdo de `node_modules` para o GitHub.

## Estrutura

- `app/(tabs)/` — login, cadastro, feed e telas
- `context/EurekaContext.tsx` — estado + ações que chamam a API
- `services/api.ts` — cliente HTTP do Eureka
- `backend/server.js` — API Express + queries parametrizadas
- `backend/schema.sql` — esquema completo do MySQL
- `backend/.env.example` — modelo das credenciais da API
- `.env.example` — modelo de endereço de API para Expo
- `projetoBanco-original.sql` — SQL original anexado (apenas referência)

## Alterações desta versão (dois tons de branco, bordas suaves e foto real)

- O texto de saudação, os títulos e os resumos automáticos das páginas foram retirados. Nos cabeçalhos da área principal resta apenas a identidade do Eureka e, quando necessário, a seta de voltar.
- Retirados o emoji de mão e o selo do ODS 4. Os cantos arredondados foram mantidos: o fundo das telas é branco-gelo (`#F4F7F5`), as caixinhas são brancas (`#FFFFFF`) e seus contornos usam um verde-cinza quase branco (`#E5EEE9`) — sem bordas pretas ou pesadas. Campos de texto usam `#F8FAF9`.
- A tela inicial ganhou um acesso simples para **Fazer pergunta** no lugar do banner promocional.
- O upload usa a biblioteca `expo-image-picker` e compactação via `expo-image-manipulator`. O backend recebe a foto pela API e grava os bytes na tabela `fotos_perfil`, vinculada ao ID do usuário. O campo `versao` altera o endereço de exibição após cada substituição e evita a reutilização de uma imagem antiga em cache.
- Por segurança, o ZIP é distribuído **sem** `node_modules`, `.git` e arquivos `.env` com senhas. Na pasta raiz e em `backend`, execute `npm install` para instalar dependências. Depois configure os `.env` conforme este README.

**Atenção:** é preciso ter MySQL e API rodando para salvar a foto de perfil. O front-end sozinho não consegue fazer a gravação no banco.


## Atualização — perguntas, soluções e foto de perfil (29/10/2026)

- **Perfil:** mostra somente duas das suas perguntas inicialmente. O botão **Ver mais** expande a lista e **Ver menos** recolhe, deixando o botão **Sair da conta** próximo.
- **Detalhe de pergunta:** o autor pode escolher a melhor resposta **e remover a marcação** depois, sem apagar a resposta.
- **Exclusão:** o autor pode **Excluir pergunta** (também apaga respostas, curtidas e salvamentos associados) e quem escreveu uma resposta pode **Excluir** a própria resposta. Ambas as ações pedem confirmação, e a API verifica a autoria.
- **Foto de perfil:** depois de selecionar uma imagem, arraste no editor para enquadrar, ajuste o zoom (+/-) e escolha **Salvar foto**. Somente o quadrado selecionado é enviado para o MySQL.

Não é necessário executar novos comandos SQL para essas funções: elas usam as tabelas que já existiam. **Reinicie a API** depois de substituir o arquivo `backend/server.js`, pois é ele quem executa as exclusões e remove a marcação de solução.

Se estiver atualizando um projeto já configurado, copie apenas os cinco arquivos do pacote de alterações, preservando os seus arquivos `.env` e o banco MySQL. A pasta `components/AjustarFotoPerfil.tsx` é um arquivo novo; os outros quatro substituem os antigos.

## Novidades — 05/11/2026

- Olhinho nas senhas do login, cadastro e edição de perfil (mostrar/ocultar).
- Em **Perfil → Editar meu perfil**, é possível atualizar nome, e-mail e senha. Confirmação da senha atual obrigatória em cada alteração; a nova senha é opcional.
- Em **Editar meu perfil → Excluir conta**, há dupla confirmação visual e exigência da senha atual. A API remove as informações dependentes de forma transacional (perguntas, respostas, curtidas, salvos e notificações), sem recriar o banco.
- A página inicial reserva espaço para a barra de rolagem na versão web, impedindo a sobreposição do ícone de notificações à direita.

### Novas rotas da API

| Método | Caminho | Função |
|---|---|---|
| PATCH | `/api/me` | Editar nome, e-mail e opcionalmente senha (exige senha atual) |
| DELETE | `/api/me` | Excluir a própria conta e registros relacionados (exige senha atual) |

Não é necessário importar outro SQL nem apagar dados. Reinicie a API depois de substituir os arquivos para disponibilizar as novas rotas.
