import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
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

export default function NotificacoesScreen() {
  const [notificacoes, setNotificacoes] = useState([]);
  const [filtro, setFiltro] = useState("todas");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
      carregarNotificacoes();
    }, [filtro])
  );

  const carregarNotificacoes = async () => {
    try {
      const endpoint =
        filtro === "nao-lidas" ? "/notificacao/nao-lidas" : "/notificacao";
      const response = await api.get(endpoint);
      const lista = response.data || [];
      setNotificacoes(lista);
      setModoOffline(false);
      if (filtro === "todas") {
        await salvarCache(CACHE_KEYS.NOTIFICACOES, lista);
      }
    } catch (error) {
      if (isErroDeConexao(error)) {
        const cache = await lerCache(CACHE_KEYS.NOTIFICACOES);
        if (cache?.data) {
          const listaCache =
            filtro === "nao-lidas"
              ? cache.data.filter((n) => !n.lida)
              : cache.data;
          setNotificacoes(listaCache);
          setModoOffline(true);
          setCacheUpdatedAt(cache.updatedAt);
        } else {
          mostrarToast("Sem conexão e sem notificações em cache local.", "erro");
        }
      } else {
        mostrarToast("Não foi possível carregar as notificações.", "erro");
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    carregarNotificacoes();
  };

  const marcarComoLida = async (item) => {
    if (item.lida) return;
    try {
      await api.put(`/notificacao/${item.id}/ler`);
      setNotificacoes((prev) =>
        prev.map((n) => (n.id === item.id ? { ...n, lida: true } : n))
      );
    } catch {
      // Ignora falha silenciosa
    }
  };

  const marcarTodasComoLidas = async () => {
    try {
      await api.put("/notificacao/ler-todas");
      setNotificacoes((prev) => prev.map((n) => ({ ...n, lida: true })));
      mostrarToast("Todas as notificações foram marcadas como lidas.", "sucesso");
    } catch {
      mostrarToast("Erro ao marcar todas como lidas.", "erro");
    }
  };

  const excluirNotificacao = async (id) => {
    try {
      await api.delete(`/notificacao/${id}`);
      setNotificacoes((prev) => prev.filter((n) => n.id !== id));
      mostrarToast("Notificação excluída.", "sucesso");
    } catch {
      mostrarToast("Não foi possível excluir a notificação.", "erro");
    }
  };

  const obterIconeTipo = (tipo) => {
    switch (tipo) {
      case "MOVIMENTACAO":
        return {
          nome: "swap-horizontal",
          cor: IFPE.green,
          bg: IFPE.greenSoft,
          borda: IFPE.greenBorder,
        };
      case "MANUTENCAO":
        return {
          nome: "construct",
          cor: IFPE.amber,
          bg: IFPE.amberSoft,
          borda: IFPE.amberBorder,
        };
      case "PENDENCIA":
        return {
          nome: "time",
          cor: IFPE.red,
          bg: IFPE.redSoft,
          borda: IFPE.redBorder,
        };
      default:
        return {
          nome: "notifications",
          cor: IFPE.greenDeep,
          bg: "rgba(11, 38, 17, 0.08)",
          borda: IFPE.borderNeutral,
        };
    }
  };

  const renderItem = ({ item }) => {
    const icone = obterIconeTipo(item.tipo);
    return (
      <GlassCard
        variant={!item.lida ? "accent" : "light"}
        noPadding
        style={[styles.card, !item.lida && styles.cardNaoLida]}
      >
        <TouchableOpacity
          style={styles.cardTouchable}
          onPress={() => marcarComoLida(item)}
          activeOpacity={0.8}
        >
          <View
            style={[
              styles.iconeContainer,
              { backgroundColor: icone.bg, borderColor: icone.borda },
            ]}
          >
            <Ionicons name={icone.nome} size={20} color={icone.cor} />
          </View>

          <View style={styles.cardCorpo}>
            <View style={styles.cardHeader}>
              <Text
                style={[styles.titulo, !item.lida && styles.tituloNegrito]}
              >
                {item.titulo || "Notificação"}
              </Text>
              {!item.lida && <View style={styles.dotNaoLida} />}
            </View>

            <Text style={styles.mensagem}>{item.mensagem}</Text>

            <View style={styles.cardRodape}>
              <Text style={styles.data}>
                {formatarDataHora(item.dataCriacao || item.createdAt)}
              </Text>
              <TouchableOpacity
                style={styles.btnExcluir}
                onPress={() => excluirNotificacao(item.id)}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="trash-outline" size={15} color={IFPE.red} />
              </TouchableOpacity>
            </View>
          </View>
        </TouchableOpacity>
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
          onTentarNovamente={onRefresh}
        />
      )}

      <View style={styles.topo}>
        <View style={styles.filtros}>
          <TouchableOpacity
            style={[styles.chip, filtro === "todas" && styles.chipAtivo]}
            onPress={() => setFiltro("todas")}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.chipTexto,
                filtro === "todas" && styles.chipTextoAtivo,
              ]}
            >
              Todas
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.chip, filtro === "nao-lidas" && styles.chipAtivo]}
            onPress={() => setFiltro("nao-lidas")}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.chipTexto,
                filtro === "nao-lidas" && styles.chipTextoAtivo,
              ]}
            >
              Não lidas
            </Text>
          </TouchableOpacity>
        </View>

        {notificacoes.some((n) => !n.lida) && (
          <TouchableOpacity
            onPress={marcarTodasComoLidas}
            style={styles.btnMarcarTodas}
            activeOpacity={0.8}
          >
            <Ionicons name="checkmark-done" size={16} color={IFPE.green} />
            <Text style={styles.btnMarcarTodasTexto}>Marcar todas</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color={IFPE.green} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={notificacoes}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.lista}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[IFPE.green]}
              tintColor={IFPE.green}
            />
          }
          ListEmptyComponent={
            <GlassCard style={styles.vazio}>
              <View style={styles.vazioIconBox}>
                <Ionicons
                  name="notifications-off-outline"
                  size={40}
                  color={IFPE.green}
                />
              </View>
              <Text style={styles.vazioTitulo}>Nenhuma notificação</Text>
              <Text style={styles.vazioSub}>
                {filtro === "nao-lidas"
                  ? "Você leu todas as notificações pendentes!"
                  : "Quando houver novidades sobre transferências ou manutenções, elas aparecerão aqui."}
              </Text>
            </GlassCard>
          }
        />
      )}
    </LiquidBackdrop>
  );
}

