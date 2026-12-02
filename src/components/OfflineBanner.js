import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { formatarHoraCache } from "../services/cacheService";
import { IFPE } from "../theme/theme";

/**
 * Banner Liquid Glass compacto exibido quando a tela apresenta cache local (AsyncStorage).
 */
export default function OfflineBanner({
  updatedAt,
  onTentarNovamente,
  mensagem,
}) {
  const horario = formatarHoraCache(updatedAt);

  return (
    <View style={styles.banner}>
      <View style={styles.left}>
        <View style={styles.iconBox}>
          <Ionicons name="cloud-offline-outline" size={16} color={IFPE.red} />
        </View>
        <View style={styles.textBox}>
          <Text style={styles.titulo}>
            {mensagem || "Modo offline — exibindo cache local"}
          </Text>
          {horario ? (
            <Text style={styles.subtitulo}>
              Última sincronização: {horario}
            </Text>
          ) : null}
        </View>
      </View>

      {onTentarNovamente && (
        <TouchableOpacity
          style={styles.retryBtn}
          onPress={onTentarNovamente}
          activeOpacity={0.78}
        >
          <Ionicons name="refresh" size={13} color={IFPE.green} />
          <Text style={styles.retryText}>Atualizar</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.86)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(205, 25, 30, 0.22)",
    paddingHorizontal: 14,
    paddingVertical: 9,
    gap: 10,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 8,
  },
  iconBox: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: IFPE.redSoft,
    borderWidth: 1,
    borderColor: IFPE.redBorder,
    justifyContent: "center",
    alignItems: "center",
  },
  textBox: { flex: 1 },
  titulo: {
    fontSize: 12,
    fontWeight: "700",
    color: IFPE.ink,
  },
  subtitulo: {
    fontSize: 10.5,
    color: IFPE.inkMuted,
    marginTop: 1,
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  retryText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: IFPE.green,
  },
});
