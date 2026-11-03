# Eureka — atualização de 03/11/2026

## Novidades

- **Notificações internas:** ícone de sino com contador de não lidas; avisos quando uma pergunta recebe resposta, uma resposta recebe curtida ou é marcada como melhor solução. O histórico e o estado de leitura ficam no MySQL. Verifica novos avisos a cada 30 segundos enquanto o app está aberto. Não são notificações push do navegador/celular.
- **Editar pergunta:** o autor pode alterar título, descrição e matéria sem perder as respostas ou curtidas já existentes.
- **Editar resposta:** o autor pode alterar o texto da própria resposta. A solução escolhida e as curtidas são mantidas.
- **Cores:** destaque extra em azul-escuro e amarelo, mantendo o verde original como cor principal; botão de salvar amarelo, selo de melhor solução amarelo e coração de útil vermelho.
- **Sem banco novo:** os dados anteriores permanecem intactos. Ao iniciar, o backend cria apenas a tabela `notificacoes` caso ela ainda não exista. O arquivo `backend/schema.sql` traz essa definição para consulta.

## Como abrir

Extraia a pasta `Projeto Integrador`.

**Terminal 1 — backend:**
```powershell
cd "Projeto Integrador/backend"
npm start
```

**Terminal 2 — interface (a partir da pasta anterior):**
```powershell
cd "Projeto Integrador"
npx expo start --web
```

Se você abriu o VS Code diretamente dentro de `Projeto Integrador`, use `cd backend` no primeiro terminal e execute `npx expo start --web` na raiz do segundo.

### Atenção

- O **ZIP completo** mantém as dependências `node_modules` já presentes no arquivo enviado. Não é necessário reinstalá-las se as versões forem compatíveis com o computador.
- O **ZIP de atualização** contém somente os arquivos modificados; extraia por cima da pasta existente sem apagar outros arquivos, principalmente `backend/.env` e `node_modules`.
- `backend/.env` guarda as configurações do MySQL: não publique ou compartilhe esse arquivo com outras pessoas.
- Reinicie **backend e frontend** depois de aplicar a atualização. A API precisa ter permissão para criar a nova tabela no mesmo banco já usado.
- Não rode `DROP TABLE`, não apague o banco e não é necessário executar o SQL original inteiro novamente.
- Se o aplicativo não carregar no celular, confira `EXPO_PUBLIC_API_URL` da máquina que hospeda a API, como você já fazia antes da atualização.

## Validação feita

- Verificação de sintaxe do backend com Node.js.
- Verificação TypeScript (`tsc --noEmit`) e compilação web do Expo (`expo export --platform web`).
- Sem teste de integração com seu MySQL real (o banco está no seu computador/escola).
