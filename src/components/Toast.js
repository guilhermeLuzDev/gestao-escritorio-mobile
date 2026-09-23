import React, { useEffect, useRef } from 'react';
import { Animated, Text, View, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const TIPOS = {
  sucesso: { cor: '#065f46', iconeCor: '#10b981', fundo: '#ecfdf5', borda: '#a7f3d0', icone: 'checkmark-circle' },
  erro:    { cor: '#991b1b', iconeCor: '#ef4444', fundo: '#fef2f2', borda: '#fecaca', icone: 'alert-circle'     },
  aviso:   { cor: '#92400e', iconeCor: '#f59e0b', fundo: '#fffbeb', borda: '#fde68a', icone: 'warning'          },
  info:    { cor: '#1e40af', iconeCor: '#3b82f6', fundo: '#eff6ff', borda: '#bfdbfe', icone: 'information-circle'},
};

export default function Toast({ visivel, tipo = 'info', mensagem, onFechar, duracao = 3500 }) {
  const opacidade  = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-24)).current;

  useEffect(() => {
    if (visivel) {
      Animated.parallel([
        Animated.spring(opacidade,  { toValue: 1, useNativeDriver: true, tension: 80, friction: 10 }),
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }),
      ]).start();
      const timer = setTimeout(() => fechar(), duracao);
      return () => clearTimeout(timer);
    }
  }, [visivel]);

  const fechar = () => {
    Animated.parallel([
      Animated.timing(opacidade,  { toValue: 0, duration: 200, useNativeDriver: true }),
      Animated.timing(translateY, { toValue: -20, duration: 200, useNativeDriver: true }),
    ]).start(() => onFechar && onFechar());
  };

  if (!visivel) return null;
  const estilo = TIPOS[tipo] || TIPOS.info;

  return (
    <Animated.View style={[styles.container, { opacity: opacidade, transform: [{ translateY }] }]}>
      <View style={[styles.toast, { backgroundColor: estilo.fundo, borderColor: estilo.borda }]}>
        <View style={[styles.iconeContainer, { backgroundColor: estilo.iconeCor + '20' }]}>
          <Ionicons name={estilo.icone} size={18} color={estilo.iconeCor} />
        </View>
        <Text style={[styles.mensagem, { color: estilo.cor }]} numberOfLines={3}>
          {mensagem}
        </Text>
        <TouchableOpacity 
          onPress={fechar} 
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.closeBtn}
        >
          <Ionicons name="close" size={16} color={estilo.cor} />
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 50,
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: 'center',
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 8,
    maxWidth: 500,
    width: '100%',
  },
  iconeContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  mensagem: { 
    flex: 1, 
    fontSize: 13.5, 
    fontWeight: '600', 
    lineHeight: 18 
  },
  closeBtn: {
    padding: 4,
    marginLeft: 6,
  },
});