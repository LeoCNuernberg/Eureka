import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { cores } from '../../theme/cores';
import { Marca, comuns } from '../../components/TelaEureka';
import { useEureka } from '../../context/EurekaContext';

export default function Login() {
  const [senha,setSenha] = useState('');
  const [email,setEmail] = useState('');
  const [erro,setErro] = useState('');const [enviando,setEnviando]=useState(false);
  const {login, usuario} = useEureka();
  const router = useRouter();
  async function continuar() {
    if(!email.trim() || !senha) {setErro('Informe seu e-mail e senha.');return;}
    setEnviando(true);setErro('');
    try {await login(email,senha);router.replace('/(tabs)/principal');}
    catch(e) {setErro(e instanceof Error?e.message:'Não foi possível entrar.');}
    finally {setEnviando(false);}
  }
  return <SafeAreaView style={styles.safe}><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
    <TouchableOpacity onPress={()=>router.replace('/(tabs)/abertura')} style={styles.voltar}><Ionicons name="arrow-back" size={23} color={cores.navy}/></TouchableOpacity>
    <View style={styles.meio}><Marca/><Text style={styles.titulo}>Bom ter você por aqui!</Text><Text style={styles.subtitulo}>Entre com seu e-mail e sua senha.</Text>
      <View style={styles.card}><Text style={styles.label}>E-mail</Text><TextInput autoCapitalize="none" keyboardType="email-address" placeholder="voce@exemplo.com" placeholderTextColor="#97A5B0" style={comuns.campo} value={email} onChangeText={setEmail} />
        <Text style={[styles.label,{marginTop:13}]}>Senha</Text><TextInput placeholder="Sua senha" secureTextEntry placeholderTextColor="#97A5B0" value={senha} onChangeText={setSenha} style={comuns.campo}/>
        {!!erro && <Text style={styles.erro}>{erro}</Text>}
        <TouchableOpacity style={[comuns.botao,{marginTop:20}]} disabled={enviando} onPress={continuar}><Text style={comuns.botaoTexto}>{enviando?'Entrando...':'Entrar no Eureka!'}</Text><Ionicons name="arrow-forward" size={18} color={cores.branco}/></TouchableOpacity>
        <Text style={styles.aviso}>Sua conta é autenticada na API e os dados das perguntas ficam no MySQL.</Text>
      </View>
      <TouchableOpacity onPress={()=>router.push('/(tabs)/cadastro')}><Text style={styles.link}>Quer conhecer a plataforma? <Text style={{fontWeight:'900',color:cores.verdeEscuro}}>Criar conta</Text></Text></TouchableOpacity>
      {usuario && <TouchableOpacity style={{marginTop:15}} onPress={()=>router.replace('/(tabs)/principal')}><Text style={styles.link}>Continuar como {usuario.nome} →</Text></TouchableOpacity>}
    </View>
  </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}
const styles=StyleSheet.create({safe:{flex:1,backgroundColor:cores.fundo},container:{flexGrow:1,padding:24,maxWidth:540,width:'100%',alignSelf:'center'},voltar:{padding:8,alignSelf:'flex-start'},meio:{marginTop:55,alignItems:'center'},titulo:{fontSize:29,fontWeight:'900',color:cores.navy,marginTop:31,textAlign:'center'},subtitulo:{fontSize:14,color:cores.secundario,marginTop:7,textAlign:'center'},card:{width:'100%',padding:22,backgroundColor:cores.branco,borderRadius:22,marginTop:29,borderWidth:1,borderColor:cores.borda},label:{fontSize:13,fontWeight:'800',color:cores.navy,marginBottom:8},opcional:{fontWeight:'400',color:cores.secundario},erro:{fontSize:12,color:cores.vermelho,marginTop:10},aviso:{fontSize:11,color:cores.secundario,lineHeight:17,textAlign:'center',marginTop:18},link:{fontSize:13,color:cores.secundario,textAlign:'center',marginTop:23}});
