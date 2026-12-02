import { Platform, Vibration } from "react-native";

let Haptics = null;
try {
  Haptics = require("expo-haptics");
} catch {
  Haptics = null;
}

/**
 * Feedback háptico suave ao confirmar leitura de QR Code ou ação concluída.
 * Utiliza expo-haptics em dispositivos nativos com fallback para Vibration
 * e no-op seguro na Web.
 */
export async function dispararHapticoSucesso() {
  if (Platform.OS === "web") return;
  try {
    if (Haptics?.notificationAsync && Haptics?.NotificationFeedbackType) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      return;
    }
  } catch {
    // Fallback para Vibration nativo
  }
  try {
    Vibration.vibrate(45);
  } catch {
    // Ignora se dispositivo não suporta vibração
  }
}

/**
 * Feedback háptico leve para seleção de item, toggle ou código já bipado.
 */
export async function dispararHapticoAviso() {
  if (Platform.OS === "web") return;
  try {
    if (Haptics?.notificationAsync && Haptics?.NotificationFeedbackType) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
  } catch {
    // Fallback
  }
  try {
    Vibration.vibrate([0, 35, 60, 35]);
  } catch {
    // Ignora
  }
}

/**
 * Feedback háptico de erro (ex.: QR Code inválido ou patrimônio não encontrado).
 */
export async function dispararHapticoErro() {
  if (Platform.OS === "web") return;
  try {
    if (Haptics?.notificationAsync && Haptics?.NotificationFeedbackType) {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
  } catch {
    // Fallback
  }
  try {
    Vibration.vibrate([0, 70, 50, 70]);
  } catch {
    // Ignora
  }
}

/**
 * Toque sutil para interações de UI (botões, seleção em lote).
 */
export async function dispararHapticoImpactoLeve() {
  if (Platform.OS === "web") return;
  try {
    if (Haptics?.impactAsync && Haptics?.ImpactFeedbackStyle) {
      await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      return;
    }
  } catch {
    // Fallback
  }
  try {
    Vibration.vibrate(20);
  } catch {
    // Ignora
  }
}
