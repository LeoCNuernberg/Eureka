import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useEureka } from '../../../context/EurekaContext';
import { cores } from '../../../theme/cores';
import { TelaEureka, Cabecalho, comuns } from '../../../components/TelaEureka';
import FotoPerfil from '../../../components/FotoPerfil';

export default function Ranking() {
  const { usuario, ranking } = useEureka();
  const classificados = ranking;

  return (
    <TelaEureka>
      <Cabecalho
        titulo="Quem ajuda, evolui!"
        subtitulo="Cada contribuição faz a diferença na aprendizagem."
      />

      <View style={styles.regras}>
        <View style={styles.regra}>
          <Ionicons
            name="chatbubble-outline"
            color={cores.azul}
            size={20}
          />
          <Text style={styles.regraNumero}>+2 XP</Text>
          <Text style={styles.regraTexto}>por resposta</Text>
        </View>

        <View style={styles.regra}>
          <Ionicons
            name="checkmark-circle-outline"
            color={cores.azul}
            size={20}
          />
          <Text style={styles.regraNumero}>+10 XP</Text>
          <Text style={styles.regraTexto}>por melhor resposta</Text>
        </View>
      </View>

      <Text style={[comuns.titulo, { marginBottom: 12 }]}>
        Classificação
      </Text>

      <View style={comuns.cartao}>
        {classificados.map((p, i) => (
          <View
            style={[
              styles.pessoa,
              i < classificados.length - 1 && styles.divisor
            ]}
            key={p.id}
          >
            <View
              style={[
                styles.posicao,
                i === 0 && { backgroundColor: cores.azulClaro }
              ]}
            >
              <Text
                style={[
                  styles.posTexto,
                  i === 0 && { color: cores.azulEscuro }
                ]}
              >
                {i + 1}º
              </Text>
            </View>

            <FotoPerfil
              nome={p.nome}
              fotoPerfil={p.fotoPerfil}
              tamanho={37}
            />

            <View style={{ flex: 1 }}>
              <Text style={styles.nome}>
                {p.nome}
                {p.id === usuario?.id ? ' (você)' : ''}
              </Text>

              {p.id === usuario?.id && (
                <Text style={styles.progresso}>
                  Seu progresso
                </Text>
              )}
            </View>

            <Text style={styles.xp}>{p.xp} XP</Text>
          </View>
        ))}
      </View>
    </TelaEureka>
  );
}

const styles = StyleSheet.create({
  regras: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 23
  },
  regra: {
    flex: 1,
    backgroundColor: cores.branco,
    borderRadius: 15,
    padding: 15,
    alignItems: 'center',
    gap: 4
  },
  regraNumero: {
    fontSize: 18,
    fontWeight: '900',
    color: '#2563EB'
  },
  regraTexto: {
    fontSize: 11,
    color: cores.navy
  },
  pessoa: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11
  },
  divisor: {},
  posicao: {
    width: 31,
    height: 31,
    backgroundColor: cores.fundo,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center'
  },
  posTexto: {
    fontSize: 12,
    fontWeight: '900',
    color: cores.secundario
  },
  nome: {
    fontSize: 13,
    fontWeight: '800',
    color: cores.navy
  },
  progresso: {
    fontSize: 12,
    color: cores.azul,
    fontWeight: '800'
  },
  xp: {
    color: cores.azul,
    fontSize: 12,
    fontWeight: '900'
  }
});
