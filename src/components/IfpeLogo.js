import React from "react";
import { View, Text, StyleSheet } from "react-native";
import { IFPE } from "../theme/theme";

/**
 * Marca Oficial do IFPE (Instituto Federal de Pernambuco)
 *
 * Grade modular 3x4 fiel ao Manual de Identidade Visual da Rede Federal:
 *   ● ■ ■   (1 círculo vermelho #CD191E + 2 módulos verdes #2F9E41)
 *   ■ ■     (2 módulos verdes #2F9E41)
 *   ■ ■ ■   (3 módulos verdes #2F9E41)
 *   ■ ■     (2 módulos verdes #2F9E41)
 *
 * Props:
 * - variant: "icon" | "horizontal" | "vertical"
 * - theme: "light" | "dark"
 * - moduleSize: tamanho de cada módulo X em px (padrão 10)
 * - subtitle: texto secundário (padrão "Pernambuco")
 * - glassBadge: exibe o símbolo dentro de um cubo Liquid Glass translúcido
 */
const GRID = [
  ["red", "green", "green"],
  ["green", "green", null],
  ["green", "green", "green"],
  ["green", "green", null],
];

export default function IfpeLogo({
  variant = "horizontal",
  theme = "light",
  moduleSize = 10,
  subtitle = "Pernambuco",
  glassBadge = false,
  style,
}) {
  const gap = Math.max(2, Math.round(moduleSize * 0.18));
  const squareRadius = Math.max(2, Math.round(moduleSize * 0.18));
  const isDark = theme === "dark";
  const textColor = isDark ? IFPE.white : IFPE.black;
  const subColor = isDark ? "rgba(255, 255, 255, 0.86)" : IFPE.inkMuted;

  const symbol = (
    <View style={{ gap }}>
      {GRID.map((row, rowIndex) => (
        <View key={rowIndex} style={{ flexDirection: "row", gap }}>
          {row.map((cell, colIndex) => {
            if (!cell) {
              return (
                <View
                  key={colIndex}
                  style={{ width: moduleSize, height: moduleSize }}
                />
              );
            }
            if (cell === "red") {
              return (
                <View
                  key={colIndex}
                  style={{
                    width: moduleSize,
                    height: moduleSize,
                    borderRadius: moduleSize / 2,
                    backgroundColor: IFPE.red,
                  }}
                />
              );
            }
            return (
              <View
                key={colIndex}
                style={{
                  width: moduleSize,
                  height: moduleSize,
                  borderRadius: squareRadius,
                  backgroundColor: IFPE.green,
                }}
              />
            );
          })}
        </View>
      ))}
    </View>
  );

  const symbolWrapped = glassBadge ? (
    <View
      style={[
        styles.glassBadge,
        isDark ? styles.glassBadgeDark : styles.glassBadgeLight,
        {
          padding: Math.max(8, Math.round(moduleSize * 0.95)),
          borderRadius: Math.max(16, Math.round(moduleSize * 1.65)),
        },
      ]}
    >
      {symbol}
    </View>
  ) : (
    symbol
  );

  if (variant === "icon") {
    return <View style={style}>{symbolWrapped}</View>;
  }

  const titleSize = Math.max(11, Math.round(moduleSize * 1.32));
  const subSize = Math.max(10, Math.round(moduleSize * 1.12));

  if (variant === "vertical") {
    return (
      <View style={[styles.verticalContainer, style]}>
        {symbolWrapped}
        <View style={styles.verticalTextBlock}>
          <Text
            style={[
              styles.institutoText,
              { color: textColor, fontSize: titleSize, textAlign: "center" },
            ]}
          >
            INSTITUTO FEDERAL
          </Text>
          {subtitle ? (
            <Text
              style={[
                styles.estadoText,
                { color: subColor, fontSize: subSize, textAlign: "center" },
              ]}
            >
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.horizontalContainer, style]}>
      {symbolWrapped}
      <View style={styles.horizontalTextBlock}>
        <Text
          style={[
            styles.institutoText,
            { color: textColor, fontSize: titleSize },
          ]}
          numberOfLines={1}
        >
          INSTITUTO FEDERAL
        </Text>
        {subtitle ? (
          <Text
            style={[styles.estadoText, { color: subColor, fontSize: subSize }]}
            numberOfLines={1}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  glassBadge: {
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  glassBadgeDark: {
    backgroundColor: "rgba(255, 255, 255, 0.94)",
    borderColor: "rgba(255, 255, 255, 0.95)",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 8,
  },
  glassBadgeLight: {
    backgroundColor: "rgba(255, 255, 255, 0.92)",
    borderColor: "rgba(47, 158, 65, 0.22)",
    shadowColor: "#2F9E41",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 14,
    elevation: 4,
  },
  horizontalContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  horizontalTextBlock: {
    justifyContent: "center",
  },
  verticalContainer: {
    alignItems: "center",
  },
  verticalTextBlock: {
    marginTop: 12,
    alignItems: "center",
  },
  institutoText: {
    fontWeight: "900",
    letterSpacing: 0.4,
    lineHeight: 17,
  },
  estadoText: {
    fontWeight: "600",
    letterSpacing: 0.2,
    marginTop: 1,
  },
});
