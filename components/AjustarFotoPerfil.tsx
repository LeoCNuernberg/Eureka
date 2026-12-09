import React, { useMemo, useRef, useState } from 'react';
import { Image, Modal, PanResponder, StyleSheet, Text, TouchableOpacity, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImageManipulator from 'expo-image-manipulator';
import type { ImagePickerAsset } from 'expo-image-picker';
import { cores } from '../theme/cores';

type Deslocamento = { x:number; y:number };
type Props = {
  imagem:ImagePickerAsset;
  onCancelar:()=>void;
  onSalvar:(base64:string)=>Promise<void>;
};
const limitar=(valor:number,min:number,max:number)=>Math.max(min,Math.min(max,valor));

// Editor único para web e celular: arrastar e ajustar o zoom muda o recorte
// enviado ao banco, não apenas a posição exibida na tela.
export default function AjustarFotoPerfil({imagem,onCancelar,onSalvar}:Props) {
  const {width}=useWindowDimensions();
  const tamanho=Math.max(100,Math.min(width-48,300));
  const [zoom,setZoom]=useState(1);
  const [deslocamento,setDeslocamento]=useState<Deslocamento>({x:0,y:0});
  const [salvando,setSalvando]=useState(false);
  const [erro,setErro]=useState('');

  const base=tamanho/Math.min(imagem.width,imagem.height);
  const visualWidth=imagem.width*base*zoom;
  const visualHeight=imagem.height*base*zoom;
  const limiteX=Math.max(0,(visualWidth-tamanho)/2);
  const limiteY=Math.max(0,(visualHeight-tamanho)/2);

  const posRef=useRef<Deslocamento>({x:0,y:0});
  const inicioRef=useRef<Deslocamento>({x:0,y:0});
  const dimensoesRef=useRef({limiteX,limiteY});
  dimensoesRef.current={limiteX,limiteY};

  const panResponder=useMemo(()=>PanResponder.create({
    onStartShouldSetPanResponder:()=>true,
    onMoveShouldSetPanResponder:()=>true,
    onPanResponderGrant:()=>{inicioRef.current={...posRef.current};},
    onPanResponderMove:(_,gesto)=>{
      const {limiteX:mx,limiteY:my}=dimensoesRef.current;
      const nova={
        x:limitar(inicioRef.current.x+gesto.dx,-mx,mx),
        y:limitar(inicioRef.current.y+gesto.dy,-my,my),
      };
      posRef.current=nova;
      setDeslocamento(nova);
    },
  }),[]);

  function mudarZoom(passo:number) {
    const novo=limitar(Math.round((zoom+passo)*10)/10,1,3);
    const mx=Math.max(0,(imagem.width*base*novo-tamanho)/2);
    const my=Math.max(0,(imagem.height*base*novo-tamanho)/2);
    const pos={x:limitar(posRef.current.x,-mx,mx),y:limitar(posRef.current.y,-my,my)};
    posRef.current=pos;
    setDeslocamento(pos);
    setZoom(novo);
  }

  async function salvar() {
    if(salvando)return;
    setSalvando(true);setErro('');
    try {
      // Transforma o quadrado visível em coordenadas da imagem original.
      const largura=Math.min(imagem.width,Math.max(1,Math.round(tamanho/visualWidth*imagem.width)));
      const altura=Math.min(imagem.height,Math.max(1,Math.round(tamanho/visualHeight*imagem.height)));
      const origemX=limitar(Math.round(((visualWidth-tamanho)/2-deslocamento.x)/visualWidth*imagem.width),0,imagem.width-largura);
      const origemY=limitar(Math.round(((visualHeight-tamanho)/2-deslocamento.y)/visualHeight*imagem.height),0,imagem.height-altura);
      const resultado=await ImageManipulator.manipulateAsync(imagem.uri,[
        {crop:{originX:origemX,originY:origemY,width:largura,height:altura}},
        {resize:{width:320,height:320}},
      ],{compress:0.75,format:ImageManipulator.SaveFormat.JPEG,base64:true});
      if(!resultado.base64)throw new Error('Não foi possível preparar a imagem.');
      await onSalvar(resultado.base64);
    } catch(e) {setErro(e instanceof Error?e.message:'Não foi possível salvar a foto.');}
    finally {setSalvando(false);}
  }

  return <Modal visible animationType="slide" onRequestClose={()=>!salvando&&onCancelar()}>
    <SafeAreaView style={styles.tela}>
      <View style={styles.conteudo}>
        <View style={styles.topo}>
          <Text style={styles.titulo}>Ajustar foto de perfil</Text>
          <TouchableOpacity accessibilityLabel="Fechar sem salvar" onPress={onCancelar} disabled={salvando} style={styles.fechar}>
            <Ionicons name="close" size={23} color={cores.navy}/>
          </TouchableOpacity>
        </View>
        <Text style={styles.instrucao}>Arraste a foto para escolher a posição dentro do quadrado.</Text>
        <View style={styles.centralizar}>
          <View {...panResponder.panHandlers} style={[styles.recorte,{width:tamanho,height:tamanho}]}>
            <View pointerEvents="none" style={StyleSheet.absoluteFillObject}>
              <Image source={{uri:imagem.uri}} resizeMode="stretch" style={{
                position:'absolute',width:visualWidth,height:visualHeight,
                left:(tamanho-visualWidth)/2+deslocamento.x,
                top:(tamanho-visualHeight)/2+deslocamento.y,
              }}/>
            </View>
            <View pointerEvents="none" style={styles.moldura}/>
          </View>
        </View>
        <View style={styles.zoomLinha}>
          <TouchableOpacity style={styles.zoomBotao} accessibilityLabel="Diminuir zoom" disabled={zoom<=1||salvando} onPress={()=>mudarZoom(-0.2)}><Ionicons name="remove" size={21} color={cores.navy}/></TouchableOpacity>
          <Text style={styles.zoomTexto}>Zoom {Math.round(zoom*100)}%</Text>
          <TouchableOpacity style={styles.zoomBotao} accessibilityLabel="Aumentar zoom" disabled={zoom>=3||salvando} onPress={()=>mudarZoom(0.2)}><Ionicons name="add" size={21} color={cores.navy}/></TouchableOpacity>
        </View>
        {!!erro&&<Text style={styles.erro}>{erro}</Text>}
        <View style={styles.botoes}>
          <TouchableOpacity style={styles.cancelar} onPress={onCancelar} disabled={salvando}><Text style={styles.cancelarTexto}>Cancelar</Text></TouchableOpacity>
          <TouchableOpacity style={styles.confirmar} onPress={salvar} disabled={salvando}>
            <Text style={styles.confirmarTexto}>{salvando?'Salvando...':'Salvar foto'}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  </Modal>;
}
const styles=StyleSheet.create({
  tela:{flex:1,backgroundColor:cores.fundo,justifyContent:'center'},
  conteudo:{width:'100%',maxWidth:460,alignSelf:'center',padding:24},
  topo:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  titulo:{fontSize:21,fontWeight:'800',color:cores.navy,flex:1},
  fechar:{padding:8},
  instrucao:{fontSize:13,lineHeight:20,color:cores.secundario,marginTop:14,marginBottom:23},
  centralizar:{alignItems:'center'},
  recorte:{overflow:'hidden',backgroundColor:'#DDE4E7',borderRadius:14},
  moldura:{...StyleSheet.absoluteFillObject,borderColor:cores.azulEscuro,borderWidth:2,borderRadius:14},
  zoomLinha:{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:22,marginTop:20},
  zoomBotao:{width:42,height:42,backgroundColor:cores.branco,borderRadius:12,alignItems:'center',justifyContent:'center'},
  zoomTexto:{color:cores.navy,fontWeight:'700',fontSize:13,minWidth:90,textAlign:'center'},
  botoes:{flexDirection:'row',gap:10,marginTop:26},
  cancelar:{flex:1,backgroundColor:cores.branco,borderRadius:13,padding:15,alignItems:'center'},
  cancelarTexto:{color:cores.navy,fontWeight:'800',fontSize:13},
  confirmar:{flex:1,backgroundColor:cores.azulEscuro,borderRadius:13,padding:15,alignItems:'center'},
  confirmarTexto:{color:cores.branco,fontWeight:'800',fontSize:13},
  erro:{fontSize:12,color:cores.vermelho,textAlign:'center',marginTop:14},
});
