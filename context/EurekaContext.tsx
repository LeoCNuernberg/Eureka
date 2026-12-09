import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { api } from '../services/api';

export const materias = ['Todas','Matemática','Português','História','Geografia','Biologia','Física','Química','Programação','Outras'];
export type Resposta = { id:string; autorId:number; autor:string; autorFoto?:string|null; texto:string; curtidas:string[]; melhor:boolean; criadaEm:string };
export type Pergunta = { id:string; autorId:number; autor:string; autorFoto?:string|null; materia:string; titulo:string; descricao:string; criadaEm:string; respostas:Resposta[] };
export type Usuario = { id:number; nome:string; email:string; fotoPerfil?:string|null };
export type Notificacao = { id:string; tipo:'resposta'|'solucao'|'curtida'; perguntaId:string; respostaId:string|null; lida:boolean; criadaEm:string; autor:string; perguntaTitulo:string|null };
export type Classificado = { id:number; nome:string; xp:number; fotoPerfil?:string|null };
type Autenticacao = { usuario:Usuario; token:string };
type EurekaContextType = {
  usuario:Usuario | null;
  perguntas:Pergunta[];
  salvos:string[];
  notificacoes:Notificacao[];
  naoLidas:number;
  recarregarNotificacoes:()=>Promise<void>;
  marcarNotificacaoLida:(id:string)=>Promise<void>;
  marcarTodasLidas:()=>Promise<void>;
  ranking:Classificado[];
  carregando:boolean;
  erroConexao:string;
  cadastrar:(nome:string,email:string,senha:string)=>Promise<void>;
  login:(email:string,senha:string)=>Promise<void>;
  sair:()=>void;
  salvarFoto:(base64:string)=>Promise<void>;
  removerFoto:()=>Promise<void>;
  editarPerfil:(nome:string,email:string,senhaAtual:string,senhaNova?:string)=>Promise<void>;
  excluirConta:(senhaAtual:string)=>Promise<void>;
  recarregar:()=>Promise<void>;
  publicar:(titulo:string,descricao:string,materia:string)=>Promise<string>;
  responder:(id:string,texto:string)=>Promise<void>;
  editarPergunta:(id:string,titulo:string,descricao:string,materia:string)=>Promise<void>;
  editarResposta:(perguntaId:string,respostaId:string,texto:string)=>Promise<void>;
  melhorResposta:(perguntaId:string,respostaId:string)=>Promise<void>;
  removerMelhorResposta:(perguntaId:string,respostaId:string)=>Promise<void>;
  excluirPergunta:(id:string)=>Promise<void>;
  excluirResposta:(perguntaId:string,respostaId:string)=>Promise<void>;
  curtir:(perguntaId:string,respostaId:string)=>Promise<void>;
  salvar:(id:string)=>Promise<void>;
  pontos:number;
  respostasEnviadas:number;
  solucoes:number;
};

function lerSessao():Autenticacao | null {
  if (Platform.OS!=='web' || typeof window==='undefined') return null;
  try {
    const salvo=window.localStorage.getItem('eureka.sessao');
    const dados=salvo ? JSON.parse(salvo) as Autenticacao : null;
    return dados?.usuario?.id && dados?.token ? dados : null;
  } catch { return null; }
}
function salvarSessao(sessao:Autenticacao|null) {
  if (Platform.OS!=='web' || typeof window==='undefined') return;
  try {
    if (sessao) window.localStorage.setItem('eureka.sessao',JSON.stringify(sessao));
    else window.localStorage.removeItem('eureka.sessao');
    // Apaga apenas a antiga sessão fictícia, sem afetar as perguntas do banco.
    window.localStorage.removeItem('eureka.usuario');
  } catch { /* navegador sem armazenamento */ }
}
function dataTexto(valor:string) {
  if (!valor) return 'Agora';
  const data=new Date(valor);
  return Number.isNaN(data.getTime()) ? valor : data.toLocaleDateString('pt-BR');
}
function formatar(perguntas:Pergunta[]):Pergunta[] {
  return perguntas.map(p=>({...p,criadaEm:dataTexto(p.criadaEm),respostas:p.respostas.map(r=>({...r,criadaEm:dataTexto(r.criadaEm)}))}));
}

