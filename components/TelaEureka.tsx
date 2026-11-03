import React from 'react';
import { ScrollView, StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { cores } from '../theme/cores';
import MenuInferior from './MenuInferior';
import { useEureka } from '../context/EurekaContext';

export function Marca({ pequena = false }: { pequena?: boolean }) {
  return <View style={styles.marca}><View style={[styles.logo, pequena && { width: 34, height: 34, borderRadius: 12 }]}><Ionicons name="bulb" size={pequena ? 19 : 24} color={cores.branco}/></View><Text style={[styles.nome, pequena && {fontSize: 20}]}>eureka<Text style={{color: cores.azul}}>!</Text></Text></View>;
}
// Cabeçalho único: somente a marca e, quando necessário, o botão de voltar.
// As propriedades de título permanecem opcionais por compatibilidade com as telas existentes.
export function Cabecalho({ voltar = false }: { titulo?: string; subtitulo?: string; voltar?: boolean }) {
  const router = useRouter();
  const {usuario,naoLidas}=useEureka();
  return <View style={styles.cabecalho}>
    <View style={styles.topo}><Marca pequena />
      <View style={styles.acoesTopo}>
        {usuario&&<TouchableOpacity accessibilityLabel={`Notificações, ${naoLidas} não lidas`} accessibilityRole="button"
          onPress={()=>router.push('/(tabs)/principal/notificacoes')} style={styles.btnIcone}>
          <Ionicons name={naoLidas ? 'notifications' : 'notifications-outline'} size={22} color={cores.azul}/>
          {naoLidas>0&&<View style={styles.contador}><Text style={styles.contadorTexto}>{naoLidas>9?'9+':naoLidas}</Text></View>}
        </TouchableOpacity>}
        {voltar && <TouchableOpacity accessibilityLabel="Voltar" onPress={() => router.back()} style={styles.btnIcone}><Ionicons name="arrow-back" size={22} color={cores.navy}/></TouchableOpacity>}
      </View>
    </View>
  </View>;
}
export function TelaEureka({ children, rolar = true }: { children: React.ReactNode; rolar?: boolean }) {
  return <SafeAreaView style={styles.safe}><View style={styles.container}>
    {rolar ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}><View style={styles.corpo}>{children}</View></ScrollView> : <View style={styles.corpoFlex}>{children}</View>}
    <MenuInferior />
  </View></SafeAreaView>;
}
export function Tag({ texto, escuro = false }: { texto: string; escuro?: boolean }) {
  return <View style={[styles.tag, escuro && { backgroundColor: cores.navy }]}><Text style={[styles.tagTexto, escuro && {color: cores.branco}]}>{texto}</Text></View>;
}
export const comuns = StyleSheet.create({
  cartao: { backgroundColor: cores.branco, borderRadius: 19, padding: 18, marginBottom: 12 },
  titulo: { color: cores.navy, fontSize: 23, fontWeight: '800', letterSpacing: -0.6 },
  texto: { color: cores.texto, fontSize: 14, lineHeight: 22 },
  leve: { color: cores.secundario, fontSize: 12 },
  campo: { backgroundColor: cores.campo, borderRadius: 13, paddingHorizontal: 15, paddingVertical: 12, fontSize: 15, color: cores.navy },
  botao: { backgroundColor: cores.azulEscuro, minHeight: 49, borderRadius: 13, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', flexDirection: 'row', gap: 8 },
  botaoTexto: { color: cores.branco, fontSize: 14, fontWeight: '800' },
  botaoBorda: { borderRadius: 12, padding: 12, justifyContent: 'center', alignItems: 'center' },
  botaoSalvar: { backgroundColor: cores.azul, paddingHorizontal: 15, paddingVertical: 10, borderRadius: 12, flexDirection:'row', alignItems:'center', gap:6 },
  botaoSalvarTexto: { color:cores.branco, fontSize:12, fontWeight:'800' },
});
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: cores.fundo },
  container: { flex: 1 },
  scroll: { flexGrow: 1, alignItems: 'center', paddingHorizontal: 16, paddingBottom: 22 },
  corpo: { width: '100%', maxWidth: 900 },
  corpoFlex: { width: '100%', maxWidth: 900, flex: 1, alignSelf: 'center', paddingHorizontal: 16 },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  logo: { width: 42, height: 42, backgroundColor: cores.azulEscuro, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  nome: { color: cores.navy, fontWeight: '900', fontSize: 25, letterSpacing: -1.4 },
  cabecalho: { paddingTop: 18, paddingBottom: 14 },
  topo: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 0 },
  acoesTopo: {flexDirection:'row',alignItems:'center',gap:9},
  contador: {position:'absolute',top:-5,right:-5,minWidth:17,height:17,paddingHorizontal:3,borderRadius:9,alignItems:'center',justifyContent:'center',backgroundColor:cores.azul},
  contadorTexto: {fontSize:9,fontWeight:'900',color:cores.branco},
  btnIcone: { backgroundColor: cores.azulClaro, padding: 8, borderRadius: 12, position:'relative' },
  tag: { backgroundColor: cores.azulClaro, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start' },
  tagTexto: { color: cores.azul, fontSize: 11, fontWeight: '800' },
});
