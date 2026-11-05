require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { randomUUID } = require('crypto');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 24 || process.env.JWT_SECRET.includes('SUBSTITUA')) {
  console.error('Defina JWT_SECRET seguro (24+ caracteres) em backend/.env antes de iniciar.');
  process.exit(1);
}
const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'usuario',
  connectionLimit: 10,
  charset: 'utf8mb4',
});
const app = express();
app.use(cors()); // Desenvolvimento. Em producao, restringir as origens permitidas.
// Fotos: imagens reduzidas no app e validadas na API (máximo de 500 KB).
app.use(express.json({limit:'800kb'}));

const wrap = handler => (req,res,next) => Promise.resolve(handler(req,res,next)).catch(next);
const isId = val => /^\d+$/.test(String(val)) && Number(val) > 0;
const txt = val => typeof val === 'string' ? val.trim() : '';
const mensagem = (res,status,texto) => res.status(status).json({erro:texto});
function auth(req,res,next) {
  const token = (req.headers.authorization || '').match(/^Bearer (.+)$/)?.[1];
  if (!token) return mensagem(res,401,'É necessário entrar na sua conta.');
  try {
    const payload = jwt.verify(token,process.env.JWT_SECRET,{algorithms:['HS256']});
    if (!isId(payload.sub)) throw Error('invalid subject');
    req.usuarioId=Number(payload.sub);
  } catch { return mensagem(res,401,'Sessão inválida ou expirada. Entre novamente.'); }
  pool.execute('SELECT id FROM usuarios WHERE id=? LIMIT 1',[req.usuarioId])
    .then(([rows])=>rows.length ? next() : mensagem(res,401,'Conta não encontrada. Entre novamente.'))
    .catch(next);
}
function tokenPara(id) {
  return jwt.sign({},process.env.JWT_SECRET,{subject:String(id),expiresIn:'7d',algorithm:'HS256'});
}
// Banco de dados é o armazenamento permanente da foto, não o cache do aparelho.
// A tabela é criada automaticamente para não depender de migrações manuais.
async function prepararFotos() {
  await pool.query(`CREATE TABLE IF NOT EXISTS fotos_perfil (
    usuario_id INT NOT NULL PRIMARY KEY,
    imagem MEDIUMBLOB NOT NULL,
    mime VARCHAR(20) NOT NULL,
    versao VARCHAR(36) NOT NULL,
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
  ) ENGINE=InnoDB`);
}
// Avisos ficam no MySQL e sobrevivem ao fechamento do site.
async function prepararNotificacoes() {
  await pool.query(`CREATE TABLE IF NOT EXISTS notificacoes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    ator_id INT NOT NULL,
    pergunta_id INT NOT NULL,
    resposta_id INT DEFAULT NULL,
    tipo VARCHAR(24) NOT NULL,
    lida BOOLEAN NOT NULL DEFAULT FALSE,
    criada_em TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_notificacoes_usuario (usuario_id, lida, criada_em),
    INDEX idx_notificacoes_pergunta (pergunta_id),
    INDEX idx_notificacoes_resposta (resposta_id),
    FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (ator_id) REFERENCES usuarios(id) ON DELETE CASCADE
  ) ENGINE=InnoDB`);
}
async function notificar(db, usuarioId, atorId, perguntaId, respostaId, tipo) {
  if (Number(usuarioId)===Number(atorId)) return;
  await db.execute(`INSERT INTO notificacoes (usuario_id,ator_id,pergunta_id,resposta_id,tipo)
    VALUES (?,?,?,?,?)`,[usuarioId,atorId,perguntaId,respostaId,tipo]);
}
const urlFoto = (usuarioId, versao) => versao ? `/api/usuarios/${usuarioId}/foto?v=${versao}` : null;
async function buscarUsuario(id) {
  const [rows] = await pool.execute(`SELECT u.id,u.nome,u.email,f.versao
    FROM usuarios u LEFT JOIN fotos_perfil f ON f.usuario_id=u.id WHERE u.id=? LIMIT 1`,[id]);
  const usuario=rows[0];
  return usuario ? {id:usuario.id,nome:usuario.nome,email:usuario.email,fotoPerfil:urlFoto(usuario.id,usuario.versao)} : null;
}

