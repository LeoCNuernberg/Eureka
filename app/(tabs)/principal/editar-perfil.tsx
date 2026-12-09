import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { TelaEureka, Cabecalho, comuns } from '../../../components/TelaEureka';
import CampoSenha from '../../../components/CampoSenha';
import { useEureka } from '../../../context/EurekaContext';
import { cores } from '../../../theme/cores';

export default function EditarPerfil() {
  const router=useRouter();
  const {usuario,editarPerfil,excluirConta}=useEureka();
  const [nome,setNome]=useState(usuario?.nome || '');
  const [email,setEmail]=useState(usuario?.email || '');
  const [senhaAtual,setSenhaAtual]=useState('');
  const [senhaNova,setSenhaNova]=useState('');
  const [confirmacao,setConfirmacao]=useState('');
  const [erro,setErro]=useState('');
  const [salvando,setSalvando]=useState(false);
  const [confirmarExclusao,setConfirmarExclusao]=useState(false);
  const [excluindo,setExcluindo]=useState(false);

  useEffect(()=>{
    if(usuario) {setNome(usuario.nome);setEmail(usuario.email);}
  },[usuario]);

  async function salvar() {
    if(salvando || excluindo)return;
    setErro('');
    const nomeLimpo=nome.trim();
    const emailLimpo=email.trim().toLowerCase();
    if(nomeLimpo.length<2 || nomeLimpo.length>30) {setErro('O nome deve ter entre 2 e 30 caracteres.');return;}
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo) || emailLimpo.length>100) {setErro('Informe um e-mail válido.');return;}
    if(!senhaAtual) {setErro('Digite a sua senha atual para confirmar a alteração.');return;}
    if(senhaNova && (senhaNova.length<8 || senhaNova.length>72)) {setErro('A nova senha precisa ter de 8 a 72 caracteres.');return;}
    if(senhaNova!==confirmacao) {setErro('A confirmação não corresponde à nova senha.');return;}
    if(nomeLimpo===usuario?.nome && emailLimpo===usuario?.email && !senhaNova) {setErro('Não há alterações para salvar.');return;}
    setSalvando(true);
    try {
      await editarPerfil(nomeLimpo,emailLimpo,senhaAtual,senhaNova || undefined);
      setSenhaAtual('');setSenhaNova('');setConfirmacao('');
      router.replace('/(tabs)/principal/perfil');
    } catch(err) {setErro(err instanceof Error?err.message:'Não foi possível atualizar o perfil.');}
    finally {setSalvando(false);}
  }
  async function apagarConta() {
    if(excluindo || salvando)return;
    setErro('');
    if(!senhaAtual) {setErro('Digite sua senha atual para confirmar a exclusão da conta.');return;}
    setExcluindo(true);
    try {
      await excluirConta(senhaAtual);
      setSenhaAtual('');setSenhaNova('');setConfirmacao('');
      router.replace('/(tabs)/abertura');
    } catch(err) {setErro(err instanceof Error?err.message:'Não foi possível excluir sua conta.');}
    finally {setExcluindo(false);}
  }

  return <TelaEureka>
    <Cabecalho voltar/>
    <Text style={styles.titulo}>Editar perfil</Text>
    <Text style={styles.intro}>Atualize suas informações. Para proteger sua conta, confirme qualquer alteração com sua senha atual.</Text>
    <View style={styles.cartao}>
      <Text style={styles.label}>Nome de usuário</Text>
      <TextInput value={nome} onChangeText={setNome} maxLength={30} autoCapitalize="words" placeholder="Seu nome" placeholderTextColor="#97A5B0" style={comuns.campo}/>
      <Text style={styles.label}>E-mail</Text>
      <TextInput value={email} onChangeText={setEmail} maxLength={100} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="voce@exemplo.com" placeholderTextColor="#97A5B0" style={comuns.campo}/>
      <Text style={styles.label}>Senha atual</Text>
      <CampoSenha value={senhaAtual} onChangeText={setSenhaAtual} placeholder="Confirme sua senha" autoComplete="current-password" textContentType="password"/>
      <Text style={styles.label}>Nova senha <Text style={styles.opcional}>(opcional)</Text></Text>
      <CampoSenha value={senhaNova} onChangeText={setSenhaNova} placeholder="Deixe em branco para manter" autoComplete="new-password" textContentType="newPassword"/>
      <Text style={styles.label}>Confirmar nova senha</Text>
      <CampoSenha value={confirmacao} onChangeText={setConfirmacao} placeholder="Repita a nova senha" autoComplete="new-password" textContentType="newPassword"/>
      {!!erro && !confirmarExclusao && <Text style={styles.erro}>{erro}</Text>}
      <TouchableOpacity style={[comuns.botao,{marginTop:20,opacity:(salvando || excluindo) ? 0.6 : 1}]} onPress={salvar} disabled={salvando || excluindo} accessibilityRole="button">
        <Ionicons name="checkmark" size={19} color={cores.branco}/>
        <Text style={comuns.botaoTexto}>{salvando?'Salvando...':'Salvar alterações'}</Text>
      </TouchableOpacity>
    </View>
    <View style={styles.zonaPerigo}>
      <Text style={styles.perigoTitulo}>Excluir conta</Text>
      <Text style={styles.perigoDescricao}>A exclusão é permanente. Seu perfil, perguntas, respostas, curtidas, notificações e itens salvos serão apagados do banco.</Text>
      {!confirmarExclusao ? <TouchableOpacity onPress={()=>{setConfirmarExclusao(true);setErro('');}} style={styles.botaoPerigoLeve} accessibilityRole="button">
        <Ionicons name="trash-outline" size={18} color={cores.vermelho}/><Text style={styles.textoPerigo}>Excluir minha conta</Text>
      </TouchableOpacity> : <View>
        <Text style={styles.confirmacao}>Tem certeza? Digite sua senha atual no campo acima e confirme a exclusão definitiva.</Text>
        {!!erro && <Text style={[styles.erro,{marginTop:0,marginBottom:12}]}>{erro}</Text>}
        <TouchableOpacity style={[styles.botaoPerigo,{opacity:excluindo ? 0.6 : 1}]} disabled={excluindo || salvando} onPress={apagarConta} accessibilityRole="button">
          <Ionicons name="trash" size={18} color={cores.branco}/><Text style={styles.textoBotaoPerigo}>{excluindo?'Excluindo...':'Sim, excluir definitivamente'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.cancelar} onPress={()=>{setConfirmarExclusao(false);setErro('');}}><Text style={styles.cancelarTexto}>Cancelar</Text></TouchableOpacity>
      </View>}
    </View>
  </TelaEureka>;
}
const styles=StyleSheet.create({
  titulo:{fontSize:23,fontWeight:'900',color:cores.navy,marginBottom:7},
  intro:{fontSize:13,color:cores.secundario,lineHeight:20,marginBottom:18},
  cartao:{padding:20,backgroundColor:cores.branco,borderRadius:19},
  label:{fontSize:13,fontWeight:'800',color:cores.navy,marginTop:15,marginBottom:8},
  opcional:{fontWeight:'400',color:cores.secundario},
  erro:{fontSize:12,color:cores.vermelho,marginTop:13,lineHeight:18},
  zonaPerigo:{padding:18,backgroundColor:cores.branco,borderRadius:19,marginTop:18,marginBottom:18},
  perigoTitulo:{fontSize:16,fontWeight:'900',color:cores.vermelho},
  perigoDescricao:{fontSize:12,color:cores.secundario,lineHeight:19,marginTop:9,marginBottom:14},
  botaoPerigoLeve:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:9,padding:13,borderRadius:13,backgroundColor:'#FFF0F1'},
  textoPerigo:{fontSize:13,fontWeight:'800',color:cores.vermelho},
  confirmacao:{fontSize:12,fontWeight:'700',color:cores.navy,lineHeight:19,marginBottom:13},
  botaoPerigo:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:8,backgroundColor:cores.vermelho,borderRadius:12,padding:14},
  textoBotaoPerigo:{color:cores.branco,fontSize:13,fontWeight:'800'},
  cancelar:{alignItems:'center',padding:14},
  cancelarTexto:{color:cores.navy,fontSize:13,fontWeight:'800'},
});
