require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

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
app.use(express.json({limit:'32kb'}));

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
    req.usuarioId=Number(payload.sub); next();
  } catch { return mensagem(res,401,'Sessão inválida ou expirada. Entre novamente.'); }
}
function tokenPara(id) {
  return jwt.sign({},process.env.JWT_SECRET,{subject:String(id),expiresIn:'7d',algorithm:'HS256'});
}
async function buscarPerguntas() {
  const [perguntas] = await pool.query(`SELECT p.id,p.usuario_id AS autorId,u.nome AS autor,p.materia,p.titulo,p.descricao,p.data_criacao AS criadaEm
    FROM perguntas p INNER JOIN usuarios u ON u.id=p.usuario_id ORDER BY p.data_criacao DESC,p.id DESC LIMIT 500`);
  if (!perguntas.length) return [];
  const ids=perguntas.map(p=>p.id);
  const [respostas] = await pool.query(`SELECT r.id,r.pergunta_id,r.usuario_id AS autorId,u.nome AS autor,r.texto,r.melhor,r.data_criacao AS criadaEm
    FROM respostas r INNER JOIN usuarios u ON u.id=r.usuario_id WHERE r.pergunta_id IN (?) ORDER BY r.data_criacao ASC,r.id ASC`,[ids]);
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
      id:String(r.id),autorId:r.autorId,autor:r.autor,texto:r.texto,
      melhor:Boolean(r.melhor),curtidas:likes.get(r.id) || [],criadaEm:r.criadaEm,
    });
  }
  return perguntas.map(p=>({
    id:String(p.id),autorId:p.autorId,autor:p.autor,materia:p.materia,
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
    res.status(201).json({usuario:{id:resultado.insertId,nome,email},token:tokenPara(resultado.insertId)});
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
  res.json({usuario:{id:registro.id,nome:registro.nome,email:registro.email},token:tokenPara(registro.id)});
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
app.post('/api/perguntas/:id/respostas',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)) return mensagem(res,400,'Pergunta inválida.');
  const texto=txt(req.body.texto);
  if (texto.length<10 || texto.length>2000) return mensagem(res,400,'A resposta deve ter entre 10 e 2000 caracteres.');
  const [perguntas]=await pool.execute('SELECT usuario_id FROM perguntas WHERE id=?',[req.params.id]);
  if (!perguntas.length) return mensagem(res,404,'Pergunta não encontrada.');
  if (perguntas[0].usuario_id===req.usuarioId) return mensagem(res,403,'Você não pode responder à própria pergunta.');
  const [r]=await pool.execute('INSERT INTO respostas(pergunta_id,usuario_id,texto) VALUES (?,?,?)',[req.params.id,req.usuarioId,texto]);
  res.status(201).json({id:String(r.insertId)});
}));
app.patch('/api/perguntas/:id/respostas/:respostaId/melhor',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)||!isId(req.params.respostaId)) return mensagem(res,400,'Identificador inválido.');
  const conn=await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [perguntas]=await conn.execute('SELECT usuario_id FROM perguntas WHERE id=? FOR UPDATE',[req.params.id]);
    if (!perguntas.length) {await conn.rollback();return mensagem(res,404,'Pergunta não encontrada.');}
    if (perguntas[0].usuario_id!==req.usuarioId) {await conn.rollback();return mensagem(res,403,'Só o autor pode escolher a melhor resposta.');}
    const [rs]=await conn.execute('SELECT id FROM respostas WHERE id=? AND pergunta_id=?',[req.params.respostaId,req.params.id]);
    if (!rs.length) {await conn.rollback();return mensagem(res,404,'Resposta não encontrada.');}
    await conn.execute('UPDATE respostas SET melhor=FALSE WHERE pergunta_id=?',[req.params.id]);
    await conn.execute('UPDATE respostas SET melhor=TRUE WHERE id=?',[req.params.respostaId]);
    await conn.commit(); res.json({ok:true});
  } catch(err) {await conn.rollback();throw err;} finally {conn.release();}
}));
app.post('/api/respostas/:id/curtir',auth,wrap(async(req,res)=>{
  if (!isId(req.params.id)) return mensagem(res,400,'Resposta inválida.');
  const [rs]=await pool.execute('SELECT usuario_id FROM respostas WHERE id=?',[req.params.id]);
  if (!rs.length) return mensagem(res,404,'Resposta não encontrada.');
  if (rs[0].usuario_id===req.usuarioId) return mensagem(res,403,'Não é possível curtir sua própria resposta.');
  const [atual]=await pool.execute('SELECT 1 FROM curtidas WHERE resposta_id=? AND usuario_id=?',[req.params.id,req.usuarioId]);
  if (atual.length) await pool.execute('DELETE FROM curtidas WHERE resposta_id=? AND usuario_id=?',[req.params.id,req.usuarioId]);
  else await pool.execute('INSERT IGNORE INTO curtidas(resposta_id,usuario_id) VALUES (?,?)',[req.params.id,req.usuarioId]);
  res.json({curtido:!atual.length});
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
  const [rows]=await pool.query(`SELECT u.id,u.nome,
    (COUNT(DISTINCT r.id)*2 + COUNT(DISTINCT CASE WHEN r.melhor=1 THEN r.id END)*10) AS xp
    FROM usuarios u LEFT JOIN respostas r ON r.usuario_id=u.id
    GROUP BY u.id,u.nome ORDER BY xp DESC,u.nome ASC LIMIT 50`);
  res.json(rows.map(r=>({id:r.id,nome:r.nome,xp:Number(r.xp)})));
}));
app.use((err,req,res,next)=>{
  console.error(err);
  if (err instanceof SyntaxError && err.status===400) return mensagem(res,400,'JSON inválido.');
  return mensagem(res,500,'Erro interno no servidor. Verifique o terminal da API.');
});
const port=Number(process.env.PORT||3001);
app.listen(port,'0.0.0.0',()=>console.log(`Eureka API escutando na porta ${port}`));
