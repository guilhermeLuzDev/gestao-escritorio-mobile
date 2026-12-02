/**
 * Identidade Visual Oficial IFPE + Sistema Liquid Glass
 *
 * Cores institucionais (Manual de Identidade Visual IFPE):
 * - Verde (módulos do símbolo): #2F9E41 | RGB(50, 160, 65) | Pantone 362 C
 * - Vermelho (círculo do símbolo): #CD191E | RGB(200, 25, 30) | Pantone 187 C
 * - Preto (tipografia da marca): #000000 | RGB(0, 0, 0) | Pantone Process Black C
 * - Branco (versão negativa / fundos): #FFFFFF | RGB(255, 255, 255)
 */

export const IFPE = {
  green: "#2F9E41",
  greenLight: "#3BB54F",
  greenDark: "#217630",
  greenDeep: "#0B2611",
  greenObsidian: "#061509",
  greenSoft: "rgba(47, 158, 65, 0.11)",
  greenBorder: "rgba(47, 158, 65, 0.24)",

  red: "#CD191E",
  redLight: "#E22E33",
  redDark: "#A11216",
  redSoft: "rgba(205, 25, 30, 0.10)",
  redBorder: "rgba(205, 25, 30, 0.24)",

  black: "#000000",
  ink: "#0F1711",
  inkMuted: "#47554B",
  inkSubtle: "#728277",

  white: "#FFFFFF",
  canvasLight: "#F2F7F3",
  canvasLightAlt: "#EAF3EC",
  surfaceSubtle: "#F6FAF7",

  amber: "#D97706",
  amberSoft: "rgba(217, 119, 6, 0.11)",
  amberBorder: "rgba(217, 119, 6, 0.28)",

  // Tokens Liquid Glass
  glassLight: "rgba(255, 255, 255, 0.80)",
  glassLightStrong: "rgba(255, 255, 255, 0.90)",
  glassDark: "rgba(255, 255, 255, 0.12)",
  glassDarkStrong: "rgba(11, 38, 17, 0.82)",
  glassRimLight: "rgba(255, 255, 255, 0.94)",
  glassRimDark: "rgba(255, 255, 255, 0.22)",
  glassBorder: "rgba(47, 158, 65, 0.16)",
  borderNeutral: "rgba(15, 23, 17, 0.08)",
};

export const GLASS_SHADOW = {
  shadowColor: "#0B2611",
  shadowOffset: { width: 0, height: 10 },
  shadowOpacity: 0.08,
  shadowRadius: 20,
  elevation: 4,
};

export const GREEN_GLOW_SHADOW = {
  shadowColor: "#2F9E41",
  shadowOffset: { width: 0, height: 6 },
  shadowOpacity: 0.32,
  shadowRadius: 14,
  elevation: 6,
};

export const RED_GLOW_SHADOW = {
  shadowColor: "#CD191E",
  shadowOffset: { width: 0, height: 5 },
  shadowOpacity: 0.28,
  shadowRadius: 12,
  elevation: 5,
};
