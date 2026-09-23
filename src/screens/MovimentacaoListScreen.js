import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import api from "../services/api";
import Toast from "../components/Toast";

export default function MovimentacaoListScreen({ route }) {
  const { materialId, materialNome } = route.params || {};
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });
  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  useFocusEffect(
    useCallback(() => {
      carregarHistorico();
    }, [materialId]),
  );

  const carregarHistorico = async () => {
    setLoading(true);
    try {
      const response =
        materialId && materialId !== 0
          ? await api.get(`/movimentacao/patrimonio/${materialId}`)
          : await api.get("/movimentacao");
      setMovimentacoes(response.data);
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        "Não foi possível carregar o histórico.";
      mostrarToast(msg, "erro");
    } finally {
      setLoading(false);
    }
  };

  const formatarData = (dataString) => {
    if (!dataString) return "—";
    return new Date(dataString).toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderItem = ({ item }) => {
    const nomeItem =
      item.patrimonio?.material?.nome ||
      item.patrimonio?.nome ||
      "Material Desconhecido";
    const codPatrimonio = item.patrimonio?.codigoPatrimonio;
    const nomeResp = item.usuario?.nome || "Colaborador";
    const inicialResp = nomeResp.charAt(0).toUpperCase();

    return (
      <View style={styles.card}>
        {/* Cabeçalho do Card */}
        <View style={styles.cardHeader}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.materialNome} numberOfLines={1}>
              {nomeItem}
            </Text>
            {codPatrimonio ? (
              <View style={styles.patrimonioPill}>
                <Ionicons name="barcode-outline" size={12} color="#2563eb" style={{ marginRight: 4 }} />
                <Text style={styles.patrimonioPillText}>{codPatrimonio}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.badgeTipo}>
            <Text style={styles.badgeTipoText}>TRANSFERÊNCIA</Text>
          </View>
        </View>

        {/* Visual de Rota Origem ➔ Destino */}
        <View style={styles.rotaContainer}>
          <View style={styles.rotaBox}>
            <Text style={styles.rotaLabel}>ORIGEM</Text>
            <Text style={styles.rotaNome} numberOfLines={1}>
              {item.localOrigem?.nome || "—"}
            </Text>
          </View>

          <View style={styles.rotaArrowBox}>
            <Ionicons name="arrow-forward" size={15} color="#ffffff" />
          </View>

          <View style={styles.rotaBox}>
            <Text style={[styles.rotaLabel, { color: "#2563eb" }]}>DESTINO</Text>
            <Text style={[styles.rotaNome, { color: "#1e293b", fontWeight: "700" }]} numberOfLines={1}>
              {item.localDestino?.nome || "—"}
            </Text>
          </View>
        </View>

        {/* Observação / Justificativa */}
        {item.observacao ? (
          <View style={styles.observacaoBox}>
            <Ionicons name="chatbox-ellipses-outline" size={14} color="#64748b" style={{ marginRight: 6, marginTop: 1 }} />
            <Text style={styles.observacaoText}>
              "{item.observacao}"
            </Text>
          </View>
        ) : null}

        {/* Rodapé: Responsável e Data */}
        <View style={styles.cardFooter}>
          <View style={styles.responsavelBox}>
            <View style={styles.avatarMini}>
              <Text style={styles.avatarMiniText}>{inicialResp}</Text>
            </View>
            <Text style={styles.responsavelText} numberOfLines={1}>
              {nomeResp}
            </Text>
          </View>

          <View style={styles.dataBox}>
            <Ionicons name="time-outline" size={13} color="#94a3b8" style={{ marginRight: 4 }} />
            <Text style={styles.dataText}>
              {formatarData(item.dataMovimentacao || item.createdAt)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
      <Toast
        visivel={toast.visivel}
        tipo={toast.tipo}
        mensagem={toast.mensagem}
        onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
      />

      <FlatList
        data={movimentacoes}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={carregarHistorico}
            colors={["#2563eb"]}
            tintColor="#2563eb"
          />
        }
        ListHeaderComponent={
          materialNome && materialNome !== "Todas" ? (
            <View style={styles.headerInfoBanner}>
              <Ionicons name="filter" size={14} color="#2563eb" style={{ marginRight: 6 }} />
              <Text style={styles.headerInfoText}>
                Exibindo histórico de: <Text style={{ fontWeight: "700" }}>{materialNome}</Text>
              </Text>
            </View>
          ) : (
            <View style={styles.headerCountBanner}>
              <Text style={styles.headerCountText}>
                {movimentacoes.length} {movimentacoes.length === 1 ? "movimentação registrada" : "movimentações registradas"}
              </Text>
            </View>
          )
        }
        ListEmptyComponent={
          !loading ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBox}>
                <Ionicons
                  name="swap-horizontal-outline"
                  size={42}
                  color="#2563eb"
                />
              </View>
              <Text style={styles.emptyTitle}>Nenhuma movimentação</Text>
              <Text style={styles.emptySubtitle}>
                As transferências entre locais de patrimônios aparecerão aqui.
              </Text>
            </View>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 32,
    flexGrow: 1,
  },
  headerInfoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eff6ff",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  headerInfoText: {
    fontSize: 12.5,
    color: "#1e40af",
  },
  headerCountBanner: {
    marginBottom: 12,
  },
  headerCountText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#64748b",
    letterSpacing: 0.4,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  materialNome: {
    fontSize: 15,
    fontWeight: "800",
    color: "#0f172a",
  },
  patrimonioPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    alignSelf: "flex-start",
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    marginTop: 4,
  },
  patrimonioPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#2563eb",
  },
  badgeTipo: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  badgeTipoText: {
    fontSize: 10,
    color: "#1d4ed8",
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  rotaContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    padding: 10,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    marginBottom: 10,
  },
  rotaBox: {
    flex: 1,
  },
  rotaLabel: {
    fontSize: 9.5,
    fontWeight: "800",
    color: "#94a3b8",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  rotaNome: {
    fontSize: 13,
    fontWeight: "600",
    color: "#475569",
  },
  rotaArrowBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#2563eb",
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 10,
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  observacaoBox: {
    flexDirection: "row",
    backgroundColor: "#f8fafc",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    marginBottom: 10,
    borderLeftWidth: 3,
    borderLeftColor: "#2563eb",
  },
  observacaoText: {
    flex: 1,
    fontSize: 12,
    color: "#475569",
    fontStyle: "italic",
    lineHeight: 16,
  },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  responsavelBox: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 8,
  },
  avatarMini: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: "#2563eb",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 6,
  },
  avatarMiniText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#ffffff",
  },
  responsavelText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  dataBox: {
    flexDirection: "row",
    alignItems: "center",
  },
  dataText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "500",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 60,
  },
  emptyIconBox: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: "#1e293b",
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    color: "#94a3b8",
    textAlign: "center",
    maxWidth: 260,
  },
});
