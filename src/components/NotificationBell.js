import React, { useState, useCallback, useEffect } from "react";
import { TouchableOpacity, View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useNavigation, useIsFocused } from "@react-navigation/native";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { IFPE } from "../theme/theme";

export default function NotificationBell({
  color = "#FFFFFF",
  size = 19,
  borderColor = IFPE.greenDeep,
}) {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
  const { usuario } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const carregarContador = useCallback(async () => {
    if (!usuario) return;
    try {
      const response = await api.get("/notificacao/nao-lidas/count");
      const count =
        typeof response.data === "number"
          ? response.data
          : Number(response.data) || 0;
      setUnreadCount(count);
    } catch {
      // Silencioso em caso de falha de rede temporária
    }
  }, [usuario]);

  useEffect(() => {
    if (isFocused) {
      carregarContador();
    }
  }, [isFocused, carregarContador]);

  useEffect(() => {
    if (!usuario) return;
    const interval = setInterval(carregarContador, 30000);
    return () => clearInterval(interval);
  }, [usuario, carregarContador]);

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => navigation.navigate("Notificacoes")}
      accessibilityLabel="Notificações"
      accessibilityRole="button"
      activeOpacity={0.78}
    >
      <Ionicons name="notifications-outline" size={size} color={color} />
      {unreadCount > 0 && (
        <View style={[styles.badge, { borderColor }]}>
          <Text style={styles.badgeText}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    backgroundColor: IFPE.red,
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 4,
    borderWidth: 1.5,
  },
  badgeText: {
    color: IFPE.white,
    fontSize: 9.5,
    fontWeight: "800",
    textAlign: "center",
  },
});
