import React from "react";
import { View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

/**
 * Plano de fundo luminoso estilo Liquid Glass com orbes difusos nas cores
 * oficiais do IFPE (#2F9E41 Verde e #CD191E Vermelho), criando profundidade
 * óptica por trás dos cartões translúcidos.
 */
export default function LiquidBackdrop({ variant = "light", children, style }) {
  const isDark = variant === "dark";

  return (
    <View style={[styles.root, style]}>
      <LinearGradient
        colors={
          isDark
            ? ["#051409", "#0B2913", "#071C0C"]
            : ["#EEF6F0", "#F7FBF8", "#EDF4EF"]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Orbe luminoso Verde IFPE superior */}
      <View
        pointerEvents="none"
        style={[
          styles.orbTopRight,
          {
            backgroundColor: isDark
              ? "rgba(47, 158, 65, 0.26)"
              : "rgba(47, 158, 65, 0.14)",
          },
        ]}
      />

      {/* Orbe sutil Vermelho IFPE lateral */}
      <View
        pointerEvents="none"
        style={[
          styles.orbMidLeft,
          {
            backgroundColor: isDark
              ? "rgba(205, 25, 30, 0.16)"
              : "rgba(205, 25, 30, 0.065)",
          },
        ]}
      />

      {/* Orbe luminoso Verde IFPE inferior */}
      <View
        pointerEvents="none"
        style={[
          styles.orbBottomRight,
          {
            backgroundColor: isDark
              ? "rgba(47, 158, 65, 0.18)"
              : "rgba(47, 158, 65, 0.10)",
          },
        ]}
      />

      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: "hidden",
  },
  orbTopRight: {
    position: "absolute",
    top: -90,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  orbMidLeft: {
    position: "absolute",
    top: 210,
    left: -100,
    width: 220,
    height: 220,
    borderRadius: 110,
  },
  orbBottomRight: {
    position: "absolute",
    bottom: -80,
    right: -50,
    width: 240,
    height: 240,
    borderRadius: 120,
  },
});