async function buscarPerguntas() {
  const [perguntas] = await pool.query(`SELECT p.id,p.usuario_id AS autorId,u.nome AS autor,p.materia,p.titulo,p.descricao,p.data_criacao AS criadaEm,fp.versao AS fotoVersao
    FROM perguntas p INNER JOIN usuarios u ON u.id=p.usuario_id LEFT JOIN fotos_perfil fp ON fp.usuario_id=u.id ORDER BY p.data_criacao DESC,p.id DESC LIMIT 500`);
  if (!perguntas.length) return [];
  const ids=perguntas.map(p=>p.id);
  const [respostas] = await pool.query(`SELECT r.id,r.pergunta_id,r.usuario_id AS autorId,u.nome AS autor,r.texto,r.melhor,r.data_criacao AS criadaEm,fr.versao AS fotoVersao
    FROM respostas r INNER JOIN usuarios u ON u.id=r.usuario_id LEFT JOIN fotos_perfil fr ON fr.usuario_id=u.id WHERE r.pergunta_id IN (?) ORDER BY r.data_criacao ASC,r.id ASC`,[ids]);
  const [curtidas] = respostas.length ? await pool.query('SELECT resposta_id,usuario_id FROM curtidas WHERE resposta_id IN (?)',[respostas.map(r=>r.id)]) : [[]];
  const likes=new Map();
  for (const c of curtidas) {
    if (!likes.has(c.resposta_id)) likes.set(c.resposta_id,[]);
    likes.get(c.resposta_id).push(String(c.usuario_id));
  }
  const respostasPorPergunta=new Map();
  for (const r of respostas) {
    if (!respostasPorPergunta.has(r.pergunta_id)) respostasPorPergunta.set(r.pergunta_id,[]);
    respostasPorPergunta.get(r.pergunta_id).push({
      id:String(r.id),autorId:r.autorId,autor:r.autor,autorFoto:urlFoto(r.autorId,r.fotoVersao),texto:r.texto,
      melhor:Boolean(r.melhor),curtidas:likes.get(r.id) || [],criadaEm:r.criadaEm,
    });
  }
  return perguntas.map(p=>({
    id:String(p.id),autorId:p.autorId,autor:p.autor,autorFoto:urlFoto(p.autorId,p.fotoVersao),materia:p.materia,
    titulo:p.titulo,descricao:p.descricao,criadaEm:p.criadaEm,
    respostas:respostasPorPergunta.get(p.id) || [],
  }));
}

