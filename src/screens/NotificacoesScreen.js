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

export default function NotificacoesScreen({ navigation }) {
  const [notificacoes, setNotificacoes] = useState([]);
  const [filtro, setFiltro] = useState("todas"); // 'todas' | 'nao-lidas'
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useState({ visivel: false, tipo: "info", mensagem: "" });

  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  useFocusEffect(
    useCallback(() => {
      carregarNotificacoes();
    }, [filtro])
  );

  const carregarNotificacoes = async () => {
    try {
      const endpoint = filtro === "nao-lidas" ? "/notificacao/nao-lidas" : "/notificacao";
      const response = await api.get(endpoint);
      setNotificacoes(response.data || []);
    } catch {
      mostrarToast("Não foi possível carregar as notificações.", "erro");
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
      // Ignora falha silenciosa ao marcar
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

  const formatarData = (dataString) => {
    if (!dataString) return "";
    const data = new Date(dataString);
    if (isNaN(data.getTime())) return "";
    return data.toLocaleDateString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const obterIconeTipo = (tipo) => {
    switch (tipo) {
      case "MOVIMENTACAO":
        return { nome: "swap-horizontal", cor: "#1a73e8", bg: "#e8f0fe" };
      case "MANUTENCAO":
        return { nome: "construct", cor: "#f2994a", bg: "#fef6ec" };
      case "PENDENCIA":
        return { nome: "time", cor: "#9334ea", bg: "#f3e8ff" };
      default:
        return { nome: "notifications", cor: "#5f6368", bg: "#f1f3f4" };
    }
  };

  const renderItem = ({ item }) => {
    const icone = obterIconeTipo(item.tipo);
    return (
      <TouchableOpacity
        style={[styles.card, !item.lida && styles.cardNaoLida]}
        onPress={() => marcarComoLida(item)}
        activeOpacity={0.8}
      >
        <View style={[styles.iconeContainer, { backgroundColor: icone.bg }]}>
          <Ionicons name={icone.nome} size={20} color={icone.cor} />
        </View>

        <View style={styles.cardCorpo}>
          <View style={styles.cardHeader}>
            <Text style={[styles.titulo, !item.lida && styles.tituloNegrito]}>
              {item.titulo || "Notificação"}
            </Text>
            {!item.lida && <View style={styles.dotNaoLida} />}
          </View>

          <Text style={styles.mensagem}>{item.mensagem}</Text>

          <View style={styles.cardRodape}>
            <Text style={styles.data}>
              {formatarData(item.dataCriacao || item.createdAt)}
            </Text>
            <TouchableOpacity
              onPress={() => excluirNotificacao(item.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="trash-outline" size={16} color="#9aa0a6" />
            </TouchableOpacity>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <Toast
        visivel={toast.visivel}
        tipo={toast.tipo}
        mensagem={toast.mensagem}
        onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
      />

      {/* Barra de Filtros e Ação */}
      <View style={styles.topo}>
        <View style={styles.filtros}>
          <TouchableOpacity
            style={[styles.chip, filtro === "todas" && styles.chipAtivo]}
            onPress={() => setFiltro("todas")}
          >
            <Text style={[styles.chipTexto, filtro === "todas" && styles.chipTextoAtivo]}>
              Todas
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.chip, filtro === "nao-lidas" && styles.chipAtivo]}
            onPress={() => setFiltro("nao-lidas")}
          >
            <Text style={[styles.chipTexto, filtro === "nao-lidas" && styles.chipTextoAtivo]}>
              Não lidas
            </Text>
          </TouchableOpacity>
        </View>

        {notificacoes.some((n) => !n.lida) && (
          <TouchableOpacity
            onPress={marcarTodasComoLidas}
            style={styles.btnMarcarTodas}
          >
            <Ionicons name="checkmark-done" size={16} color="#1a73e8" />
            <Text style={styles.btnMarcarTodasTexto}>Marcar todas</Text>
          </TouchableOpacity>
        )}
      </View>

      {loading ? (
        <ActivityIndicator color="#1a73e8" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={notificacoes}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.lista}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#1a73e8"]}
            />
          }
          ListEmptyComponent={
            <View style={styles.vazio}>
              <Ionicons name="notifications-off-outline" size={54} color="#dadce0" />
              <Text style={styles.vazioTitulo}>Nenhuma notificação</Text>
              <Text style={styles.vazioSub}>
                {filtro === "nao-lidas"
                  ? "Você leu todas as notificações pendentes!"
                  : "Quando houver novidades sobre transferências ou manutenções, elas aparecerão aqui."}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f4f6f9" },
  topo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#dadce0",
  },
  filtros: { flexDirection: "row", gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: "#f1f3f4",
  },
  chipAtivo: { backgroundColor: "#1a73e8" },
  chipTexto: { fontSize: 13, color: "#5f6368", fontWeight: "600" },
  chipTextoAtivo: { color: "#ffffff" },
  btnMarcarTodas: { flexDirection: "row", alignItems: "center", gap: 4 },
  btnMarcarTodasTexto: { fontSize: 13, color: "#1a73e8", fontWeight: "600" },
  lista: { padding: 16, gap: 10 },
  card: {
    flexDirection: "row",
    backgroundColor: "#ffffff",
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: "#dadce0",
    gap: 12,
  },
  cardNaoLida: {
    backgroundColor: "#f8faff",
    borderColor: "#c5d8fa",
    borderLeftWidth: 4,
    borderLeftColor: "#1a73e8",
  },
  iconeContainer: {
    width: 38,
    height: 38,
    borderRadius: 10,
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
  titulo: { fontSize: 14, color: "#3c4043", fontWeight: "500" },
  tituloNegrito: { fontWeight: "700", color: "#202124" },
  dotNaoLida: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#1a73e8",
  },
  mensagem: { fontSize: 13, color: "#5f6368", lineHeight: 18, marginBottom: 8 },
  cardRodape: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  data: { fontSize: 11, color: "#9aa0a6" },
  vazio: { alignItems: "center", marginTop: 70, paddingHorizontal: 32 },
  vazioTitulo: { fontSize: 16, fontWeight: "700", color: "#3c4043", marginTop: 12 },
  vazioSub: { fontSize: 13, color: "#9aa0a6", textAlign: "center", marginTop: 6, lineHeight: 18 },
});
