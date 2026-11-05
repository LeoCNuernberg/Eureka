import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEureka } from '../../../context/EurekaContext';
import { cores } from '../../../theme/cores';
import { TelaEureka, Cabecalho, comuns } from '../../../components/TelaEureka';
import CardPergunta from '../../../components/CardPergunta';
import FotoPerfil from '../../../components/FotoPerfil';
import * as ImagePicker from 'expo-image-picker';
import AjustarFotoPerfil from '../../../components/AjustarFotoPerfil';
export default function Perfil() {
  const router=useRouter();const {usuario,sair,salvarFoto,removerFoto,perguntas,pontos,respostasEnviadas,solucoes,salvos}=useEureka();
  const [alterandoFoto,setAlterandoFoto]=useState(false);
  const [erroFoto,setErroFoto]=useState('');
  const [fotoParaAjustar,setFotoParaAjustar]=useState<ImagePicker.ImagePickerAsset|null>(null);
  const [verTodas,setVerTodas]=useState(false);
  const minhas=perguntas.filter(p=>p.autorId===usuario?.id);
  const perguntasVisiveis=verTodas?minhas:minhas.slice(0,2);
  const nivel=Math.floor(pontos/100)+1;const percentual=(pontos%100);
  async function escolherFoto() {
    if (!usuario || alterandoFoto) return;
    setErroFoto('');
    try {
      if (Platform.OS !== 'web') {
        const permissao=await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!permissao.granted) {setErroFoto('Permita o acesso às fotos para escolher uma imagem.');return;}
      }
      const resultado=await ImagePicker.launchImageLibraryAsync({
        mediaTypes:['images'],allowsEditing:false,quality:1,
      });
      if(resultado.canceled || !resultado.assets?.length)return;
      const foto=resultado.assets[0];
      if(!foto.width || !foto.height)throw new Error('Não foi possível identificar o tamanho da foto.');
      setFotoParaAjustar(foto);
    } catch(err){setErroFoto(err instanceof Error ? err.message:'Não foi possível abrir a foto.');}
  }
  async function confirmarFoto(base64:string) {
    setAlterandoFoto(true);setErroFoto('');
    try {await salvarFoto(base64);setFotoParaAjustar(null);}
    finally {setAlterandoFoto(false);}
  }
  async function apagarFoto() {
    if(alterandoFoto)return;
    setAlterandoFoto(true);setErroFoto('');
    try {await removerFoto();}
    catch(err){setErroFoto(err instanceof Error?err.message:'Não foi possível remover a foto.');}
    finally{setAlterandoFoto(false);}
  }
  return <TelaEureka><Cabecalho titulo="Meu espaço" subtitulo="Suas descobertas e contribuições para a comunidade."/><View style={styles.banner}><TouchableOpacity accessibilityLabel="Escolher foto de perfil" disabled={alterandoFoto || !usuario} onPress={escolherFoto} style={styles.editarAvatar}>
      <FotoPerfil nome={usuario?.nome} fotoPerfil={usuario?.fotoPerfil} tamanho={84} />
      <View style={styles.camera}><Ionicons name="camera" size={17} color={cores.branco}/></View>
    </TouchableOpacity>
    {usuario && <View style={styles.fotoBotoes}><TouchableOpacity disabled={alterandoFoto} onPress={escolherFoto}><Text style={styles.fotoTexto}>{alterandoFoto?'Salvando foto...':usuario.fotoPerfil?'Alterar foto':'Adicionar foto'}</Text></TouchableOpacity>{!!usuario.fotoPerfil && <TouchableOpacity disabled={alterandoFoto} onPress={apagarFoto}><Text style={styles.fotoRemover}>Remover</Text></TouchableOpacity>}</View>}
    {!!erroFoto && <Text style={styles.fotoErro}>{erroFoto}</Text>}<Text style={styles.nome}>{usuario?.nome || 'Visitante'}</Text><Text style={styles.email}>{usuario?.email || 'Faça login para ver seu perfil'}</Text><View style={styles.nivel}><Ionicons name="flash" color={cores.amarelo} size={16}/><Text style={styles.nivelTexto}>Nível {nivel} · {pontos} XP</Text></View><View style={styles.barra}><View style={[styles.progresso,{width:`${percentual}%`}]}/></View><Text style={styles.proximo}>Faltam {100-percentual} XP para o próximo nível</Text></View>
    <View style={styles.estatisticas}><View style={styles.estat}><Text style={styles.valor}>{minhas.length}</Text><Text style={styles.rotulo}>Perguntas</Text></View><View style={styles.estat}><Text style={styles.valor}>{respostasEnviadas}</Text><Text style={styles.rotulo}>Respostas</Text></View><View style={styles.estat}><Text style={styles.valor}>{solucoes}</Text><Text style={styles.rotulo}>Soluções</Text></View></View>
    <TouchableOpacity style={styles.atalho} onPress={()=>router.push('/(tabs)/principal/salvos')}><View style={styles.atalhoIcone}><Ionicons name="bookmark-outline" color={cores.amareloEscuro} size={22}/></View><View style={{flex:1}}><Text style={styles.atalhoTitulo}>Minhas perguntas salvas</Text><Text style={styles.atalhoTexto}>{salvos.length} itens · revise depois</Text></View><Ionicons name="chevron-forward" color={cores.secundario} size={20}/></TouchableOpacity>
    <TouchableOpacity style={styles.atalho} onPress={()=>router.push('/(tabs)/principal/editar-perfil')} accessibilityRole="button" accessibilityLabel="Editar perfil e configurações da conta">
      <View style={[styles.atalhoIcone,{backgroundColor:cores.azulClaro}]}><Ionicons name="create-outline" color={cores.azulEscuro} size={22}/></View>
      <View style={{flex:1}}><Text style={styles.atalhoTitulo}>Editar meu perfil</Text><Text style={styles.atalhoTexto}>Nome, e-mail, senha e configurações da conta</Text></View>
      <Ionicons name="chevron-forward" color={cores.secundario} size={20}/>
    </TouchableOpacity>
    <Text style={[comuns.titulo,{marginTop:22,marginBottom:12}]}>Minhas perguntas</Text>{minhas.length?perguntasVisiveis.map(p=><CardPergunta pergunta={p} key={p.id}/>):<View style={comuns.cartao}><Text style={comuns.texto}>Você ainda não publicou perguntas. Seu próximo aprendizado pode começar agora!</Text><TouchableOpacity style={[comuns.botao,{marginTop:13}]} onPress={()=>router.push('/(tabs)/principal/perguntar')}><Text style={comuns.botaoTexto}>Fazer minha primeira pergunta</Text></TouchableOpacity></View>}
    {minhas.length>2&&<TouchableOpacity style={styles.verMais} onPress={()=>setVerTodas(!verTodas)} accessibilityLabel={verTodas?'Ver menos perguntas':'Ver mais perguntas'}>
      <Text style={styles.verMaisTexto}>{verTodas?'Ver menos':`Ver mais (${minhas.length-2})`}</Text>
      <Ionicons name={verTodas?'chevron-up':'chevron-down'} size={17} color={cores.azulEscuro}/>
    </TouchableOpacity>}
    <TouchableOpacity style={styles.sair} onPress={()=>{sair();router.replace('/(tabs)/abertura');}}><Ionicons name="log-out-outline" color={cores.vermelho} size={19}/><Text style={styles.sairTexto}>Sair da conta</Text></TouchableOpacity>
    {fotoParaAjustar&&<AjustarFotoPerfil imagem={fotoParaAjustar} onCancelar={()=>setFotoParaAjustar(null)} onSalvar={confirmarFoto}/>}
  </TelaEureka>;
}
const styles=StyleSheet.create({editarAvatar:{position:'relative',padding:2},camera:{position:'absolute',right:0,bottom:0,backgroundColor:cores.azulEscuro,borderRadius:15,width:29,height:29,alignItems:'center',justifyContent:'center'},fotoBotoes:{flexDirection:'row',alignItems:'center',gap:20,marginTop:13},fotoTexto:{color:'#DBEAFE',fontSize:12,fontWeight:'800'},fotoRemover:{color:'#F4C0C5',fontSize:12,fontWeight:'700'},fotoErro:{color:'#FFC8C8',marginTop:9,fontSize:12,textAlign:'center'},banner:{backgroundColor:cores.navy,borderRadius:21,padding:25,alignItems:'center'},avatar:{width:72,height:72,borderRadius:25,backgroundColor:cores.azulClaro,alignItems:'center',justifyContent:'center'},avatarTexto:{fontSize:32,color:cores.azulEscuro,fontWeight:'900'},nome:{color:cores.branco,fontSize:21,fontWeight:'900',marginTop:13},email:{color:'#A7BAC8',fontSize:12,marginTop:5},nivel:{flexDirection:'row',alignItems:'center',gap:5,marginTop:17},nivelTexto:{color:cores.branco,fontSize:12,fontWeight:'800'},barra:{width:'100%',height:9,backgroundColor:'#314256',borderRadius:10,marginTop:14,overflow:'hidden'},progresso:{height:'100%',backgroundColor:cores.amarelo,borderRadius:10},proximo:{color:'#B4C6D0',fontSize:10,marginTop:8},estatisticas:{flexDirection:'row',gap:9,marginTop:12},estat:{flex:1,alignItems:'center',padding:14,borderRadius:15,backgroundColor:cores.branco},valor:{fontSize:22,color:cores.navy,fontWeight:'900'},rotulo:{color:cores.secundario,fontSize:11,marginTop:4},atalho:{flexDirection:'row',gap:13,alignItems:'center',padding:15,backgroundColor:cores.branco,borderRadius:15,marginTop:15},atalhoIcone:{width:41,height:41,backgroundColor:cores.amareloClaro,borderRadius:13,alignItems:'center',justifyContent:'center'},atalhoTitulo:{color:cores.navy,fontSize:13,fontWeight:'800'},atalhoTexto:{fontSize:11,color:cores.secundario,marginTop:3},verMais:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:7,padding:12,marginTop:2,backgroundColor:cores.branco,borderRadius:12},verMaisTexto:{color:cores.azulEscuro,fontSize:13,fontWeight:'800'},sair:{flexDirection:'row',gap:7,alignItems:'center',justifyContent:'center',marginTop:14,marginBottom:12,padding:14},sairTexto:{color:cores.vermelho,fontSize:13,fontWeight:'800'}});
