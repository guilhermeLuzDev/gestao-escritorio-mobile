import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  FlatList,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";

export default function MovimentacaoFormScreen({ route, navigation }) {
  const { material, patrimonio, patrimonios } = route.params;
  const { usuario } = useAuth();
  const isAdm = usuario?.role === "ROLE_ADM";
  const usuarioIdAtual =
    usuario?.id ||
    usuario?.usuarioId ||
    usuario?.idUsuario ||
    usuario?.userId ||
    null;

  const [locais, setLocais] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [localSelecionado, setLocalSelecionado] = useState(null);
  const [usuarioSelecionado, setUsuarioSelecionado] = useState(usuario || null);
  const [observacao, setObservacao] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingLocais, setLoadingLocais] = useState(true);
  const [loadingUsuarios, setLoadingUsuarios] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalUsuarioVisible, setModalUsuarioVisible] = useState(false);
  const [focoObs, setFocoObs] = useState(false);

  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });
  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  useEffect(() => {
    carregarLocais();
    if (isAdm) {
      carregarUsuarios();
    } else {
      setLoadingUsuarios(false);
    }
  }, []);

  useEffect(() => {
    if (usuario) {
      setUsuarioSelecionado({ ...usuario, id: usuarioIdAtual || usuario.id });
    }
  }, [usuario, usuarioIdAtual]);

  const carregarUsuarios = async () => {
    try {
      const response = await api.get("/usuario");
      const usuariosDisponiveis = response.data
        .filter((item) => item.role !== "ROLE_ADM")
        .map((item) => ({
          ...item,
          id: item.id || item.usuarioId || item.idUsuario || item.userId,
        }));
      setUsuarios(usuariosDisponiveis);
    } catch (error) {
      mostrarToast("Não foi possível carregar os usuários.", "erro");
    } finally {
      setLoadingUsuarios(false);
    }
  };

  const carregarLocais = async () => {
    try {
      const response = await api.get("/local");
      const refPat = patrimonio || (patrimonios && patrimonios[0]);
      const localAtualId = refPat ? refPat.local?.id : material.local?.id;
      const locaisDisponiveis = response.data.filter(
        (l) => l.id !== localAtualId,
      );
      setLocais(locaisDisponiveis);
    } catch (error) {
      mostrarToast("Não foi possível carregar os locais.", "erro");
    } finally {
      setLoadingLocais(false);
    }
  };

  const handleSolicitar = async () => {
    if (!localSelecionado) {
      mostrarToast("Selecione o local de destino.", "aviso");
      return;
    }

    if (isAdm && !usuarioSelecionado) {
      mostrarToast("Selecione o usuário responsável.", "aviso");
      return;
    }

    setLoading(true);
    try {
      if (patrimonios && patrimonios.length > 0) {
        await Promise.all(
          patrimonios.map((pat) =>
            api.post("/movimentacao", {
              patrimonioId: pat.id,
              localDestinoId: localSelecionado.id,
              observacao: observacao || null,
            })
          )
        );
        mostrarToast(`${patrimonios.length} solicitações enviadas com sucesso!`, "sucesso");
      } else {
        const targetPatrimonioId = patrimonio ? patrimonio.id : (material?.patrimonios?.[0]?.id || material.id);
        await api.post("/movimentacao", {
          patrimonioId: targetPatrimonioId,
          localDestinoId: localSelecionado.id,
          observacao: observacao || null,
        });
        mostrarToast(`Transferência solicitada com sucesso!`, "sucesso");
      }
      setTimeout(() => navigation.popToTop(), 1500);
    } catch (error) {
      const msg =
        error.response?.data?.message || "Erro ao realizar transferência.";
      mostrarToast(msg, "erro");
    } finally {
      setLoading(false);
    }
  };

  const renderModal = (visivel, setVisivel, dados, selecionado, setSelecionado, titulo, icone) => (
    <Modal visible={visivel} transparent animationType="slide">
      <View style={styles.modalOverlay}>
        <View style={styles.modalCard}>
          <View style={styles.modalHandle} />
          
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderIconBox}>
              <Ionicons name={icone} size={18} color="#2563eb" />
            </View>
            <Text style={styles.modalTitulo}>{titulo}</Text>
          </View>

          <FlatList
            data={dados}
            keyExtractor={(item) => String(item.id)}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => {
              const isSelected = selecionado?.id === item.id;
              return (
                <TouchableOpacity
                  style={[styles.modalItem, isSelected && styles.modalItemSelected]}
                  onPress={() => {
                    setSelecionado(item);
                    setVisivel(false);
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.modalItemText, isSelected && styles.modalItemTextSelected]}>
                    {item.nome}
                  </Text>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={18} color="#2563eb" />
                  )}
                </TouchableOpacity>
              );
            }}
            ListEmptyComponent={
              <Text style={styles.modalVazio}>Nenhum item disponível.</Text>
            }
          />
          <TouchableOpacity
            style={styles.modalFechar}
            onPress={() => setVisivel(false)}
            activeOpacity={0.8}
          >
            <Text style={styles.modalFecharText}>Fechar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#f8fafc" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      enabled={Platform.OS === "ios"}
    >
      <Toast
        visivel={toast.visivel}
        tipo={toast.tipo}
        mensagem={toast.mensagem}
        onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
      />

      <ScrollView 
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Card do material */}
        <View style={styles.materialCard}>
          <View style={styles.materialTagRow}>
            <Ionicons name="cube" size={14} color="#2563eb" style={{ marginRight: 5 }} />
            <Text style={styles.materialLabel}>
              {patrimonios && patrimonios.length > 0 ? "TRANSFERÊNCIA EM LOTE" : "PATRIMÔNIO"}
            </Text>
          </View>

          <Text style={styles.materialNome}>{material.nome}</Text>

          {patrimonios && patrimonios.length > 0 ? (
            <View style={styles.patrimoniosChipsContainer}>
              {patrimonios.map((p) => (
                <View key={p.id} style={styles.patrimonioChip}>
                  <Ionicons name="barcode-outline" size={12} color="#2563eb" style={{ marginRight: 4 }} />
                  <Text style={styles.patrimonioChipText}>{p.codigoPatrimonio}</Text>
                </View>
              ))}
            </View>
          ) : patrimonio ? (
            <View style={styles.patrimonioChip}>
              <Ionicons name="barcode-outline" size={12} color="#2563eb" style={{ marginRight: 4 }} />
              <Text style={styles.patrimonioChipText}>{patrimonio.codigoPatrimonio}</Text>
            </View>
          ) : null}

          <View style={styles.origemRow}>
            <Ionicons name="location-outline" size={14} color="#64748b" style={{ marginRight: 6 }} />
            <Text style={styles.origemText}>
              Local atual:{" "}
              <Text style={styles.bold}>
                {patrimonio
                  ? patrimonio.local?.nome || "Não definido"
                  : patrimonios && patrimonios.length > 0
                  ? patrimonios[0].local?.nome || "Não definido"
                  : material.local?.nome || "Não definido"}
              </Text>
            </Text>
          </View>
        </View>

        {/* Card Formulário */}
        <View style={styles.formCard}>
          {/* Seletor de Usuário (apenas ADM) */}
          {isAdm && (
            <>
              <Text style={styles.label}>SOLICITANTE RESPONSÁVEL *</Text>
              {loadingUsuarios ? (
                <ActivityIndicator color="#2563eb" style={{ marginBottom: 16 }} />
              ) : (
                <TouchableOpacity
                  style={styles.selector}
                  onPress={() => setModalUsuarioVisible(true)}
                  activeOpacity={0.8}
                >
                  <View style={styles.selectorLeft}>
                    <Ionicons name="person-outline" size={18} color="#2563eb" style={{ marginRight: 10 }} />
                    <Text
                      style={
                        usuarioSelecionado
                          ? styles.selectorText
                          : styles.selectorPlaceholder
                      }
                    >
                      {usuarioSelecionado
                        ? usuarioSelecionado.nome
                        : "Selecionar colaborador..."}
                    </Text>
                  </View>
                  <Ionicons name="chevron-down" size={18} color="#94a3b8" />
                </TouchableOpacity>
              )}
            </>
          )}

          {/* Seletor de Local Destino */}
          <Text style={styles.label}>NOVO LOCAL DE DESTINO *</Text>
          {loadingLocais ? (
            <ActivityIndicator color="#2563eb" style={{ marginBottom: 16 }} />
          ) : (
            <TouchableOpacity
              style={styles.selector}
              onPress={() => setModalVisible(true)}
              activeOpacity={0.8}
            >
              <View style={styles.selectorLeft}>
                <Ionicons name="business-outline" size={18} color="#2563eb" style={{ marginRight: 10 }} />
                <Text
                  style={
                    localSelecionado
                      ? styles.selectorText
                      : styles.selectorPlaceholder
                  }
                >
                  {localSelecionado ? localSelecionado.nome : "Selecionar destino..."}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={18} color="#94a3b8" />
            </TouchableOpacity>
          )}

          {/* Observação */}
          <Text style={styles.label}>JUSTIFICATIVA / OBSERVAÇÃO (OPCIONAL)</Text>
          <View style={[styles.inputWrapperMultiline, focoObs && styles.inputWrapperFocado]}>
            <TextInput
              style={styles.inputMultiline}
              value={observacao}
              onChangeText={setObservacao}
              onFocus={() => setFocoObs(true)}
              onBlur={() => setFocoObs(false)}
              placeholder="Ex: Mudança de sala para alocação de nova equipe..."
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={3}
            />
          </View>

          {/* Botão de Envio */}
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleSolicitar}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <View style={styles.buttonContent}>
                <Ionicons name="swap-horizontal" size={19} color="#fff" style={{ marginRight: 8 }} />
                <Text style={styles.buttonText}>CONFIRMAR TRANSFERÊNCIA</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>

      {renderModal(
        modalVisible,
        setModalVisible,
        locais,
        localSelecionado,
        setLocalSelecionado,
        "Selecionar Local de Destino",
        "location",
      )}

      {renderModal(
        modalUsuarioVisible,
        setModalUsuarioVisible,
        usuarios,
        usuarioSelecionado,
        setUsuarioSelecionado,
        "Selecionar Colaborador",
        "person",
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 36,
  },
  materialCard: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  materialTagRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 6,
  },
  materialLabel: {
    fontSize: 11,
    color: "#2563eb",
    fontWeight: "800",
    letterSpacing: 0.6,
  },
  materialNome: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 8,
  },
  patrimoniosChipsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 10,
  },
  patrimonioChip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eff6ff",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#bfdbfe",
    alignSelf: "flex-start",
    marginBottom: 8,
  },
  patrimonioChipText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#1e40af",
  },
  origemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  origemText: {
    fontSize: 13,
    color: "#64748b",
  },
  bold: {
    fontWeight: "700",
    color: "#0f172a",
  },

  formCard: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 6,
    marginTop: 10,
    letterSpacing: 0.6,
  },
  selector: {
    backgroundColor: "#f8fafc",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  selectorLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  selectorText: {
    fontSize: 14.5,
    color: "#0f172a",
    fontWeight: "600",
  },
  selectorPlaceholder: {
    fontSize: 14,
    color: "#94a3b8",
  },
  inputWrapperMultiline: {
    backgroundColor: "#f8fafc",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 14,
    padding: 12,
    marginBottom: 20,
  },
  inputWrapperFocado: {
    borderColor: "#2563eb",
    backgroundColor: "#ffffff",
  },
  inputMultiline: {
    height: 72,
    fontSize: 14.5,
    color: "#0f172a",
    textAlignVertical: "top",
  },
  button: {
    backgroundColor: "#2563eb",
    borderRadius: 14,
    height: 50,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
    marginTop: 4,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.4,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15, 23, 42, 0.55)",
  },
  modalCard: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    maxHeight: "75%",
  },
  modalHandle: {
    width: 36,
    height: 4,
    backgroundColor: "#cbd5e1",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  modalHeaderIconBox: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  modalTitulo: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0f172a",
  },
  modalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 4,
  },
  modalItemSelected: {
    backgroundColor: "#eff6ff",
  },
  modalItemText: {
    fontSize: 14.5,
    color: "#334155",
    fontWeight: "500",
  },
  modalItemTextSelected: {
    color: "#2563eb",
    fontWeight: "700",
  },
  modalVazio: {
    textAlign: "center",
    color: "#94a3b8",
    paddingVertical: 20,
    fontSize: 13,
  },
  modalFechar: {
    marginTop: 14,
    paddingVertical: 12,
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    alignItems: "center",
  },
  modalFecharText: {
    color: "#475569",
    fontSize: 14,
    fontWeight: "700",
  },
});
