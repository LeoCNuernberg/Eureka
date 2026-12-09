import React, { useState } from 'react';
import { Alert, Platform, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { materias, useEureka } from '../../../../context/EurekaContext';
import { cores } from '../../../../theme/cores';
import { TelaEureka, Cabecalho, Tag, comuns } from '../../../../components/TelaEureka';
import FotoPerfil from '../../../../components/FotoPerfil';

export default function DetalhePergunta() {
  const {id}=useLocalSearchParams<{id:string}>();
  const router=useRouter();
  const {perguntas,usuario,salvos,salvar,responder,editarPergunta,editarResposta,curtir,melhorResposta,removerMelhorResposta,excluirPergunta,excluirResposta}=useEureka();
  const [texto,setTexto]=useState('');
  const [erro,setErro]=useState('');
  const [erroAcao,setErroAcao]=useState('');
  const [enviando,setEnviando]=useState(false);
  const [operacao,setOperacao]=useState('');
  const [editandoPergunta,setEditandoPergunta]=useState(false);
  const [tituloEdicao,setTituloEdicao]=useState('');
  const [descricaoEdicao,setDescricaoEdicao]=useState('');
  const [materiaEdicao,setMateriaEdicao]=useState('');
  const [respostaEditando,setRespostaEditando]=useState<string|null>(null);
  const [textoEdicaoResposta,setTextoEdicaoResposta]=useState('');
  const pergunta=perguntas.find(p=>p.id===id);

  // Alert.alert não está disponível no navegador: usar a confirmação nativa de cada plataforma.
  function confirmarExclusao(mensagem:string,acao:()=>Promise<void>) {
    if(operacao)return;
    if(Platform.OS==='web') {
      if(typeof window!=='undefined' && window.confirm(mensagem))void acao();
    } else {
      Alert.alert('Confirmar exclusão',mensagem,[
        {text:'Cancelar',style:'cancel'},
        {text:'Excluir',style:'destructive',onPress:()=>{void acao();}},
      ]);
    }
  }
  async function executar(chave:string,acao:()=>Promise<void>) {
    if(operacao)return;
    setOperacao(chave);setErroAcao('');
    try {await acao();}
    catch(e) {setErroAcao(e instanceof Error?e.message:'Não foi possível concluir a ação.');}
    finally {setOperacao('');}
  }
  async function apagarPergunta() {
    if(!pergunta)return;
    await executar('pergunta',async()=>{
      await excluirPergunta(pergunta.id);
      router.replace('/(tabs)/principal');
    });
  }
  async function apagarResposta(respostaId:string) {
    if(!pergunta)return;
    await executar(`excluir-${respostaId}`,()=>excluirResposta(pergunta.id,respostaId));
  }
  async function alterarMelhor(respostaId:string,jaEhMelhor:boolean) {
    if(!pergunta)return;
    await executar(`melhor-${respostaId}`,()=>jaEhMelhor
      ? removerMelhorResposta(pergunta.id,respostaId)
      : melhorResposta(pergunta.id,respostaId));
  }
  function iniciarEdicaoPergunta() {
    if(!pergunta)return;
    setTituloEdicao(pergunta.titulo);setDescricaoEdicao(pergunta.descricao);
    setMateriaEdicao(pergunta.materia);setEditandoPergunta(true);setErroAcao('');
  }
  async function salvarEdicaoPergunta() {
    if(!pergunta)return;
    if(tituloEdicao.trim().length<10||descricaoEdicao.trim().length<15){
      setErroAcao('O título precisa de 10 caracteres e a descrição de 15.');return;
    }
    await executar('editar-pergunta',async()=>{
      await editarPergunta(pergunta.id,tituloEdicao,descricaoEdicao,materiaEdicao);
      setEditandoPergunta(false);
    });
  }
  async function salvarEdicaoResposta(respostaId:string) {
    if(!pergunta)return;
    if(textoEdicaoResposta.trim().length<10){setErroAcao('A resposta precisa ter pelo menos 10 caracteres.');return;}
    await executar(`editar-${respostaId}`,async()=>{
      await editarResposta(pergunta.id,respostaId,textoEdicaoResposta);
      setRespostaEditando(null);setTextoEdicaoResposta('');
    });
  }
  async function enviar(){
    if(!pergunta)return;
    if(!usuario){router.push('/(tabs)/login');return;}
    if(pergunta.autorId===usuario.id){setErro('Você não pode responder à própria pergunta.');return;}
    if(texto.trim().length<10){setErro('Explique sua resposta com pelo menos 10 caracteres.');return;}
    setEnviando(true);setErro('');
    try{await responder(pergunta.id,texto);setTexto('');}
    catch(e){setErro(e instanceof Error?e.message:'Erro ao enviar resposta.');}
    finally{setEnviando(false);}
  }

  if(!pergunta)return <TelaEureka>
    <Cabecalho titulo="Pergunta não encontrada" voltar/>
    <Text style={[comuns.texto,{marginBottom:15}]}>Esta pergunta pode ter sido excluída.</Text>
    <TouchableOpacity style={comuns.botao} onPress={()=>router.replace('/(tabs)/principal')}><Text style={comuns.botaoTexto}>Voltar ao feed</Text></TouchableOpacity>
  </TelaEureka>;

  const salva=salvos.includes(pergunta.id);
  const ehAutor=pergunta.autorId===usuario?.id;
  return <TelaEureka>
    <Cabecalho titulo="Discussão" subtitulo="Toda resposta pode fazer a diferença." voltar/>
    <View style={comuns.cartao}>
      <View style={styles.topo}>
        <Tag texto={pergunta.materia}/>
        <TouchableOpacity accessibilityLabel={salva?'Remover dos salvos':'Salvar pergunta'} onPress={()=>salvar(pergunta.id)} style={styles.acaoSalvar}>
          <Ionicons name={salva?'bookmark':'bookmark-outline'} size={24} color={cores.amarelo}/>
          <Text style={[styles.acaoSalvarTexto,salva&&styles.acaoSalvarTextoAtivo]}>{salva?'Salvo':'Salvar'}</Text>
        </TouchableOpacity>
      </View>
      {editandoPergunta ? <View style={styles.formEdicao}>
        <Text style={styles.labelEdicao}>Título</Text>
        <TextInput style={comuns.campo} value={tituloEdicao} onChangeText={setTituloEdicao} maxLength={120} placeholder="Título da pergunta"/>
        <Text style={styles.labelEdicao}>Descrição</Text>
        <TextInput style={[comuns.campo,{minHeight:110}]} multiline textAlignVertical="top" value={descricaoEdicao} onChangeText={setDescricaoEdicao} maxLength={1200} placeholder="Explique sua dúvida"/>
        <Text style={styles.labelEdicao}>Matéria</Text>
        <View style={styles.materias}>{materias.slice(1).map(m=><TouchableOpacity key={m} onPress={()=>setMateriaEdicao(m)} style={[styles.chip,materiaEdicao===m&&styles.chipAtivo]}><Text style={[styles.chipTexto,materiaEdicao===m&&styles.chipTextoAtivo]}>{m}</Text></TouchableOpacity>)}</View>
        <View style={styles.edicaoAcoes}>
          <TouchableOpacity disabled={!!operacao} style={comuns.botaoSalvar} onPress={()=>{void salvarEdicaoPergunta();}}><Ionicons name="save-outline" size={17} color={cores.branco}/><Text style={comuns.botaoSalvarTexto}>{operacao==='editar-pergunta'?'Salvando...':'Salvar alterações'}</Text></TouchableOpacity>
          <TouchableOpacity disabled={!!operacao} style={styles.cancelar} onPress={()=>{setEditandoPergunta(false);setErroAcao('');}}><Text style={styles.cancelarTexto}>Cancelar</Text></TouchableOpacity>
        </View>
      </View> : <><Text style={styles.titulo}>{pergunta.titulo}</Text><Text style={styles.descricao}>{pergunta.descricao}</Text></>}
      <View style={styles.linha}>
        <FotoPerfil nome={pergunta.autor} fotoPerfil={pergunta.autorFoto} tamanho={32}/>
        <Text style={styles.meta}>{pergunta.autor} · {pergunta.criadaEm}</Text>
      </View>
      {ehAutor&&!editandoPergunta&&<View style={styles.acoesDono}>
        <TouchableOpacity style={styles.editarAcao} disabled={!!operacao} onPress={iniciarEdicaoPergunta}>
          <Ionicons name="create-outline" size={16} color={cores.azul}/><Text style={styles.editarTexto}>Editar pergunta</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.excluirPergunta} disabled={!!operacao}
          onPress={()=>confirmarExclusao('Excluir esta pergunta e todas as respostas? Essa ação não pode ser desfeita.',apagarPergunta)}>
          <Ionicons name="trash-outline" size={16} color={cores.vermelho}/>
          <Text style={styles.excluirTexto}>{operacao==='pergunta'?'Excluindo...':'Excluir pergunta'}</Text>
        </TouchableOpacity>
      </View>}
    </View>
    {!!erroAcao&&<Text style={styles.erroAcao}>{erroAcao}</Text>}
    <View style={styles.secao}>
      <Text style={styles.subtitulo}>{pergunta.respostas.length} {pergunta.respostas.length===1?'resposta':'respostas'}</Text>
      {pergunta.respostas.some(r=>r.melhor)&&<Tag texto="Com solução"/>}
    </View>
    {pergunta.respostas.length===0&&<View style={[comuns.cartao,{alignItems:'center',padding:25}]}>
      <Ionicons name="chatbubble-ellipses-outline" size={34} color={cores.azul}/>
      <Text style={[comuns.texto,{marginTop:9,textAlign:'center'}]}>Ainda não há respostas. Seja a primeira pessoa a ajudar!</Text>
    </View>}
    {pergunta.respostas.map(resposta=><View key={resposta.id} style={comuns.cartao}>
      <View style={styles.respostaTopo}>
        <FotoPerfil nome={resposta.autor} fotoPerfil={resposta.autorFoto} tamanho={32}/>
        <View style={{flex:1}}><Text style={styles.autor}>{resposta.autor}</Text><Text style={styles.meta}>{resposta.criadaEm}</Text></View>
        {resposta.melhor&&<View style={styles.melhor}>
          <Ionicons name="checkmark-circle" size={15} color={cores.verdeSolucao}/>
          <Text style={styles.melhorTexto}>Melhor resposta</Text>
        </View>}
      </View>
      {respostaEditando===resposta.id ? <View style={styles.formEdicao}>
        <Text style={styles.labelEdicao}>Editar sua resposta</Text>
        <TextInput style={[comuns.campo,{minHeight:100}]} multiline textAlignVertical="top" maxLength={2000} value={textoEdicaoResposta} onChangeText={setTextoEdicaoResposta}/>
        <View style={styles.edicaoAcoes}>
          <TouchableOpacity disabled={!!operacao} style={comuns.botaoSalvar} onPress={()=>{void salvarEdicaoResposta(resposta.id);}}><Ionicons name="save-outline" color={cores.branco} size={17}/><Text style={comuns.botaoSalvarTexto}>{operacao===`editar-${resposta.id}`?'Salvando...':'Salvar resposta'}</Text></TouchableOpacity>
          <TouchableOpacity disabled={!!operacao} style={styles.cancelar} onPress={()=>{setRespostaEditando(null);setErroAcao('');}}><Text style={styles.cancelarTexto}>Cancelar</Text></TouchableOpacity>
        </View>
      </View> : <Text style={styles.respostaTexto}>{resposta.texto}</Text>}
      <View style={styles.acoes}>
        <TouchableOpacity style={styles.acao} disabled={!!operacao} onPress={()=>curtir(pergunta.id,resposta.id)}>
          <Ionicons name={resposta.curtidas.includes(String(usuario?.id||'visitante'))?'heart':'heart-outline'} color={cores.coracao} size={18}/>
          <Text style={styles.acaoTexto}>{resposta.curtidas.length} útil</Text>
        </TouchableOpacity>
        {ehAutor&&<TouchableOpacity style={styles.acao} disabled={!!operacao} onPress={()=>alterarMelhor(resposta.id,resposta.melhor)}>
          <Ionicons name={resposta.melhor?'checkmark-circle':'checkmark-circle-outline'} size={20} color={cores.verdeSolucao}/>
          <Text style={[styles.acaoTexto,styles.acaoTextoSolucao,resposta.melhor&&styles.acaoTextoSolucaoAtiva]}>{operacao===`melhor-${resposta.id}`?'Salvando...':resposta.melhor?'Solução marcada':'Marcar solução'}</Text>
        </TouchableOpacity>}
        {usuario?.id===resposta.autorId&&respostaEditando!==resposta.id&&<TouchableOpacity style={styles.acao} disabled={!!operacao}
          onPress={()=>{setRespostaEditando(resposta.id);setTextoEdicaoResposta(resposta.texto);setErroAcao('');}}>
          <Ionicons name="create-outline" size={17} color={cores.azul}/><Text style={styles.editarTexto}>Editar</Text>
        </TouchableOpacity>}
        {usuario?.id===resposta.autorId&&<TouchableOpacity style={styles.acao} disabled={!!operacao}
          onPress={()=>confirmarExclusao('Excluir sua resposta? Essa ação não pode ser desfeita.',()=>apagarResposta(resposta.id))}>
          <Ionicons name="trash-outline" size={17} color={cores.vermelho}/>
          <Text style={styles.excluirTexto}>{operacao===`excluir-${resposta.id}`?'Excluindo...':'Excluir'}</Text>
        </TouchableOpacity>}
      </View>
    </View>)}
    <View style={[comuns.cartao,{marginTop:8}]}>
      <Text style={styles.subtitulo}>Sua contribuição</Text>
      {ehAutor?<Text style={[comuns.texto,{marginTop:12}]}>Você criou esta dúvida. Acompanhe as respostas dos colegas e marque a melhor solução!</Text>:
      <>
        <Text style={[comuns.leve,{marginVertical:12}]}>Explique com suas palavras. Respostas úteis ajudam a comunidade e rendem XP.</Text>
        <TextInput multiline textAlignVertical="top" value={texto} onChangeText={setTexto} style={[comuns.campo,{minHeight:125}]} placeholder="Escreva sua resposta aqui..." placeholderTextColor="#97A5B0" maxLength={2000}/>
        {!!erro&&<Text style={styles.erro}>{erro}</Text>}
        <TouchableOpacity style={[comuns.botao,{marginTop:13}]} onPress={enviar} disabled={enviando}>
          <Ionicons name="send-outline" size={17} color={cores.branco}/><Text style={comuns.botaoTexto}>{enviando?'Enviando...':'Publicar resposta'}</Text>
        </TouchableOpacity>
      </>}
    </View>
  </TelaEureka>;
}
const styles=StyleSheet.create({
  topo:{flexDirection:'row',justifyContent:'space-between',alignItems:'center'},
  acaoSalvar:{flexDirection:'row',alignItems:'center',gap:6,paddingVertical:4},
  acaoSalvarTexto:{fontSize:12,fontWeight:'800',color:cores.amarelo},
  acaoSalvarTextoAtivo:{color:cores.amarelo},
  titulo:{fontSize:23,color:cores.navy,lineHeight:30,fontWeight:'900',marginTop:18,marginBottom:12},
  descricao:{fontSize:15,color:cores.texto,lineHeight:24},
  linha:{flexDirection:'row',alignItems:'center',gap:8,marginTop:18,paddingTop:14},
  meta:{fontSize:11,color:cores.secundario},
  secao:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',marginVertical:8},
  subtitulo:{fontSize:17,fontWeight:'900',color:cores.navy},
  respostaTopo:{flexDirection:'row',gap:9,alignItems:'center'},
  autor:{fontSize:13,color:cores.navy,fontWeight:'800'},
  respostaTexto:{fontSize:14,color:cores.texto,lineHeight:23,marginTop:15},
  melhor:{flexDirection:'row',gap:4,alignItems:'center',paddingVertical:6},
  melhorTexto:{fontSize:10,fontWeight:'800',color:cores.verdeSolucaoTexto},
  acoes:{flexDirection:'row',flexWrap:'wrap',gap:20,marginTop:17,paddingTop:12},
  acao:{flexDirection:'row',gap:6,alignItems:'center'},
  acaoTexto:{fontSize:11,color:cores.azul,fontWeight:'800'},
  acaoTextoSolucao:{color:cores.verdeSolucaoTexto},
  acaoTextoSolucaoAtiva:{color:cores.verdeSolucaoTexto},
  excluirPergunta:{flexDirection:'row',gap:6,alignItems:'center',paddingVertical:8},
  acoesDono:{flexDirection:'row',flexWrap:'wrap',gap:17,marginTop:15},
  editarAcao:{flexDirection:'row',gap:6,alignItems:'center',paddingVertical:8},
  editarTexto:{fontSize:11,color:cores.azul,fontWeight:'800'},
  formEdicao:{gap:10,marginTop:15},labelEdicao:{color:cores.navy,fontWeight:'800',fontSize:12},
  edicaoAcoes:{flexDirection:'row',alignItems:'center',flexWrap:'wrap',gap:12,marginTop:8},
  cancelar:{padding:9},cancelarTexto:{color:cores.secundario,fontSize:12,fontWeight:'800'},
  materias:{flexDirection:'row',flexWrap:'wrap',gap:7},
  chip:{paddingHorizontal:11,paddingVertical:7,borderRadius:20,backgroundColor:cores.azulClaro},
  chipAtivo:{backgroundColor:cores.azul},chipTexto:{fontSize:11,fontWeight:'700',color:cores.azul},
  chipTextoAtivo:{color:cores.branco},
  excluirTexto:{fontSize:11,color:cores.vermelho,fontWeight:'800'},
  erro:{fontSize:12,color:cores.vermelho,marginTop:8},
  erroAcao:{fontSize:12,color:cores.vermelho,marginBottom:10},
});
