import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEureka, Notificacao } from '../../../context/EurekaContext';
import { cores } from '../../../theme/cores';
import { Cabecalho, TelaEureka, comuns } from '../../../components/TelaEureka';

type Icone = React.ComponentProps<typeof Ionicons>['name'];
function conteudo(n:Notificacao):{icone:Icone;mensagem:string} {
  if (n.tipo==='resposta') return {icone:'chatbubble-ellipses',mensagem:`${n.autor} respondeu à sua pergunta`};
  if (n.tipo==='solucao') return {icone:'checkmark-circle',mensagem:`${n.autor} escolheu sua resposta como melhor solução`};
  return {icone:'heart',mensagem:`${n.autor} achou sua resposta útil`};
}
export default function Notificacoes() {
  const router=useRouter();
  const {usuario,notificacoes,naoLidas,recarregarNotificacoes,marcarNotificacaoLida,marcarTodasLidas}=useEureka();
  const [erro,setErro]=useState('');
  const [salvando,setSalvando]=useState(false);
  useEffect(()=>{void recarregarNotificacoes().catch(e=>setErro(e instanceof Error?e.message:'Não foi possível carregar os avisos.'));},[usuario?.id]);
  async function abrir(n:Notificacao) {
    try {if (!n.lida) await marcarNotificacaoLida(n.id);} catch(e) {setErro(e instanceof Error?e.message:'Não foi possível marcar como lida.');}
    router.push({pathname:'/(tabs)/principal/pergunta/[id]',params:{id:n.perguntaId}} as any);
  }
  async function marcarTodas() {
    if (salvando) return;
    setSalvando(true);setErro('');
    try {await marcarTodasLidas();} catch(e) {setErro(e instanceof Error?e.message:'Não foi possível marcar os avisos.');}
    finally {setSalvando(false);}
  }
  return <TelaEureka>
    <Cabecalho voltar />
    <View style={styles.tituloLinha}>
      <View><Text style={comuns.titulo}>Notificações</Text><Text style={styles.legenda}>{naoLidas} {naoLidas===1?'aviso não lido':'avisos não lidos'}</Text></View>
      {naoLidas>0&&<TouchableOpacity style={styles.marcarTodas} onPress={marcarTodas} disabled={salvando}><Text style={styles.marcarTexto}>{salvando?'Salvando...':'Marcar todas como lidas'}</Text></TouchableOpacity>}
    </View>
    {!!erro&&<Text style={styles.erro}>{erro}</Text>}
    {!usuario ? <View style={comuns.cartao}><Text style={comuns.texto}>Entre na sua conta para receber notificações.</Text><TouchableOpacity style={[comuns.botao,{marginTop:12}]} onPress={()=>router.push('/(tabs)/login')}><Text style={comuns.botaoTexto}>Fazer login</Text></TouchableOpacity></View>
      : notificacoes.length===0 ? <View style={[comuns.cartao,styles.vazio]}><Ionicons name="notifications-outline" size={32} color={cores.azul}/><Text style={styles.vazioTitulo}>Nenhuma notificação ainda</Text><Text style={comuns.texto}>Quando alguém responder sua pergunta, curtir uma resposta ou escolher sua solução, você verá o aviso aqui.</Text></View>
      : notificacoes.map(n=>{
        const {icone,mensagem}=conteudo(n);
        return <TouchableOpacity key={n.id} onPress={()=>{void abrir(n);}} activeOpacity={0.84} style={[styles.card,!n.lida&&styles.naoLida]}>
          <View style={[styles.iconeCaixa,n.tipo==='solucao'&&{backgroundColor:cores.verdeSolucaoClaro},n.tipo==='curtida'&&{backgroundColor:'#FCE8EB'}]}>
            <Ionicons name={icone} size={21} color={n.tipo==='solucao'?cores.verdeSolucaoTexto:n.tipo==='curtida'?cores.coracao:cores.azul}/>
          </View>
          <View style={styles.corpo}>
            <Text style={styles.mensagem}>{mensagem}</Text>
            <Text numberOfLines={2} style={styles.assunto}>{n.perguntaTitulo||'Pergunta removida'}</Text>
            <Text style={styles.data}>{new Date(n.criadaEm).toLocaleDateString('pt-BR')}</Text>
          </View>
          {!n.lida&&<View accessibilityLabel="Não lida" style={styles.bolinha}/>} 
          <Ionicons name="chevron-forward" size={17} color={cores.secundario}/>
        </TouchableOpacity>;
      })}
  </TelaEureka>;
}
const styles=StyleSheet.create({
  tituloLinha:{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:12,marginBottom:17,flexWrap:'wrap'},
  legenda:{color:cores.secundario,fontSize:12,marginTop:5},
  marcarTodas:{backgroundColor:cores.azul,paddingVertical:10,paddingHorizontal:12,borderRadius:11},
  marcarTexto:{color:cores.branco,fontSize:11,fontWeight:'800'},
  card:{flexDirection:'row',gap:11,backgroundColor:cores.branco,borderRadius:15,padding:14,alignItems:'center',marginBottom:10},
  naoLida:{borderLeftWidth:4,borderLeftColor:cores.azul,backgroundColor:'#F4F8FF'},
  iconeCaixa:{width:42,height:42,borderRadius:13,backgroundColor:cores.azulClaro,alignItems:'center',justifyContent:'center'},
  corpo:{flex:1},mensagem:{fontSize:13,fontWeight:'800',color:cores.navy,lineHeight:19},
  assunto:{fontSize:12,color:cores.texto,marginTop:3},data:{fontSize:10,color:cores.secundario,marginTop:6},
  bolinha:{width:8,height:8,borderRadius:5,backgroundColor:cores.azul},
  vazio:{alignItems:'center',gap:10,padding:24},vazioTitulo:{fontSize:16,color:cores.navy,fontWeight:'800'},
  erro:{fontSize:12,color:cores.vermelho,marginBottom:13},
});
