import React, { useMemo, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useEureka, materias } from '../../../context/EurekaContext';
import { cores } from '../../../theme/cores';
import { TelaEureka, Cabecalho, comuns } from '../../../components/TelaEureka';
import CardPergunta from '../../../components/CardPergunta';

export default function Feed() {
  const router=useRouter(); const {perguntas, pontos, erroConexao, carregando, recarregar}=useEureka(); const [filtro,setFiltro]=useState('Todas');
  const filtradas=useMemo(()=>perguntas.filter(p=>filtro==='Todas' || p.materia===filtro),[filtro,perguntas]);
  return <TelaEureka rolar={false}><FlatList keyboardShouldPersistTaps="handled" data={filtradas} keyExtractor={item=>item.id} showsVerticalScrollIndicator={false} contentContainerStyle={{paddingBottom:25,paddingRight:Platform.OS==='web'?14:0}} renderItem={({item})=><CardPergunta pergunta={item}/>} ListEmptyComponent={<View style={comuns.cartao}><Text style={comuns.texto}>Não há perguntas nessa matéria ainda. Que tal publicar a primeira?</Text></View>} ListHeaderComponent={<View>
    <Cabecalho/>{!!erroConexao&&<TouchableOpacity style={[comuns.cartao,{marginBottom:14}]} onPress={()=>{void recarregar().catch(()=>{});}}><Text style={{color:cores.vermelho}}>{erroConexao} Toque para tentar novamente.</Text></TouchableOpacity>}{carregando&&<Text style={{color:cores.secundario,marginBottom:10}}>Carregando perguntas do banco...</Text>}
    <TouchableOpacity style={styles.acaoPerguntar} onPress={()=>router.push('/(tabs)/principal/perguntar')}><View style={styles.acaoIcone}><Ionicons name="add" size={22} color={cores.branco}/></View><Text style={styles.acaoTexto}>Fazer pergunta</Text><Ionicons name="arrow-forward" size={18} color={cores.azulEscuro}/></TouchableOpacity>
    <View style={styles.linhaNumeros}><View style={styles.numero}><Ionicons name="chatbubbles-outline" size={21} color={cores.azulEscuro}/><Text style={styles.valor}>{perguntas.length}</Text><Text style={styles.numeroLegenda}>dúvidas</Text></View><View style={styles.numero}><Ionicons name="checkmark-circle-outline" size={21} color={cores.azul}/><Text style={styles.valor}>{perguntas.filter(p=>p.respostas.length>0).length}</Text><Text style={styles.numeroLegenda}>respondidas</Text></View><View style={styles.numero}><Ionicons name="flash-outline" size={21} color={cores.azul}/><Text style={styles.valor}>{pontos}</Text><Text style={styles.numeroLegendaXP}>seu XP</Text></View></View>
    <View style={styles.secao}><Text style={comuns.titulo}>Comunidade</Text><TouchableOpacity onPress={()=>router.push('/(tabs)/principal/buscar')}><Text style={styles.explorar}>Explorar tudo →</Text></TouchableOpacity></View>
    <FlatList horizontal data={materias.slice(0,9)} keyExtractor={item=>item} showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8,marginBottom:16}} renderItem={({item})=><TouchableOpacity onPress={()=>setFiltro(item)} style={[styles.filtro,filtro===item&&styles.filtroAtivo]}><Text style={[styles.filtroTexto,filtro===item&&styles.filtroTextoAtivo]}>{item}</Text></TouchableOpacity>}/>
  </View>}/></TelaEureka>;
}
const styles=StyleSheet.create({
  acaoPerguntar:{flexDirection:'row',alignItems:'center',gap:12,backgroundColor:cores.azulClaro,borderRadius:17,padding:14,marginBottom:18},
  acaoIcone:{width:40,height:40,borderRadius:13,alignItems:'center',justifyContent:'center',backgroundColor:cores.azulEscuro},
  acaoTexto:{flex:1,color:cores.navy,fontSize:15,fontWeight:'800'},
  linhaNumeros:{flexDirection:'row',gap:9,marginBottom:23},numero:{flex:1,backgroundColor:cores.branco,borderRadius:15,padding:12,alignItems:'center',gap:4},valor:{fontSize:20,fontWeight:'900',color:cores.navy},numeroLegenda:{fontSize:11,color:cores.secundario},numeroLegendaXP:{fontSize:11,color:cores.navy},
  secao:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:14},explorar:{fontSize:12,color:cores.azul,fontWeight:'800'},filtro:{paddingHorizontal:13,paddingVertical:9,borderRadius:24,backgroundColor:cores.branco},filtroAtivo:{backgroundColor:cores.azul},filtroTexto:{fontSize:12,fontWeight:'700',color:cores.texto},filtroTextoAtivo:{color:cores.branco},
});