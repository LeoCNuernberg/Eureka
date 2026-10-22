import React, { createContext, useContext, useEffect, useState } from 'react';
import { Platform } from 'react-native';
import { api } from '../services/api';

export const materias = ['Todas','Matemática','Português','História','Geografia','Biologia','Física','Química','Programação','Outras'];
export type Resposta = { id:string; autorId:number; autor:string; texto:string; curtidas:string[]; melhor:boolean; criadaEm:string };
export type Pergunta = { id:string; autorId:number; autor:string; materia:string; titulo:string; descricao:string; criadaEm:string; respostas:Resposta[] };
export type Usuario = { id:number; nome:string; email:string };
export type Classificado = { id:number; nome:string; xp:number };
type Autenticacao = { usuario:Usuario; token:string };
type EurekaContextType = {
  usuario:Usuario | null;
  perguntas:Pergunta[];
  salvos:string[];
  ranking:Classificado[];
  carregando:boolean;
  erroConexao:string;
  cadastrar:(nome:string,email:string,senha:string)=>Promise<void>;
  login:(email:string,senha:string)=>Promise<void>;
  sair:()=>void;
  recarregar:()=>Promise<void>;
  publicar:(titulo:string,descricao:string,materia:string)=>Promise<string>;
  responder:(id:string,texto:string)=>Promise<void>;
  melhorResposta:(perguntaId:string,respostaId:string)=>Promise<void>;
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
  const [ranking,setRanking]=useState<Classificado[]>([]);
  const [carregando,setCarregando]=useState(true);
  const [erroConexao,setErroConexao]=useState('');
  const usuario=sessao?.usuario || null;
  const token=sessao?.token || null;

  useEffect(()=>salvarSessao(sessao),[sessao]);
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
  function sair() {setSessao(null);setSalvos([]);}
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
  async function melhorResposta(perguntaId:string,respostaId:string) {
    try {
      await api(`/perguntas/${perguntaId}/respostas/${respostaId}/melhor`,{method:'PATCH'},token);
      await recarregar();
    } catch(err) {setErroConexao(err instanceof Error?err.message:'Não foi possível marcar a solução.');}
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
  const value:EurekaContextType={usuario,perguntas,salvos,ranking,carregando,erroConexao,cadastrar,login,sair,recarregar,publicar,responder,melhorResposta,curtir,salvar,pontos,respostasEnviadas,solucoes};
  return <EurekaContext.Provider value={value}>{children}</EurekaContext.Provider>;
}
export function useEureka() {
  const contexto=useContext(EurekaContext);
  if(!contexto)throw new Error('useEureka precisa estar dentro do EurekaProvider');
  return contexto;
}
