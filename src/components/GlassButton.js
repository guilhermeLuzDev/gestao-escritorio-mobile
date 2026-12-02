import React from "react";
import {
  TouchableOpacity,
  Text,
  View,
  ActivityIndicator,
  StyleSheet,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { IFPE, GREEN_GLOW_SHADOW, RED_GLOW_SHADOW } from "../theme/theme";

/**
 * Botão Liquid Glass com gradiente brilhante nas cores oficiais do IFPE.
 * variant: "primary" (Verde IFPE #2F9E41) | "danger" (Vermelho IFPE #CD191E) | "glass"
 */
export default function GlassButton({
  title,
  onPress,
  loading = false,
  disabled = false,
  iconLeft,
  iconRight,
  variant = "primary",
  style,
  textStyle,
}) {
  const isDanger = variant === "danger";
  const isGlass = variant === "glass";

  const colors = isDanger
    ? ["#E0282E", IFPE.red, IFPE.redDark]
    : isGlass
    ? ["rgba(255,255,255,0.88)", "rgba(255,255,255,0.70)"]
    : [IFPE.greenLight, IFPE.green, IFPE.greenDark];

  const shadow = isDanger
    ? RED_GLOW_SHADOW
    : isGlass
    ? {}
    : GREEN_GLOW_SHADOW;

  const contentColor = isGlass ? IFPE.green : IFPE.white;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.86}
      style={[
        styles.wrapper,
        shadow,
        isGlass && styles.glassBorder,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.gradient}
      >
        {/* Reflexo especular superior do vidro */}
        <LinearGradient
          pointerEvents="none"
          colors={["rgba(255, 255, 255, 0.34)", "rgba(255, 255, 255, 0.0)"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
          style={styles.gloss}
        />

        {loading ? (
          <ActivityIndicator color={contentColor} size="small" />
        ) : (
          <View style={styles.inner}>
            {iconLeft && (
              <Ionicons
                name={iconLeft}
                size={19}
                color={contentColor}
                style={{ marginRight: 8 }}
              />
            )}
            <Text style={[styles.text, { color: contentColor }, textStyle]}>
              {title}
            </Text>
            {iconRight && (
              <Ionicons
                name={iconRight}
                size={18}
                color={contentColor}
                style={{ marginLeft: 8 }}
              />
            )}
          </View>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: 16,
    overflow: "hidden",
    height: 52,
  },
  glassBorder: {
    borderWidth: 1.5,
    borderColor: IFPE.greenBorder,
  },
  gradient: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 18,
    position: "relative",
  },
  gloss: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: "48%",
  },
  inner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  text: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  disabled: {
    opacity: 0.65,
  },
});
