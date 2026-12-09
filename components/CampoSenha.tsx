import React, { useState } from 'react';
import { TextInput, TouchableOpacity, View, StyleSheet, TextInputProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cores } from '../theme/cores';

type Props = Omit<TextInputProps, 'secureTextEntry'>;

// Campo reutilizado no login, cadastro e edição de perfil.
export default function CampoSenha(props: Props) {
  const [mostrar, setMostrar] = useState(false);
  return <View style={styles.container}>
    <TextInput {...props} secureTextEntry={!mostrar} autoCapitalize="none" autoCorrect={false}
      style={[styles.campo, props.style]} placeholderTextColor={props.placeholderTextColor || '#97A5B0'}/>
    <TouchableOpacity onPress={() => setMostrar(atual => !atual)}
      accessibilityRole="button" accessibilityLabel={mostrar ? 'Ocultar senha' : 'Mostrar senha'}
      hitSlop={8} style={styles.olho}>
      <Ionicons name={mostrar ? 'eye-off-outline' : 'eye-outline'} size={22} color={cores.secundario}/>
    </TouchableOpacity>
  </View>;
}
const styles = StyleSheet.create({
  container: { flexDirection:'row', alignItems:'center', backgroundColor:cores.campo, borderRadius:13, minHeight:49, paddingLeft:15, paddingRight:12 },
  campo: { flex:1, minWidth:0, fontSize:15, color:cores.navy, paddingVertical:12, paddingRight:8, backgroundColor:'transparent' },
  olho: { padding:4, alignItems:'center', justifyContent:'center' },
});
