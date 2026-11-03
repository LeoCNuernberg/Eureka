import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { cores } from '../theme/cores';
import { imagemUrl } from '../services/api';

type Props = { nome?: string | null; fotoPerfil?: string | null; tamanho?: number; arredondamento?: number; };
export default function FotoPerfil({ nome, fotoPerfil, tamanho=36, arredondamento }: Props) {
  const src = imagemUrl(fotoPerfil);
  const raio = arredondamento ?? Math.round(tamanho/2);
  return <View style={[styles.avatar,{width:tamanho,height:tamanho,borderRadius:raio}]}>
    {src ? <Image source={{uri:src}} style={{width:tamanho,height:tamanho,borderRadius:raio}} resizeMode="cover" /> :
      <Text style={[styles.letra,{fontSize:Math.max(12,Math.round(tamanho*0.42))}]}>{nome?.trim().charAt(0).toUpperCase() || '?'}</Text>}
  </View>;
}
const styles=StyleSheet.create({
  avatar:{alignItems:'center',justifyContent:'center',overflow:'hidden',backgroundColor:cores.azulClaro},
  letra:{color:cores.azulEscuro,fontWeight:'800'},
});
