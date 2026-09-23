import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  TextInput,
  Modal,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import api from "../services/api";
import Toast from "../components/Toast";

export default function SolicitacoesPendentesScreen() {
  const [abaAtiva, setAbaAtiva] = useState("transferencias"); // 'transferencias' | 'manutencoes'
  const [transferencias, setTransferencias] = useState([]);
  const [manutencoes, setManutencoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [modalVisible, setModalVisible] = useState(false);
  const [itemSelecionado, setItemSelecionado] = useState(null);
  const [acao, setAcao] = useState(null); // 'aprovar' | 'reprovar'
  const [observacaoAdmin, setObservacaoAdmin] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState({ visivel: false, tipo: "info", mensagem: "" });

  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  useFocusEffect(
    useCallback(() => {
      carregarTodas();
    }, [])
  );

  const carregarTodas = async () => {
    setLoading(true);
    try {
      const [resTransf, resManut] = await Promise.all([
        api.get("/movimentacao/pendentes"),
        api.get("/manutencao/pendentes"),
      ]);
      setTransferencias(resTransf.data || []);
      setManutencoes(resManut.data || []);
    } catch {
      mostrarToast("Não foi possível carregar as solicitações.", "erro");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    carregarTodas();
  };

  const abrirModal = (item, tipoAcao) => {
    setItemSelecionado(item);
    setAcao(tipoAcao);
    setObservacaoAdmin("");
    setModalVisible(true);
  };

  const confirmarAcao = async () => {
    setSalvando(true);
    try {
      const endpoint =
        abaAtiva === "transferencias"
          ? `/movimentacao/${itemSelecionado.id}/${acao}`
          : `/manutencao/${itemSelecionado.id}/${acao}`;

      await api.put(endpoint, { observacaoAdmin });

      setModalVisible(false);
      mostrarToast(
        acao === "aprovar" ? "Solicitação aprovada com sucesso!" : "Solicitação reprovada.",
        acao === "aprovar" ? "sucesso" : "aviso"
      );
      carregarTodas();
    } catch {
      mostrarToast("Erro ao processar solicitação.", "erro");
    } finally {
      setSalvando(false);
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

  const renderItemTransferencia = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardMaterialNome}>
            {item.patrimonio?.material?.nome || item.patrimonio?.nome || "Material"}
          </Text>
          <View style={styles.badgePatrimonio}>
            <Ionicons name="barcode-outline" size={12} color="#2563eb" />
            <Text style={styles.badgePatrimonioTexto}>
              {item.patrimonio?.codigoPatrimonio || "PAT-" + item.patrimonio?.id}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.rotaBox}>
        <View style={styles.rotaItem}>
          <Text style={styles.rotaLabel}>DE</Text>
          <Text style={styles.rotaNome}>{item.localOrigem?.nome || "Origem"}</Text>
        </View>
        <Ionicons name="arrow-forward" size={16} color="#2563eb" />
        <View style={styles.rotaItem}>
          <Text style={styles.rotaLabel}>PARA</Text>
          <Text style={styles.rotaNome}>{item.localDestino?.nome || "Destino"}</Text>
        </View>
      </View>

      <View style={styles.solicitanteRow}>
        <Ionicons name="person-outline" size={14} color="#64748b" />
        <Text style={styles.solicitanteTexto}>
          Solicitado por: <Text style={{ fontWeight: "700", color: "#334155" }}>{item.solicitante?.nome || "Colaborador"}</Text>
        </Text>
      </View>

      {item.observacao ? (
        <View style={styles.obsBox}>
          <Text style={styles.obsTexto}>"{item.observacao}"</Text>
        </View>
      ) : null}

      <View style={styles.cardAcoes}>
        <TouchableOpacity
          style={[styles.btnAcao, styles.btnReprovar]}
          onPress={() => abrirModal(item, "reprovar")}
        >
          <Ionicons name="close" size={16} color="#dc2626" />
          <Text style={[styles.btnAcaoTexto, { color: "#dc2626" }]}>Reprovar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btnAcao, styles.btnAprovar]}
          onPress={() => abrirModal(item, "aprovar")}
        >
          <Ionicons name="checkmark" size={16} color="#ffffff" />
          <Text style={[styles.btnAcaoTexto, { color: "#ffffff" }]}>Aprovar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderItemManutencao = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardMaterialNome}>
            {item.patrimonio?.material?.nome || item.patrimonio?.nome || "Equipamento"}
          </Text>
          <View style={[styles.badgePatrimonio, { backgroundColor: "#fffbeb", borderColor: "#fde68a" }]}>
            <Ionicons name="construct-outline" size={12} color="#d97706" />
            <Text style={[styles.badgePatrimonioTexto, { color: "#d97706" }]}>
              {item.patrimonio?.codigoPatrimonio || "PAT-" + item.patrimonio?.id}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.solicitanteRow}>
        <Ionicons name="person-outline" size={14} color="#64748b" />
        <Text style={styles.solicitanteTexto}>
          Solicitado por: <Text style={{ fontWeight: "700", color: "#334155" }}>{item.solicitante?.nome || "Colaborador"}</Text>
        </Text>
      </View>

      <View style={styles.solicitanteRow}>
        <Ionicons name="calendar-outline" size={14} color="#64748b" />
        <Text style={styles.solicitanteTexto}>
          Data: {formatarData(item.dataSolicitacao)}
        </Text>
      </View>

      <View style={styles.defeitoBox}>
        <Text style={styles.defeitoLabel}>Defeito relatado:</Text>
        <Text style={styles.defeitoTexto}>"{item.descricao}"</Text>
      </View>

      <View style={styles.cardAcoes}>
        <TouchableOpacity
          style={[styles.btnAcao, styles.btnReprovar]}
          onPress={() => abrirModal(item, "reprovar")}
        >
          <Ionicons name="close" size={16} color="#dc2626" />
          <Text style={[styles.btnAcaoTexto, { color: "#dc2626" }]}>Reprovar</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btnAcao, styles.btnAprovar]}
          onPress={() => abrirModal(item, "aprovar")}
        >
          <Ionicons name="checkmark" size={16} color="#ffffff" />
          <Text style={[styles.btnAcaoTexto, { color: "#ffffff" }]}>Aprovar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const dadosAtivos =
    abaAtiva === "transferencias" ? transferencias : manutencoes;

  return (
    <View style={styles.container}>
      <Toast
        visivel={toast.visivel}
        tipo={toast.tipo}
        mensagem={toast.mensagem}
        onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
      />

      {/* Segmented Control de Abas */}
      <View style={styles.tabContainer}>
        <View style={styles.segmentedWrapper}>
          <TouchableOpacity
            style={[
              styles.segmentedBtn,
              abaAtiva === "transferencias" && styles.segmentedBtnAtivo,
            ]}
            onPress={() => setAbaAtiva("transferencias")}
          >
            <Ionicons
              name="swap-horizontal"
              size={16}
              color={abaAtiva === "transferencias" ? "#2563eb" : "#64748b"}
            />
            <Text
              style={[
                styles.segmentedBtnTexto,
                abaAtiva === "transferencias" && styles.segmentedBtnTextoAtivo,
              ]}
            >
              Transferências
            </Text>
            {transferencias.length > 0 && (
              <View
                style={[
                  styles.contadorPill,
                  abaAtiva === "transferencias" && styles.contadorPillAtivo,
                ]}
              >
                <Text
                  style={[
                    styles.contadorPillTexto,
                    abaAtiva === "transferencias" && styles.contadorPillTextoAtivo,
                  ]}
                >
                  {transferencias.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentedBtn,
              abaAtiva === "manutencoes" && styles.segmentedBtnAtivo,
            ]}
            onPress={() => setAbaAtiva("manutencoes")}
          >
            <Ionicons
              name="construct"
              size={15}
              color={abaAtiva === "manutencoes" ? "#2563eb" : "#64748b"}
            />
            <Text
              style={[
                styles.segmentedBtnTexto,
                abaAtiva === "manutencoes" && styles.segmentedBtnTextoAtivo,
              ]}
            >
              Manutenções
            </Text>
            {manutencoes.length > 0 && (
              <View
                style={[
                  styles.contadorPill,
                  abaAtiva === "manutencoes" && styles.contadorPillAtivo,
                ]}
              >
                <Text
                  style={[
                    styles.contadorPillTexto,
                    abaAtiva === "manutencoes" && styles.contadorPillTextoAtivo,
                  ]}
                >
                  {manutencoes.length}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Lista de Solicitações */}
      {loading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Carregando solicitações...</Text>
        </View>
      ) : (
        <FlatList
          data={dadosAtivos}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.lista}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#2563eb"]}
            />
          }
          renderItem={
            abaAtiva === "transferencias"
              ? renderItemTransferencia
              : renderItemManutencao
          }
          ListEmptyComponent={
            <View style={styles.vazioContainer}>
              <View style={styles.vazioIcone}>
                <Ionicons name="checkmark-done-circle-outline" size={48} color="#94a3b8" />
              </View>
              <Text style={styles.vazioTitulo}>Tudo em dia!</Text>
              <Text style={styles.vazioSub}>
                Nenhuma solicitação de {abaAtiva} aguardando aprovação no momento.
              </Text>
            </View>
          }
        />
      )}

      {/* Modal Bottom Sheet de Confirmação */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitulo}>
              {acao === "aprovar" ? "Aprovar solicitação" : "Reprovar solicitação"}
            </Text>
            <Text style={styles.modalDesc}>
              {itemSelecionado?.patrimonio?.material?.nome ||
                itemSelecionado?.patrimonio?.nome ||
                "Item selecionado"}{" "}
              ({itemSelecionado?.patrimonio?.codigoPatrimonio || "PAT-" + itemSelecionado?.patrimonio?.id})
            </Text>

            <Text style={styles.labelInput}>Observação do Administrador (opcional)</Text>
            <TextInput
              style={styles.modalInputMultiline}
              value={observacaoAdmin}
              onChangeText={setObservacaoAdmin}
              placeholder="Digite um parecer ou instrução..."
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={3}
              textAlignVertical="top"
            />

            <View style={styles.modalAcoes}>
              <TouchableOpacity
                style={styles.modalBtnCancelar}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.modalBtnCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modalBtnConfirmar,
                  acao === "aprovar" ? styles.btnAprovarFull : styles.btnReprovarFull,
                ]}
                onPress={confirmarAcao}
                disabled={salvando}
              >
                {salvando ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <Text style={styles.modalBtnConfirmarTexto}>
                    {acao === "aprovar" ? "Confirmar Aprovação" : "Confirmar Reprovação"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  tabContainer: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  segmentedWrapper: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    borderRadius: 14,
    padding: 4,
    gap: 4,
  },
  segmentedBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
  },
  segmentedBtnAtivo: {
    backgroundColor: "#ffffff",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  segmentedBtnTexto: { fontSize: 13, fontWeight: "600", color: "#64748b" },
  segmentedBtnTextoAtivo: { color: "#2563eb", fontWeight: "700" },
  contadorPill: {
    backgroundColor: "#e2e8f0",
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  contadorPillAtivo: { backgroundColor: "#eff6ff" },
  contadorPillTexto: { fontSize: 11, fontWeight: "700", color: "#475569" },
  contadorPillTextoAtivo: { color: "#2563eb" },
  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingText: { fontSize: 14, color: "#64748b", fontWeight: "500" },
  lista: { padding: 16, gap: 12 },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  cardMaterialNome: { fontSize: 16, fontWeight: "700", color: "#0f172a", lineHeight: 22 },
  badgePatrimonio: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#eff6ff",
    borderWidth: 1,
    borderColor: "#bfdbfe",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 4,
  },
  badgePatrimonioTexto: { fontSize: 11, fontWeight: "700", color: "#2563eb" },
  rotaBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f8fafc",
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#f1f5f9",
  },
  rotaItem: { flex: 1, alignItems: "center" },
  rotaLabel: { fontSize: 10, color: "#94a3b8", fontWeight: "700", letterSpacing: 0.4 },
  rotaNome: { fontSize: 13, fontWeight: "600", color: "#0f172a", marginTop: 2, textAlign: "center" },
  solicitanteRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  solicitanteTexto: { fontSize: 13, color: "#64748b" },
  obsBox: {
    backgroundColor: "#f8fafc",
    borderRadius: 8,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: "#2563eb",
  },
  obsTexto: { fontSize: 12, color: "#475569", fontStyle: "italic" },
  defeitoBox: {
    backgroundColor: "#fffbeb",
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: "#fde68a",
  },
  defeitoLabel: { fontSize: 11, fontWeight: "700", color: "#b45309", textTransform: "uppercase" },
  defeitoTexto: { fontSize: 13, color: "#78350f", marginTop: 3, fontStyle: "italic" },
  cardAcoes: { flexDirection: "row", gap: 10, marginTop: 4 },
  btnAcao: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 11,
    borderRadius: 10,
  },
  btnReprovar: { backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fecaca" },
  btnAprovar: { backgroundColor: "#2563eb" },
  btnAprovarFull: { backgroundColor: "#2563eb" },
  btnReprovarFull: { backgroundColor: "#dc2626" },
  btnAcaoTexto: { fontWeight: "700", fontSize: 14 },
  vazioContainer: { alignItems: "center", marginTop: 60, paddingHorizontal: 32 },
  vazioIcone: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  vazioTitulo: { fontSize: 17, fontWeight: "700", color: "#1e293b", marginBottom: 6 },
  vazioSub: { fontSize: 13, color: "#94a3b8", textAlign: "center", lineHeight: 18 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: "rgba(15, 23, 42, 0.5)", justifyContent: "flex-end" },
  modalCard: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
  },
  modalHandle: {
    width: 36,
    height: 4,
    backgroundColor: "#cbd5e1",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  modalTitulo: { fontSize: 18, fontWeight: "700", color: "#0f172a", marginBottom: 4 },
  modalDesc: { fontSize: 13, color: "#64748b", marginBottom: 16 },
  labelInput: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  modalInputMultiline: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    color: "#0f172a",
    minHeight: 85,
    marginBottom: 20,
  },
  modalAcoes: { flexDirection: "row", gap: 12 },
  modalBtnCancelar: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
  },
  modalBtnCancelarTexto: { color: "#475569", fontWeight: "600", fontSize: 15 },
  modalBtnConfirmar: { flex: 1.5, paddingVertical: 14, alignItems: "center", borderRadius: 12 },
  modalBtnConfirmarTexto: { color: "#ffffff", fontWeight: "700", fontSize: 15 },
});