const EurekaContext=createContext<EurekaContextType|undefined>(undefined);
export function EurekaProvider({children}:{children:React.ReactNode}) {
  const [sessao,setSessao]=useState<Autenticacao|null>(lerSessao);
  const [perguntas,setPerguntas]=useState<Pergunta[]>([]);
  const [salvos,setSalvos]=useState<string[]>([]);
  const [notificacoes,setNotificacoes]=useState<Notificacao[]>([]);
  const [ranking,setRanking]=useState<Classificado[]>([]);
  const [carregando,setCarregando]=useState(true);
  const [erroConexao,setErroConexao]=useState('');
  const usuario=sessao?.usuario || null;
  const token=sessao?.token || null;

  useEffect(()=>salvarSessao(sessao),[sessao]);
  async function recarregarNotificacoes() {
    if (!token) {setNotificacoes([]);return;}
    const ns=await api<Notificacao[]>('/me/notificacoes',{},token);
    setNotificacoes(ns);
  }
  async function marcarNotificacaoLida(id:string) {
    if (!token) return;
    await api(`/me/notificacoes/${id}/lida`,{method:'PATCH'},token);
    setNotificacoes(atual=>atual.map(n=>n.id===id ? {...n,lida:true}:n));
  }
  async function marcarTodasLidas() {
    if (!token) return;
    await api('/me/notificacoes/lidas',{method:'PATCH'},token);
    setNotificacoes(atual=>atual.map(n=>({...n,lida:true})));
  }
  // Sincronização periódica enquanto o site está aberto; não exige notificações do navegador.
  useEffect(()=>{
    if (!token) {setNotificacoes([]);return;}
    void api<Notificacao[]>('/me/notificacoes',{},token).then(setNotificacoes).catch(()=>{});
    const intervalo=setInterval(()=>{
      void api<Notificacao[]>('/me/notificacoes',{},token).then(setNotificacoes).catch(()=>{});
    },30000);
    return ()=>clearInterval(intervalo);
  },[token]);
  async function recarregar() {
    try {
      const [ps,rs]=await Promise.all([
        api<Pergunta[]>('/perguntas'),
        api<Classificado[]>('/ranking'),
      ]);
      setPerguntas(formatar(ps));setRanking(rs);setErroConexao('');
    } catch(err) {
      setErroConexao(err instanceof Error ? err.message : 'Erro ao carregar perguntas.');
      throw err;
    }
  }
  useEffect(()=>{
    let cancelado=false;
    setCarregando(true);
    Promise.all([
      api<Pergunta[]>('/perguntas'),
      api<Classificado[]>('/ranking'),
      token ? api<string[]>('/me/salvos',{},token) : Promise.resolve([] as string[]),
    ]).then(([ps,rs,ss])=>{
      if(cancelado)return;
      setPerguntas(formatar(ps));setRanking(rs);setSalvos(ss);setErroConexao('');
    }).catch(err=>{
      if(!cancelado)setErroConexao(err instanceof Error ? err.message : 'Não foi possível conectar à API.');
    }).finally(()=>{if(!cancelado)setCarregando(false);});
    return ()=>{cancelado=true;};
  },[token]);
  // Atualiza o perfil a partir do banco em cada sessão, mesmo se houve troca de foto noutro dispositivo.
  useEffect(()=>{
    if(!token)return;
    let ativo=true;
    api<Usuario>('/me',{},token).then(atual=>{
      if(ativo)setSessao(anterior=>anterior?.token===token ? {...anterior,usuario:atual}:anterior);
    }).catch(()=>{});
    return ()=>{ativo=false;};
  },[token]);
  async function salvarFoto(base64:string) {
    if(!token)throw new Error('Entre na sua conta para alterar a foto.');
    const resposta=await api<{fotoPerfil:string}>('/me/foto',{
      method:'POST',body:JSON.stringify({foto:`data:image/jpeg;base64,${base64}`}),
    },token);
    setSessao(anterior=>anterior?.token===token ? {...anterior,usuario:{...anterior.usuario,fotoPerfil:resposta.fotoPerfil}}:anterior);
    // Reflete o novo avatar também nas perguntas e no ranking imediatamente.
    setPerguntas(atual=>atual.map(p=>({
      ...p,autorFoto:p.autorId===usuario?.id?resposta.fotoPerfil:p.autorFoto,
      respostas:p.respostas.map(r=>r.autorId===usuario?.id ? {...r,autorFoto:resposta.fotoPerfil}:r),
    })));
    setRanking(atual=>atual.map(p=>p.id===usuario?.id ? {...p,fotoPerfil:resposta.fotoPerfil}:p));
  }
  async function removerFoto() {
    if(!token)throw new Error('Entre na sua conta para alterar a foto.');
    await api('/me/foto',{method:'DELETE'},token);
    setSessao(anterior=>anterior?.token===token ? {...anterior,usuario:{...anterior.usuario,fotoPerfil:null}}:anterior);
    setPerguntas(atual=>atual.map(p=>({
      ...p,autorFoto:p.autorId===usuario?.id?null:p.autorFoto,
      respostas:p.respostas.map(r=>r.autorId===usuario?.id ? {...r,autorFoto:null}:r),
    })));
    setRanking(atual=>atual.map(p=>p.id===usuario?.id ? {...p,fotoPerfil:null}:p));
  }
  async function editarPerfil(nome:string,email:string,senhaAtual:string,senhaNova?:string) {
    if(!token)throw new Error('Entre na sua conta para editar o perfil.');
    const atualizado=await api<Usuario>('/me',{
      method:'PATCH',body:JSON.stringify({nome,email,senhaAtual,senhaNova:senhaNova || undefined}),
    },token);
    setSessao(anterior=>anterior?.token===token ? {...anterior,usuario:atualizado}:anterior);
    // Nome atualizado aparece também nas perguntas, respostas e ranking.
    setPerguntas(atual=>atual.map(p=>({
      ...p,autor:p.autorId===atualizado.id?atualizado.nome:p.autor,
      respostas:p.respostas.map(r=>r.autorId===atualizado.id?{...r,autor:atualizado.nome}:r),
    })));
    setRanking(atual=>atual.map(p=>p.id===atualizado.id?{...p,nome:atualizado.nome}:p));
  }
  async function excluirConta(senhaAtual:string) {
    if(!token)throw new Error('Entre na sua conta para excluir o perfil.');
    await api('/me',{method:'DELETE',body:JSON.stringify({senhaAtual})},token);
    setSessao(null);setSalvos([]);setNotificacoes([]);
    // Não reutilizar dados da conta excluída; carrega o feed público atualizado.
    setPerguntas([]);setRanking([]);
    try {await recarregar();} catch { /* conta já foi excluída com sucesso */ }
  }
  async function cadastrar(nome:string,email:string,senha:string) {
    const dados=await api<Autenticacao>('/auth/register',{
      method:'POST',body:JSON.stringify({nome,email,senha}),
    });
    setSessao(dados);
  }
  async function login(email:string,senha:string) {
    const dados=await api<Autenticacao>('/auth/login',{
      method:'POST',body:JSON.stringify({email,senha}),
    });
    setSessao(dados);
  }
  function sair() {setSessao(null);setSalvos([]);setNotificacoes([]);}
  async function publicar(titulo:string,descricao:string,materia:string) {
    if(!token) throw new Error('Entre na sua conta para publicar.');
    const resposta=await api<{id:string}>('/perguntas',{
      method:'POST',body:JSON.stringify({titulo,descricao,materia}),
    },token);
    try {await recarregar();} catch { /* publicação já foi salva; refaz a busca depois */ }
    return resposta.id;
  }
  async function responder(id:string,texto:string) {
    if(!token)throw new Error('Entre na sua conta para responder.');
    await api(`/perguntas/${id}/respostas`,{method:'POST',body:JSON.stringify({texto})},token);
    await recarregar();
  }
  async function editarPergunta(id:string,titulo:string,descricao:string,materia:string) {
    if (!token) throw new Error('Entre na sua conta para editar.');
    await api(`/perguntas/${id}`,{
      method:'PATCH',body:JSON.stringify({titulo,descricao,materia}),
    },token);
    setPerguntas(atual=>atual.map(p=>p.id===id ? {...p,titulo:titulo.trim(),descricao:descricao.trim(),materia:materia.trim()}:p));
    try {await recarregar();} catch { /* edição já foi salva no banco */ }
  }
  async function editarResposta(perguntaId:string,respostaId:string,texto:string) {
    if (!token) throw new Error('Entre na sua conta para editar.');
    await api(`/perguntas/${perguntaId}/respostas/${respostaId}`,{
      method:'PATCH',body:JSON.stringify({texto}),
    },token);
    setPerguntas(atual=>atual.map(p=>p.id===perguntaId ?
      {...p,respostas:p.respostas.map(r=>r.id===respostaId ? {...r,texto:texto.trim()}:r)}:p));
    try {await recarregar();} catch { /* edição já foi salva no banco */ }
  }
  async function melhorResposta(perguntaId:string,respostaId:string) {
    if(!token)throw new Error('Entre na sua conta para marcar uma solução.');
    await api(`/perguntas/${perguntaId}/respostas/${respostaId}/melhor`,{method:'PATCH'},token);
    setPerguntas(atual=>atual.map(p=>p.id===perguntaId ?
      {...p,respostas:p.respostas.map(r=>({...r,melhor:r.id===respostaId}))}:p));
    try {await recarregar();} catch { /* a mudança já foi salva */ }
  }
  async function removerMelhorResposta(perguntaId:string,respostaId:string) {
    if(!token)throw new Error('Entre na sua conta para remover uma solução.');
    await api(`/perguntas/${perguntaId}/respostas/${respostaId}/melhor`,{method:'DELETE'},token);
    setPerguntas(atual=>atual.map(p=>p.id===perguntaId ?
      {...p,respostas:p.respostas.map(r=>r.id===respostaId?{...r,melhor:false}:r)}:p));
    try {await recarregar();} catch { /* a mudança já foi salva */ }
  }
  async function excluirPergunta(id:string) {
    if(!token)throw new Error('Entre na sua conta para excluir a pergunta.');
    await api(`/perguntas/${id}`,{method:'DELETE'},token);
    setPerguntas(atual=>atual.filter(p=>p.id!==id));
    setSalvos(atual=>atual.filter(p=>p!==id));
    try {await recarregar();} catch { /* a exclusão já foi salva */ }
  }
  async function excluirResposta(perguntaId:string,respostaId:string) {
    if(!token)throw new Error('Entre na sua conta para excluir a resposta.');
    await api(`/perguntas/${perguntaId}/respostas/${respostaId}`,{method:'DELETE'},token);
    setPerguntas(atual=>atual.map(p=>p.id===perguntaId ?
      {...p,respostas:p.respostas.filter(r=>r.id!==respostaId)}:p));
    try {await recarregar();} catch { /* a exclusão já foi salva */ }
  }
  async function curtir(_perguntaId:string,respostaId:string) {
    if(!token) {setErroConexao('Entre na sua conta para curtir respostas.');return;}
    try {
      await api(`/respostas/${respostaId}/curtir`,{method:'POST'},token);
      await recarregar();
    } catch(err) {setErroConexao(err instanceof Error?err.message:'Não foi possível curtir.');}
  }
  async function salvar(id:string) {
    if(!token) {setErroConexao('Entre na sua conta para salvar perguntas.');return;}
    try {
      const resultado=await api<{salvo:boolean}>(`/perguntas/${id}/salvar`,{method:'POST'},token);
      setSalvos(anteriores=>resultado.salvo ? [...new Set([...anteriores,id])] : anteriores.filter(x=>x!==id));
    } catch(err) {setErroConexao(err instanceof Error?err.message:'Não foi possível salvar.');}
  }
  const respostasEnviadas=perguntas.reduce((n,p)=>n+p.respostas.filter(r=>r.autorId===usuario?.id).length,0);
  const solucoes=perguntas.reduce((n,p)=>n+p.respostas.filter(r=>r.autorId===usuario?.id&&r.melhor).length,0);
  const pontos=respostasEnviadas*2+solucoes*10;
  const naoLidas=notificacoes.filter(n=>!n.lida).length;
  const value:EurekaContextType={usuario,perguntas,salvos,notificacoes,naoLidas,recarregarNotificacoes,marcarNotificacaoLida,marcarTodasLidas,ranking,carregando,erroConexao,cadastrar,login,sair,salvarFoto,removerFoto,editarPerfil,excluirConta,recarregar,publicar,responder,editarPergunta,editarResposta,melhorResposta,removerMelhorResposta,excluirPergunta,excluirResposta,curtir,salvar,pontos,respostasEnviadas,solucoes};
  return <EurekaContext.Provider value={value}>{children}</EurekaContext.Provider>;
}
export function useEureka() {
  const contexto=useContext(EurekaContext);
  if(!contexto)throw new Error('useEureka precisa estar dentro do EurekaProvider');
  return contexto;
}
