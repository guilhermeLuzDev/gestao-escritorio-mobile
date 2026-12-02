import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  RefreshControl,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import api from "../services/api";
import Toast from "../components/Toast";
import OfflineBanner from "../components/OfflineBanner";
import LiquidBackdrop from "../components/LiquidBackdrop";
import GlassCard from "../components/GlassCard";
import { IFPE } from "../theme/theme";
import { formatarDataHora } from "../utils/masks";
import {
  CACHE_KEYS,
  salvarCache,
  lerCache,
  isErroDeConexao,
} from "../services/cacheService";

const STATUS_FILTROS = [
  { id: "TODAS", label: "Todas" },
  { id: "APROVADA", label: "Aprovadas" },
  { id: "PENDENTE", label: "Pendentes" },
  { id: "REPROVADA", label: "Reprovadas" },
];

export default function MovimentacaoListScreen({ route }) {
  const { materialId, materialNome } = route.params || {};
  const [movimentacoes, setMovimentacoes] = useState([]);
  const [statusFiltro, setStatusFiltro] = useState("TODAS");
  const [loading, setLoading] = useState(true);
  const [modoOffline, setModoOffline] = useState(false);
  const [cacheUpdatedAt, setCacheUpdatedAt] = useState(null);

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
    }, [materialId])
  );

  const carregarHistorico = async () => {
    setLoading(true);
    const cacheKey =
      materialId && materialId !== 0
        ? CACHE_KEYS.movimentacoesPatrimonio(materialId)
        : CACHE_KEYS.MOVIMENTACOES;

    try {
      const response =
        materialId && materialId !== 0
          ? await api.get(`/movimentacao/patrimonio/${materialId}`)
          : await api.get("/movimentacao");
      const lista = response.data || [];
      setMovimentacoes(lista);
      setModoOffline(false);
      await salvarCache(cacheKey, lista);
    } catch (error) {
      if (isErroDeConexao(error)) {
        const cache = await lerCache(cacheKey);
        if (cache?.data) {
          setMovimentacoes(cache.data);
          setModoOffline(true);
          setCacheUpdatedAt(cache.updatedAt);
        } else {
          mostrarToast("Sem conexão e sem histórico em cache local.", "erro");
        }
      } else {
        const msg =
          error.response?.data?.message ||
          "Não foi possível carregar o histórico.";
        mostrarToast(msg, "erro");
      }
    } finally {
      setLoading(false);
    }
  };

  const obterEstiloStatus = (status) => {
    switch (status) {
      case "APROVADA":
        return {
          rotulo: "APROVADA",
          bg: IFPE.greenSoft,
          cor: IFPE.green,
          borda: IFPE.greenBorder,
        };
      case "PENDENTE":
        return {
          rotulo: "PENDENTE",
          bg: IFPE.amberSoft,
          cor: IFPE.amber,
          borda: IFPE.amberBorder,
        };
      case "REPROVADA":
        return {
          rotulo: "REPROVADA",
          bg: IFPE.redSoft,
          cor: IFPE.red,
          borda: IFPE.redBorder,
        };
      default:
        return {
          rotulo: status || "TRANSFERÊNCIA",
          bg: IFPE.greenSoft,
          cor: IFPE.greenDark,
          borda: IFPE.greenBorder,
        };
    }
  };

  const listaFiltrada =
    statusFiltro === "TODAS"
      ? movimentacoes
      : movimentacoes.filter((m) => m.status === statusFiltro);

  const renderItem = ({ item }) => {
    const nomeItem =
      item.patrimonio?.material?.nome ||
      item.patrimonio?.nome ||
      "Material Desconhecido";
    const codPatrimonio = item.patrimonio?.codigoPatrimonio;
    const nomeSolicitante =
      item.solicitante?.nome || item.usuario?.nome || "Colaborador";
    const nomeAprovador = item.aprovador?.nome || null;
    const inicialResp = nomeSolicitante.charAt(0).toUpperCase();
    const badge = obterEstiloStatus(item.status);
    const dataRef =
      item.dataMovimentacao ||
      item.dataResposta ||
      item.dataSolicitacao ||
      item.createdAt;

    return (
      <GlassCard noPadding style={styles.card} contentStyle={styles.cardInner}>
        <View style={styles.cardHeader}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.materialNome} numberOfLines={1}>
              {nomeItem}
            </Text>
            {codPatrimonio ? (
              <View style={styles.patrimonioPill}>
                <Ionicons
                  name="barcode-outline"
                  size={12}
                  color={IFPE.green}
                  style={{ marginRight: 4 }}
                />
                <Text style={styles.patrimonioPillText}>{codPatrimonio}</Text>
              </View>
            ) : null}
          </View>

          <View
            style={[
              styles.badgeTipo,
              { backgroundColor: badge.bg, borderColor: badge.borda },
            ]}
          >
            <Text style={[styles.badgeTipoText, { color: badge.cor }]}>
              {badge.rotulo}
            </Text>
          </View>
        </View>

        <View style={styles.rotaContainer}>
          <View style={styles.rotaBox}>
            <Text style={styles.rotaLabel}>ORIGEM</Text>
            <Text style={styles.rotaNome} numberOfLines={1}>
              {item.localOrigem?.nome || "—"}
            </Text>
          </View>

          <View style={styles.rotaArrowBox}>
            <Ionicons name="arrow-forward" size={14} color={IFPE.white} />
          </View>

          <View style={styles.rotaBox}>
            <Text style={[styles.rotaLabel, { color: IFPE.green }]}>
              DESTINO
            </Text>
            <Text
              style={[
                styles.rotaNome,
                { color: IFPE.black, fontWeight: "800" },
              ]}
              numberOfLines={1}
            >
              {item.localDestino?.nome || "—"}
            </Text>
          </View>
        </View>

        {item.observacao ? (
          <View style={styles.observacaoBox}>
            <Ionicons
              name="chatbox-ellipses-outline"
              size={14}
              color={IFPE.green}
              style={{ marginRight: 6, marginTop: 1 }}
            />
            <Text style={styles.observacaoText}>"{item.observacao}"</Text>
          </View>
        ) : null}

        {item.observacaoAdmin ? (
          <View style={styles.observacaoAdminBox}>
            <Text style={styles.observacaoAdminLabel}>Parecer ADM:</Text>
            <Text style={styles.observacaoAdminText}>
              {item.observacaoAdmin}
            </Text>
          </View>
        ) : null}

        <View style={styles.cardFooter}>
          <View style={styles.responsavelBox}>
            <View style={styles.avatarMini}>
              <Text style={styles.avatarMiniText}>{inicialResp}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.responsavelText} numberOfLines={1}>
                {nomeSolicitante}
              </Text>
              {nomeAprovador && nomeAprovador !== nomeSolicitante ? (
                <Text style={styles.aprovadorSubText} numberOfLines={1}>
                  Avaliado por: {nomeAprovador}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.dataBox}>
            <Ionicons
              name="time-outline"
              size={13}
              color={IFPE.inkSubtle}
              style={{ marginRight: 4 }}
            />
            <Text style={styles.dataText}>{formatarDataHora(dataRef)}</Text>
          </View>
        </View>
      </GlassCard>
    );
  };

  return (
    <LiquidBackdrop variant="light">
      <Toast
        visivel={toast.visivel}
        tipo={toast.tipo}
        mensagem={toast.mensagem}
        onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
      />

      {modoOffline && (
        <OfflineBanner
          updatedAt={cacheUpdatedAt}
          onTentarNovamente={carregarHistorico}
        />
      )}

      {/* Filtros de Status Liquid Glass */}
      <View style={styles.filtrosBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {STATUS_FILTROS.map((f) => {
            const ativo = statusFiltro === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                style={[styles.chip, ativo && styles.chipAtivo]}
                onPress={() => setStatusFiltro(f.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.chipTexto, ativo && styles.chipTextoAtivo]}>
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={listaFiltrada}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={carregarHistorico}
            colors={[IFPE.green]}
            tintColor={IFPE.green}
          />
        }
        ListHeaderComponent={
          materialNome && materialNome !== "Todas" ? (
            <View style={styles.headerInfoBanner}>
              <Ionicons
                name="filter"
                size={14}
                color={IFPE.green}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.headerInfoText}>
                Exibindo histórico de:{" "}
                <Text style={{ fontWeight: "800" }}>{materialNome}</Text>
              </Text>
            </View>
          ) : (
            <View style={styles.headerCountBanner}>
              <Text style={styles.headerCountText}>
                {listaFiltrada.length}{" "}
                {listaFiltrada.length === 1
                  ? "movimentação registrada"
                  : "movimentações registradas"}
              </Text>
            </View>
          )
        }
        ListEmptyComponent={
          !loading ? (
            <GlassCard style={styles.emptyContainer}>
              <View style={styles.emptyIconBox}>
                <Ionicons
                  name="swap-horizontal-outline"
                  size={40}
                  color={IFPE.green}
                />
              </View>
              <Text style={styles.emptyTitle}>Nenhuma movimentação</Text>
              <Text style={styles.emptySubtitle}>
                As transferências entre locais de patrimônios aparecerão aqui.
              </Text>
            </GlassCard>
          ) : null
        }
      />
    </LiquidBackdrop>
  );
}

const styles = StyleSheet.create({
  filtrosBar: {
    backgroundColor: "rgba(255, 255, 255, 0.78)",
    borderBottomWidth: 1,
    borderBottomColor: IFPE.glassBorder,
    paddingVertical: 10,
  },
  chipsScroll: { paddingHorizontal: 16, gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    borderWidth: 1,
    borderColor: IFPE.glassBorder,
  },
  chipAtivo: { backgroundColor: IFPE.green, borderColor: IFPE.green },
  chipTexto: { fontSize: 12.5, fontWeight: "700", color: IFPE.inkMuted },
  chipTextoAtivo: { color: IFPE.white, fontWeight: "800" },
  container: {
    padding: 16,
    paddingBottom: 108,
    flexGrow: 1,
  },
  headerInfoBanner: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: IFPE.greenSoft,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
  },
  headerInfoText: { fontSize: 12.5, color: IFPE.greenDark, fontWeight: "600" },
  headerCountBanner: { marginBottom: 12 },
  headerCountText: {
    fontSize: 12,
    fontWeight: "800",
    color: IFPE.inkMuted,
    letterSpacing: 0.4,
  },
  card: {
    borderRadius: 22,
    marginBottom: 12,
  },
  cardInner: {
    padding: 16,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 12,
  },
  materialNome: { fontSize: 15.5, fontWeight: "900", color: IFPE.black },
  patrimonioPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
    marginTop: 5,
  },
  patrimonioPillText: { fontSize: 11, fontWeight: "800", color: IFPE.green },
  badgeTipo: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
    borderWidth: 1,
  },
  badgeTipoText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  rotaContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(246, 250, 247, 0.9)",
    padding: 11,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    marginBottom: 10,
  },
  rotaBox: { flex: 1 },
  rotaLabel: {
    fontSize: 9.5,
    fontWeight: "800",
    color: IFPE.inkSubtle,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  rotaNome: { fontSize: 13, fontWeight: "700", color: IFPE.inkMuted },
  rotaArrowBox: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: IFPE.green,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 10,
  },
  observacaoBox: {
    flexDirection: "row",
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: IFPE.green,
  },
  observacaoText: {
    flex: 1,
    fontSize: 12,
    color: IFPE.inkMuted,
    fontStyle: "italic",
    lineHeight: 16,
  },
  observacaoAdminBox: {
    backgroundColor: IFPE.greenSoft,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
  },
  observacaoAdminLabel: {
    fontSize: 10.5,
    fontWeight: "800",
    color: IFPE.greenDark,
  },
  observacaoAdminText: { fontSize: 12, color: IFPE.ink, marginTop: 2 },
  cardFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 9,
    borderTopWidth: 1,
    borderTopColor: IFPE.borderNeutral,
  },
  responsavelBox: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    marginRight: 8,
  },
  avatarMini: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: IFPE.greenDeep,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 7,
  },
  avatarMiniText: { fontSize: 11, fontWeight: "800", color: IFPE.white },
  responsavelText: { fontSize: 12, fontWeight: "700", color: IFPE.ink },
  aprovadorSubText: { fontSize: 10.5, color: IFPE.inkMuted },
  dataBox: { flexDirection: "row", alignItems: "center" },
  dataText: { fontSize: 11, color: IFPE.inkSubtle, fontWeight: "600" },
  emptyContainer: {
    alignItems: "center",
    paddingVertical: 38,
    marginTop: 28,
  },
  emptyIconBox: {
    width: 72,
    height: 72,
    borderRadius: 24,
    backgroundColor: IFPE.greenSoft,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "900",
    color: IFPE.black,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    color: IFPE.inkMuted,
    textAlign: "center",
    maxWidth: 260,
  },
});
