import React, { useEffect, useRef } from "react";
import {
  Animated,
  Text,
  View,
  StyleSheet,
  TouchableOpacity,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { IFPE } from "../theme/theme";

const TIPOS = {
  sucesso: {
    cor: "#14532D",
    iconeCor: IFPE.green,
    fundo: "rgba(240, 253, 244, 0.95)",
    borda: "rgba(47, 158, 65, 0.35)",
    icone: "checkmark-circle",
  },
  erro: {
    cor: "#7F1D1D",
    iconeCor: IFPE.red,
    fundo: "rgba(254, 242, 242, 0.95)",
    borda: "rgba(205, 25, 30, 0.35)",
    icone: "alert-circle",
  },
  aviso: {
    cor: "#78350F",
    iconeCor: IFPE.amber,
    fundo: "rgba(255, 251, 235, 0.95)",
    borda: "rgba(217, 119, 6, 0.35)",
    icone: "warning",
  },
  info: {
    cor: IFPE.ink,
    iconeCor: IFPE.green,
    fundo: "rgba(255, 255, 255, 0.95)",
    borda: "rgba(47, 158, 65, 0.25)",
    icone: "information-circle",
  },
};

export default function Toast({
  visivel,
  tipo = "info",
  mensagem,
  onFechar,
  duracao = 3500,
}) {
  const opacidade = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-24)).current;

  useEffect(() => {
    if (visivel) {
      Animated.parallel([
        Animated.spring(opacidade, {
          toValue: 1,
          useNativeDriver: true,
          tension: 80,
          friction: 10,
        }),
        Animated.spring(translateY, {
          toValue: 0,
          useNativeDriver: true,
          tension: 80,
          friction: 10,
        }),
      ]).start();
      const timer = setTimeout(() => fechar(), duracao);
      return () => clearTimeout(timer);
    }
  }, [visivel]);

  const fechar = () => {
    Animated.parallel([
      Animated.timing(opacidade, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: -20,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => onFechar && onFechar());
  };

  if (!visivel) return null;
  const estilo = TIPOS[tipo] || TIPOS.info;

  return (
    <Animated.View
      style={[
        styles.container,
        { opacity: opacidade, transform: [{ translateY }] },
      ]}
    >
      <View
        style={[
          styles.toast,
          { backgroundColor: estilo.fundo, borderColor: estilo.borda },
        ]}
      >
        <View
          style={[
            styles.iconeContainer,
            { backgroundColor: estilo.iconeCor + "1F" },
          ]}
        >
          <Ionicons name={estilo.icone} size={18} color={estilo.iconeCor} />
        </View>
        <Text
          style={[styles.mensagem, { color: estilo.cor }]}
          numberOfLines={3}
        >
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
    position: "absolute",
    top: 50,
    left: 16,
    right: 16,
    zIndex: 9999,
    alignItems: "center",
  },
  toast: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 18,
    borderWidth: 1.5,
    paddingVertical: 12,
    paddingHorizontal: 14,
    shadowColor: "#061509",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 16,
    elevation: 10,
    maxWidth: 500,
    width: "100%",
  },
  iconeContainer: {
    width: 34,
    height: 34,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  mensagem: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: "600",
    lineHeight: 18,
  },
  closeBtn: {
    padding: 4,
    marginLeft: 6,
  },
});