app.get('/api/health',wrap(async(req,res)=>{
  await pool.query('SELECT 1');res.json({ok:true,servico:'Eureka API'});
}));
app.post('/api/auth/register',wrap(async(req,res)=>{
  const nome=txt(req.body.nome),email=txt(req.body.email).toLowerCase(),senha=req.body.senha;
  if (nome.length<2 || nome.length>30) return mensagem(res,400,'O nome deve ter de 2 a 30 caracteres.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>100) return mensagem(res,400,'Informe um e-mail válido.');
  if (typeof senha!=='string' || senha.length<8 || senha.length>72) return mensagem(res,400,'A senha deve ter entre 8 e 72 caracteres.');
  const hash=await bcrypt.hash(senha,12);
  try {
    const [resultado]=await pool.execute('INSERT INTO usuarios(nome,email,senha) VALUES (?,?,?)',[nome,email,hash]);
    res.status(201).json({usuario:{id:resultado.insertId,nome,email,fotoPerfil:null},token:tokenPara(resultado.insertId)});
  } catch(err) {
    if (err.code==='ER_DUP_ENTRY') return mensagem(res,409,'Esse e-mail já está cadastrado.');
    throw err;
  }
}));
app.post('/api/auth/login',wrap(async(req,res)=>{
  const email=txt(req.body.email).toLowerCase(),senha=req.body.senha;
  if (!email || typeof senha!=='string') return mensagem(res,400,'Informe e-mail e senha.');
  const [rows]=await pool.execute('SELECT id,nome,email,senha FROM usuarios WHERE email=? LIMIT 1',[email]);
  const registro=rows[0];
  // O SQL antigo contém um usuario com senha literal "1234". Nunca autenticar essa senha.
  if (!registro || !registro.senha.startsWith('$2') || !(await bcrypt.compare(senha,registro.senha))) return mensagem(res,401,'E-mail ou senha inválidos.');
  res.json({usuario:await buscarUsuario(registro.id),token:tokenPara(registro.id)});
}));
// O usuário pode ler, substituir e apagar sua foto. A mídia é pública, assim como o nome no feed.
app.get('/api/me',auth,wrap(async(req,res)=>{
  const usuario=await buscarUsuario(req.usuarioId);
  if (!usuario) return mensagem(res,404,'Usuário não encontrado.');
  res.json(usuario);
}));
// Atualização protegida: nunca retorna a senha ou o hash ao aplicativo.
app.patch('/api/me',auth,wrap(async(req,res)=>{
  const nome=txt(req.body?.nome),email=txt(req.body?.email).toLowerCase();
  const senhaAtual=req.body?.senhaAtual,senhaNova=req.body?.senhaNova;
  if(nome.length<2 || nome.length>30) return mensagem(res,400,'O nome deve ter entre 2 e 30 caracteres.');
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length>100) return mensagem(res,400,'Informe um e-mail válido.');
  if(typeof senhaAtual!=='string' || !senhaAtual) return mensagem(res,400,'Digite sua senha atual.');
  if(senhaNova!==undefined && (typeof senhaNova!=='string' || senhaNova.length<8 || senhaNova.length>72))
    return mensagem(res,400,'A nova senha deve ter entre 8 e 72 caracteres.');
  const [rows]=await pool.execute('SELECT senha FROM usuarios WHERE id=? LIMIT 1',[req.usuarioId]);
  const registro=rows[0];
  if(!registro) return mensagem(res,401,'Conta não encontrada. Entre novamente.');
  if(!registro.senha.startsWith('$2') || !(await bcrypt.compare(senhaAtual,registro.senha)))
    return mensagem(res,401,'Senha atual incorreta.');
  try {
    if(senhaNova) {
      const hash=await bcrypt.hash(senhaNova,12);
      await pool.execute('UPDATE usuarios SET nome=?,email=?,senha=? WHERE id=?',[nome,email,hash,req.usuarioId]);
    } else {
      await pool.execute('UPDATE usuarios SET nome=?,email=? WHERE id=?',[nome,email,req.usuarioId]);
    }
  } catch(err) {
    if(err.code==='ER_DUP_ENTRY') return mensagem(res,409,'Esse e-mail já está cadastrado.');
    throw err;
  }
  res.json(await buscarUsuario(req.usuarioId));
}));
// Exclusão transacional: remove dependências mesmo em bancos antigos sem ON DELETE CASCADE.
app.delete('/api/me',auth,wrap(async(req,res)=>{
  const senhaAtual=req.body?.senhaAtual;
  if(typeof senhaAtual!=='string' || !senhaAtual) return mensagem(res,400,'Digite sua senha atual para excluir a conta.');
  const conn=await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rows]=await conn.execute('SELECT senha FROM usuarios WHERE id=? FOR UPDATE',[req.usuarioId]);
    if(!rows.length) {await conn.rollback();return mensagem(res,404,'Conta não encontrada.');}
    if(!rows[0].senha.startsWith('$2') || !(await bcrypt.compare(senhaAtual,rows[0].senha))) {
      await conn.rollback();return mensagem(res,401,'Senha atual incorreta.');
    }
    // Notificações sobre perguntas e respostas que deixarão de existir também são apagadas.
    await conn.execute(`DELETE FROM notificacoes WHERE usuario_id=? OR ator_id=?
      OR pergunta_id IN (SELECT id FROM perguntas WHERE usuario_id=?)
      OR resposta_id IN (SELECT id FROM respostas WHERE usuario_id=?)`,
      [req.usuarioId,req.usuarioId,req.usuarioId,req.usuarioId]);
    await conn.execute(`DELETE c FROM curtidas c INNER JOIN respostas r ON r.id=c.resposta_id
      INNER JOIN perguntas p ON p.id=r.pergunta_id
      WHERE c.usuario_id=? OR r.usuario_id=? OR p.usuario_id=?`,
      [req.usuarioId,req.usuarioId,req.usuarioId]);
    await conn.execute(`DELETE FROM salvos WHERE usuario_id=?
      OR pergunta_id IN (SELECT id FROM perguntas WHERE usuario_id=?)`,[req.usuarioId,req.usuarioId]);
    await conn.execute(`DELETE FROM respostas WHERE usuario_id=?
      OR pergunta_id IN (SELECT id FROM perguntas WHERE usuario_id=?)`,[req.usuarioId,req.usuarioId]);
    await conn.execute('DELETE FROM perguntas WHERE usuario_id=?',[req.usuarioId]);
    await conn.execute('DELETE FROM usuario_conhecimento WHERE usuario_id=?',[req.usuarioId]);
    await conn.execute('DELETE FROM fotos_perfil WHERE usuario_id=?',[req.usuarioId]);
    await conn.execute('DELETE FROM usuarios WHERE id=?',[req.usuarioId]);
    await conn.commit();res.json({ok:true});
  } catch(err) {await conn.rollback();throw err;} finally {conn.release();}
}));
app.get('/api/usuarios/:id/foto',wrap(async(req,res)=>{
  if (!isId(req.params.id)) return mensagem(res,404,'Foto não encontrada.');
  const [rows]=await pool.execute('SELECT imagem,mime FROM fotos_perfil WHERE usuario_id=? LIMIT 1',[req.params.id]);
  if (!rows.length) return mensagem(res,404,'Foto não encontrada.');
  res.set('Content-Type',rows[0].mime);
  res.set('X-Content-Type-Options','nosniff');
  res.set('Cache-Control','public, max-age=86400');
  res.send(rows[0].imagem);
}));
app.post('/api/me/foto',auth,wrap(async(req,res)=>{
  const foto=txt(req.body?.foto);
  const match=/^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(foto);
  if (!match) return mensagem(res,400,'Envie uma imagem JPEG, PNG ou WebP válida.');
  const imagem=Buffer.from(match[2],'base64');
  if (!imagem.length || imagem.length>500*1024) return mensagem(res,413,'A imagem deve ter no máximo 500 KB.');
  const tipo=match[1];
  // Confere a assinatura do arquivo, sem confiar somente na extensão informada.
  const valida=tipo==='jpeg' ? imagem.length>3 && imagem[0]===0xff && imagem[1]===0xd8 && imagem[2]===0xff
    : tipo==='png' ? imagem.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    : imagem.length>12 && imagem.toString('ascii',0,4)==='RIFF' && imagem.toString('ascii',8,12)==='WEBP';
  if (!valida) return mensagem(res,400,'O arquivo enviado não é uma imagem válida.');
  const versao=randomUUID();
  await pool.execute(`INSERT INTO fotos_perfil(usuario_id,imagem,mime,versao) VALUES (?,?,?,?)
    ON DUPLICATE KEY UPDATE imagem=VALUES(imagem),mime=VALUES(mime),versao=VALUES(versao)`,
  [req.usuarioId,imagem,`image/${tipo}`,versao]);
  res.json({fotoPerfil:urlFoto(req.usuarioId,versao)});
}));
app.delete('/api/me/foto',auth,wrap(async(req,res)=>{
  await pool.execute('DELETE FROM fotos_perfil WHERE usuario_id=?',[req.usuarioId]);
  res.json({fotoPerfil:null});
}));
// A lista só pertence ao usuário autenticado; marcações não alteram outros perfis.
app.get('/api/me/notificacoes',auth,wrap(async(req,res)=>{
  const [rows]=await pool.execute(`SELECT n.id,n.tipo,n.pergunta_id AS perguntaId,n.resposta_id AS respostaId,
    n.lida,n.criada_em AS criadaEm,u.nome AS autor,p.titulo AS perguntaTitulo
    FROM notificacoes n INNER JOIN usuarios u ON u.id=n.ator_id
    LEFT JOIN perguntas p ON p.id=n.pergunta_id
    WHERE n.usuario_id=? ORDER BY n.criada_em DESC,n.id DESC LIMIT 100`,[req.usuarioId]);
  res.json(rows.map(n=>({...n,id:String(n.id),perguntaId:String(n.perguntaId),
    respostaId:n.respostaId ? String(n.respostaId):null,lida:Boolean(n.lida)})));
}));
app.patch('/api/me/notificacoes/lidas',auth,wrap(async(req,res)=>{
  await pool.execute('UPDATE notificacoes SET lida=TRUE WHERE usuario_id=? AND lida=FALSE',[req.usuarioId]);
  res.json({ok:true});
}));
app.patch('/api/me/notificacoes/:id/lida',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)) return mensagem(res,400,'Notificação inválida.');
  const [resultado]=await pool.execute('UPDATE notificacoes SET lida=TRUE WHERE id=? AND usuario_id=?',
    [req.params.id,req.usuarioId]);
  if (!resultado.affectedRows) return mensagem(res,404,'Notificação não encontrada.');
  res.json({ok:true});
}));
app.get('/api/perguntas',wrap(async(req,res)=>res.json(await buscarPerguntas())));
app.post('/api/perguntas',auth,wrap(async(req,res)=>{
  const titulo=txt(req.body.titulo),descricao=txt(req.body.descricao),materia=txt(req.body.materia);
  if (titulo.length<10 || titulo.length>120 || descricao.length<15 || descricao.length>1200 || !materia || materia.length>50)
    return mensagem(res,400,'Confira o título, descrição e matéria da pergunta.');
  const [r]=await pool.execute('INSERT INTO perguntas(usuario_id,materia,titulo,descricao) VALUES (?,?,?,?)',
    [req.usuarioId,materia,titulo,descricao]);
  res.status(201).json({id:String(r.insertId)});
}));
// Editar não muda autor, data, respostas ou votos; somente o dono pode editar.
app.patch('/api/perguntas/:id',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)) return mensagem(res,400,'Pergunta inválida.');
  const titulo=txt(req.body.titulo),descricao=txt(req.body.descricao),materia=txt(req.body.materia);
  if (titulo.length<10 || titulo.length>120 || descricao.length<15 || descricao.length>1200 || !materia || materia.length>50)
    return mensagem(res,400,'Confira o título, descrição e matéria da pergunta.');
  const [ps]=await pool.execute('SELECT usuario_id FROM perguntas WHERE id=?',[req.params.id]);
  if (!ps.length) return mensagem(res,404,'Pergunta não encontrada.');
  if (ps[0].usuario_id!==req.usuarioId) return mensagem(res,403,'Só o autor pode editar a pergunta.');
  await pool.execute('UPDATE perguntas SET titulo=?,descricao=?,materia=? WHERE id=?',
    [titulo,descricao,materia,req.params.id]);
  res.json({ok:true});
}));
// Exclusão permanente de uma pergunta: somente seu autor pode apagar.
// Remove dependências na mesma transação para funcionar mesmo em bancos antigos sem CASCADE.
app.delete('/api/perguntas/:id',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)) return mensagem(res,400,'Pergunta inválida.');
  const conn=await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [ps]=await conn.execute('SELECT usuario_id FROM perguntas WHERE id=? FOR UPDATE',[req.params.id]);
    if (!ps.length) {await conn.rollback();return mensagem(res,404,'Pergunta não encontrada.');}
    if (ps[0].usuario_id!==req.usuarioId) {await conn.rollback();return mensagem(res,403,'Só o autor pode excluir a pergunta.');}
    await conn.execute('DELETE c FROM curtidas c INNER JOIN respostas r ON r.id=c.resposta_id WHERE r.pergunta_id=?',[req.params.id]);
    await conn.execute('DELETE FROM respostas WHERE pergunta_id=?',[req.params.id]);
    await conn.execute('DELETE FROM notificacoes WHERE pergunta_id=?',[req.params.id]);
    await conn.execute('DELETE FROM salvos WHERE pergunta_id=?',[req.params.id]);
    await conn.execute('DELETE FROM perguntas WHERE id=?',[req.params.id]);
    await conn.commit();res.json({ok:true});
  } catch(err) {await conn.rollback();throw err;} finally {conn.release();}
}));
app.patch('/api/perguntas/:id/respostas/:respostaId',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)||!isId(req.params.respostaId)) return mensagem(res,400,'Identificador inválido.');
  const texto=txt(req.body.texto);
  if (texto.length<10 || texto.length>2000) return mensagem(res,400,'A resposta deve ter entre 10 e 2000 caracteres.');
  const [rs]=await pool.execute('SELECT usuario_id FROM respostas WHERE id=? AND pergunta_id=?',
    [req.params.respostaId,req.params.id]);
  if (!rs.length) return mensagem(res,404,'Resposta não encontrada.');
  if (rs[0].usuario_id!==req.usuarioId) return mensagem(res,403,'Só o autor pode editar sua resposta.');
  await pool.execute('UPDATE respostas SET texto=? WHERE id=? AND pergunta_id=?',
    [texto,req.params.respostaId,req.params.id]);
  res.json({ok:true});
}));
// A resposta só pode ser excluída pela pessoa que a escreveu.
app.delete('/api/perguntas/:id/respostas/:respostaId',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)||!isId(req.params.respostaId)) return mensagem(res,400,'Identificador inválido.');
  const conn=await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rs]=await conn.execute('SELECT usuario_id FROM respostas WHERE id=? AND pergunta_id=? FOR UPDATE',[req.params.respostaId,req.params.id]);
    if (!rs.length) {await conn.rollback();return mensagem(res,404,'Resposta não encontrada.');}
    if (rs[0].usuario_id!==req.usuarioId) {await conn.rollback();return mensagem(res,403,'Só o autor pode excluir sua resposta.');}
    await conn.execute('DELETE FROM notificacoes WHERE resposta_id=?',[req.params.respostaId]);
    await conn.execute('DELETE FROM curtidas WHERE resposta_id=?',[req.params.respostaId]);
    await conn.execute('DELETE FROM respostas WHERE id=? AND pergunta_id=?',[req.params.respostaId,req.params.id]);
    await conn.commit();res.json({ok:true});
  } catch(err) {await conn.rollback();throw err;} finally {conn.release();}
}));
app.post('/api/perguntas/:id/respostas',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)) return mensagem(res,400,'Pergunta inválida.');
  const texto=txt(req.body.texto);
  if (texto.length<10 || texto.length>2000) return mensagem(res,400,'A resposta deve ter entre 10 e 2000 caracteres.');
  const [perguntas]=await pool.execute('SELECT usuario_id FROM perguntas WHERE id=?',[req.params.id]);
  if (!perguntas.length) return mensagem(res,404,'Pergunta não encontrada.');
  if (perguntas[0].usuario_id===req.usuarioId) return mensagem(res,403,'Você não pode responder à própria pergunta.');
  const conn=await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [r]=await conn.execute('INSERT INTO respostas(pergunta_id,usuario_id,texto) VALUES (?,?,?)',[req.params.id,req.usuarioId,texto]);
    await notificar(conn,perguntas[0].usuario_id,req.usuarioId,req.params.id,r.insertId,'resposta');
    await conn.commit();res.status(201).json({id:String(r.insertId)});
  } catch(err) {await conn.rollback();throw err;} finally {conn.release();}
}));
app.patch('/api/perguntas/:id/respostas/:respostaId/melhor',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)||!isId(req.params.respostaId)) return mensagem(res,400,'Identificador inválido.');
  const conn=await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [perguntas]=await conn.execute('SELECT usuario_id FROM perguntas WHERE id=? FOR UPDATE',[req.params.id]);
    if (!perguntas.length) {await conn.rollback();return mensagem(res,404,'Pergunta não encontrada.');}
    if (perguntas[0].usuario_id!==req.usuarioId) {await conn.rollback();return mensagem(res,403,'Só o autor pode escolher a melhor resposta.');}
    const [rs]=await conn.execute('SELECT id,usuario_id,melhor FROM respostas WHERE id=? AND pergunta_id=?',[req.params.respostaId,req.params.id]);
    if (!rs.length) {await conn.rollback();return mensagem(res,404,'Resposta não encontrada.');}
    await conn.execute('UPDATE respostas SET melhor=FALSE WHERE pergunta_id=?',[req.params.id]);
    await conn.execute('UPDATE respostas SET melhor=TRUE WHERE id=?',[req.params.respostaId]);
    if (!rs[0].melhor) await notificar(conn,rs[0].usuario_id,req.usuarioId,req.params.id,req.params.respostaId,'solucao');
    await conn.commit(); res.json({ok:true});
  } catch(err) {await conn.rollback();throw err;} finally {conn.release();}
}));
// Desfaz a marcação de solução sem excluir a resposta. Só o dono da pergunta pode fazer isso.
app.delete('/api/perguntas/:id/respostas/:respostaId/melhor',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)||!isId(req.params.respostaId)) return mensagem(res,400,'Identificador inválido.');
  const [ps]=await pool.execute('SELECT usuario_id FROM perguntas WHERE id=?',[req.params.id]);
  if (!ps.length) return mensagem(res,404,'Pergunta não encontrada.');
  if (ps[0].usuario_id!==req.usuarioId) return mensagem(res,403,'Só o autor pode remover a solução.');
  const [resultado]=await pool.execute('UPDATE respostas SET melhor=FALSE WHERE id=? AND pergunta_id=? AND melhor=TRUE',[req.params.respostaId,req.params.id]);
  if (!resultado.affectedRows) return mensagem(res,404,'Esta resposta não está marcada como solução.');
  res.json({ok:true});
}));
app.post('/api/respostas/:id/curtir',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)) return mensagem(res,400,'Resposta inválida.');
  const conn=await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [rs]=await conn.execute('SELECT usuario_id,pergunta_id FROM respostas WHERE id=?',[req.params.id]);
    if (!rs.length) {await conn.rollback();return mensagem(res,404,'Resposta não encontrada.');}
    if (rs[0].usuario_id===req.usuarioId) {await conn.rollback();return mensagem(res,403,'Não é possível curtir sua própria resposta.');}
    const [atual]=await conn.execute('SELECT 1 FROM curtidas WHERE resposta_id=? AND usuario_id=?',[req.params.id,req.usuarioId]);
    if (atual.length) await conn.execute('DELETE FROM curtidas WHERE resposta_id=? AND usuario_id=?',[req.params.id,req.usuarioId]);
    else {
      const [insert]=await conn.execute('INSERT IGNORE INTO curtidas(resposta_id,usuario_id) VALUES (?,?)',[req.params.id,req.usuarioId]);
      if (insert.affectedRows) await notificar(conn,rs[0].usuario_id,req.usuarioId,rs[0].pergunta_id,req.params.id,'curtida');
    }
    await conn.commit();res.json({curtido:!atual.length});
  } catch(err) {await conn.rollback();throw err;} finally {conn.release();}
}));
app.get('/api/me/salvos',auth,wrap(async(req,res)=>{
  const [rs]=await pool.execute('SELECT pergunta_id FROM salvos WHERE usuario_id=?',[req.usuarioId]);
  res.json(rs.map(r=>String(r.pergunta_id)));
}));
app.post('/api/perguntas/:id/salvar',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)) return mensagem(res,400,'Pergunta inválida.');
  const [ps]=await pool.execute('SELECT id FROM perguntas WHERE id=?',[req.params.id]);
  if (!ps.length) return mensagem(res,404,'Pergunta não encontrada.');
  const [atual]=await pool.execute('SELECT 1 FROM salvos WHERE usuario_id=? AND pergunta_id=?',[req.usuarioId,req.params.id]);
  if (atual.length) await pool.execute('DELETE FROM salvos WHERE usuario_id=? AND pergunta_id=?',[req.usuarioId,req.params.id]);
  else await pool.execute('INSERT IGNORE INTO salvos(usuario_id,pergunta_id) VALUES (?,?)',[req.usuarioId,req.params.id]);
  res.json({salvo:!atual.length});
}));
app.get('/api/ranking',wrap(async(req,res)=>{
  const [rows]=await pool.query(`SELECT u.id,u.nome,f.versao AS fotoVersao,
    (COUNT(DISTINCT r.id)*2 + COUNT(DISTINCT CASE WHEN r.melhor=1 THEN r.id END)*10) AS xp
    FROM usuarios u LEFT JOIN respostas r ON r.usuario_id=u.id LEFT JOIN fotos_perfil f ON f.usuario_id=u.id
    GROUP BY u.id,u.nome,f.versao ORDER BY xp DESC,u.nome ASC LIMIT 50`);
  res.json(rows.map(r=>({id:r.id,nome:r.nome,fotoPerfil:urlFoto(r.id,r.fotoVersao),xp:Number(r.xp)})));
}));
app.use((err,req,res,next)=>{
  console.error(err);
  if (err.type==='entity.too.large') return mensagem(res,413,'Imagem grande demais. Escolha uma foto menor.');
  if (err instanceof SyntaxError && err.status===400) return mensagem(res,400,'JSON inválido.');
  return mensagem(res,500,'Erro interno no servidor. Verifique o terminal da API.');
});
const port=Number(process.env.PORT||3001);
Promise.all([prepararFotos(),prepararNotificacoes()]).then(()=>{
  app.listen(port,'0.0.0.0',()=>console.log(`Eureka API escutando na porta ${port}`));
}).catch(erro=>{
  console.error('Falha ao preparar as tabelas do banco:',erro);process.exit(1);
});
