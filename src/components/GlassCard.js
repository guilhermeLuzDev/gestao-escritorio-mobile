import React from "react";
import { View, StyleSheet } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { IFPE, GLASS_SHADOW } from "../theme/theme";

/**
 * Superfície Liquid Glass com translucidez fosca, brilho especular superior
 * e borda vítrea luminosa — otimizada para 60fps e estabilidade total de
 * teclado no Android.
 */
export default function GlassCard({
  children,
  style,
  contentStyle,
  variant = "light", // "light" | "strong" | "dark" | "accent"
  noPadding = false,
}) {
  const isDark = variant === "dark";
  const isStrong = variant === "strong";
  const isAccent = variant === "accent";

  const bgColor = isDark
    ? "rgba(255, 255, 255, 0.11)"
    : isStrong
    ? "rgba(255, 255, 255, 0.92)"
    : isAccent
    ? "rgba(47, 158, 65, 0.08)"
    : "rgba(255, 255, 255, 0.82)";

  const borderColor = isDark
    ? "rgba(255, 255, 255, 0.22)"
    : isAccent
    ? "rgba(47, 158, 65, 0.28)"
    : "rgba(255, 255, 255, 0.92)";

  return (
    <View
      style={[
        styles.outer,
        !isDark && GLASS_SHADOW,
        {
          backgroundColor: bgColor,
          borderColor,
        },
        style,
      ]}
    >
      {/* Reflexo especular vítreo na borda superior */}
      <LinearGradient
        pointerEvents="none"
        colors={
          isDark
            ? ["rgba(255, 255, 255, 0.18)", "rgba(255, 255, 255, 0.0)"]
            : ["rgba(255, 255, 255, 0.85)", "rgba(255, 255, 255, 0.0)"]
        }
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={styles.topSheen}
      />

      {/* Borda externa sutil verde-vítrea para definição em fundos claros */}
      {!isDark && <View pointerEvents="none" style={styles.outerTintRim} />}

      <View style={[!noPadding && styles.padding, contentStyle]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderRadius: 24,
    borderWidth: 1.5,
    overflow: "hidden",
    position: "relative",
  },
  topSheen: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 36,
  },
  outerTintRim: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: IFPE.glassBorder,
  },
  padding: {
    padding: 18,
  },
});