const styles = StyleSheet.create({
  topo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "rgba(255, 255, 255, 0.78)",
    borderBottomWidth: 1,
    borderBottomColor: IFPE.glassBorder,
  },
  filtros: { flexDirection: "row", gap: 8 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    borderWidth: 1,
    borderColor: IFPE.glassBorder,
  },
  chipAtivo: { backgroundColor: IFPE.green, borderColor: IFPE.green },
  chipTexto: { fontSize: 13, color: IFPE.inkMuted, fontWeight: "700" },
  chipTextoAtivo: { color: IFPE.white, fontWeight: "800" },
  btnMarcarTodas: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  btnMarcarTodasTexto: {
    fontSize: 12.5,
    color: IFPE.green,
    fontWeight: "800",
  },
  lista: { padding: 16, paddingBottom: 108, gap: 10 },
  card: {
    borderRadius: 20,
  },
  cardNaoLida: {
    borderLeftWidth: 4,
    borderLeftColor: IFPE.green,
  },
  cardTouchable: {
    flexDirection: "row",
    padding: 14,
    gap: 12,
  },
  iconeContainer: {
    width: 42,
    height: 42,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  cardCorpo: { flex: 1 },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  titulo: { fontSize: 14, color: IFPE.ink, fontWeight: "700", flex: 1 },
  tituloNegrito: { fontWeight: "900", color: IFPE.black },
  dotNaoLida: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: IFPE.green,
    marginLeft: 6,
  },
  mensagem: {
    fontSize: 13,
    color: IFPE.inkMuted,
    lineHeight: 18,
    marginBottom: 8,
  },
  cardRodape: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  data: { fontSize: 11, color: IFPE.inkSubtle, fontWeight: "600" },
  btnExcluir: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: IFPE.redSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  vazio: {
    alignItems: "center",
    marginTop: 40,
    paddingVertical: 32,
  },
  vazioIconBox: {
    width: 74,
    height: 74,
    borderRadius: 24,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  vazioTitulo: {
    fontSize: 16.5,
    fontWeight: "900",
    color: IFPE.black,
  },
  vazioSub: {
    fontSize: 13,
    color: IFPE.inkMuted,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 18,
  },
});
