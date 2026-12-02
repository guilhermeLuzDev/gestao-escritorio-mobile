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
import OfflineBanner from "../components/OfflineBanner";
import LiquidBackdrop from "../components/LiquidBackdrop";
import GlassCard from "../components/GlassCard";
import GlassButton from "../components/GlassButton";
import { IFPE } from "../theme/theme";
import { validarFormularioMovimentacao } from "../utils/validators";
import {
  CACHE_KEYS,
  salvarCache,
  lerCache,
  isErroDeConexao,
} from "../services/cacheService";
import { dispararHapticoSucesso, dispararHapticoErro } from "../utils/haptics";

export default function MovimentacaoFormScreen({ route, navigation }) {
  const { material, patrimonio, patrimonios } = route.params || {};
  const { usuario } = useAuth();

  const listaAlvos =
    patrimonios && patrimonios.length > 0
      ? patrimonios
      : patrimonio
      ? [patrimonio]
      : material?.patrimonios?.[0]
      ? [material.patrimonios[0]]
      : [];

  const isLote = patrimonios && patrimonios.length > 0;
  const materiaisDistintos = Array.from(
    new Set(listaAlvos.map((p) => p?.material?.nome).filter(Boolean))
  );
  const tituloMaterial =
    materiaisDistintos.length > 1
      ? `${materiaisDistintos.length} materiais diferentes`
      : materiaisDistintos[0] || material?.nome || "Patrimônio";

  const [locais, setLocais] = useState([]);
  const [localSelecionado, setLocalSelecionado] = useState(null);
  const [observacao, setObservacao] = useState("");
  const [loading, setLoading] = useState(false);
  const [loadingLocais, setLoadingLocais] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [focoObs, setFocoObs] = useState(false);
  const [errosCampos, setErrosCampos] = useState({});
  const [usandoCache, setUsandoCache] = useState(false);
  const [cacheUpdatedAt, setCacheUpdatedAt] = useState(null);

  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });
  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  useEffect(() => {
    carregarLocais();
  }, []);

  const carregarLocais = async () => {
    setLoadingLocais(true);
    try {
      const response = await api.get("/local");
      const todosLocais = response.data || [];
      await salvarCache(CACHE_KEYS.LOCAIS, todosLocais);
      aplicarFiltroLocais(todosLocais);
      setUsandoCache(false);
    } catch (error) {
      const cache = await lerCache(CACHE_KEYS.LOCAIS);
      if (cache?.data) {
        aplicarFiltroLocais(cache.data);
        setUsandoCache(true);
        setCacheUpdatedAt(cache.updatedAt);
      } else {
        mostrarToast("Não foi possível carregar os locais.", "erro");
      }
    } finally {
      setLoadingLocais(false);
    }
  };

  const aplicarFiltroLocais = (todosLocais) => {
    // Se todos os patrimônios estão no mesmo local, ocultamos esse local como destino
    const locaisOrigemIds = Array.from(
      new Set(
        listaAlvos
          .map((p) => p?.local?.id || material?.local?.id)
          .filter(Boolean)
      )
    );
    if (locaisOrigemIds.length === 1) {
      setLocais(todosLocais.filter((l) => l.id !== locaisOrigemIds[0]));
    } else {
      setLocais(todosLocais);
    }
  };

  const limparErro = (campo) => {
    if (errosCampos[campo]) {
      setErrosCampos((prev) => {
        const next = { ...prev };
        delete next[campo];
        return next;
      });
    }
  };

  const handleSolicitar = async () => {
    const validacao = validarFormularioMovimentacao({
      localSelecionado,
      observacao,
      patrimoniosLista: listaAlvos,
    });
    setErrosCampos(validacao.erros);

    if (!validacao.valido) {
      dispararHapticoErro();
      mostrarToast(
        validacao.primeiroErro || "Revise os dados informados.",
        "aviso"
      );
      return;
    }

    setLoading(true);
    try {
      if (isLote) {
        // Envia apenas os patrimônios que ainda não estão no local de destino
        const elegiveis = listaAlvos.filter(
          (pat) => pat?.local?.id !== localSelecionado.id
        );
        const ignorados = listaAlvos.length - elegiveis.length;

        await Promise.all(
          elegiveis.map((pat) =>
            api.post("/movimentacao", {
              patrimonioId: pat.id,
              localDestinoId: localSelecionado.id,
              observacao: observacao.trim() || null,
            })
          )
        );

        dispararHapticoSucesso();
        const sufixoIgnorados =
          ignorados > 0 ? ` (${ignorados} já estava(m) no destino)` : "";
        mostrarToast(
          `${elegiveis.length} solicitação(ões) enviada(s) com sucesso!${sufixoIgnorados}`,
          "sucesso"
        );
      } else {
        const targetPatrimonioId =
          patrimonio?.id || material?.patrimonios?.[0]?.id || material?.id;
        await api.post("/movimentacao", {
          patrimonioId: targetPatrimonioId,
          localDestinoId: localSelecionado.id,
          observacao: observacao.trim() || null,
        });
        dispararHapticoSucesso();
        mostrarToast("Transferência solicitada com sucesso!", "sucesso");
      }
      setTimeout(() => navigation.popToTop(), 1500);
    } catch (error) {
      dispararHapticoErro();
      const msg = isErroDeConexao(error)
        ? "Sem conexão com o servidor. Dados validados localmente — tente novamente ao reconectar."
        : error.response?.data?.message || "Erro ao solicitar transferência.";
      mostrarToast(msg, "erro");
    } finally {
      setLoading(false);
    }
  };

  const renderErro = (campo) => {
    if (!errosCampos[campo]) return null;
    return (
      <View style={styles.erroRow}>
        <Ionicons name="alert-circle" size={13} color={IFPE.red} />
        <Text style={styles.erroTexto}>{errosCampos[campo]}</Text>
      </View>
    );
  };

  const localAtualResumo = () => {
    const nomes = Array.from(
      new Set(
        listaAlvos
          .map((p) => p?.local?.nome || material?.local?.nome)
          .filter(Boolean)
      )
    );
    if (nomes.length === 0) return "Não definido";
    if (nomes.length === 1) return nomes[0];
    return `${nomes.length} locais distintos`;
  };

  return (
    <LiquidBackdrop variant="light">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        enabled={Platform.OS === "ios"}
      >
        <Toast
          visivel={toast.visivel}
          tipo={toast.tipo}
          mensagem={toast.mensagem}
          onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
        />

        {usandoCache && (
          <OfflineBanner
            updatedAt={cacheUpdatedAt}
            onTentarNovamente={carregarLocais}
            mensagem="Offline — locais carregados do cache local"
          />
        )}

        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Card do material */}
          <GlassCard variant="strong" style={styles.materialCard}>
            <View style={styles.materialTagRow}>
              <Ionicons
                name="cube"
                size={14}
                color={IFPE.green}
                style={{ marginRight: 5 }}
              />
              <Text style={styles.materialLabel}>
                {isLote
                  ? `TRANSFERÊNCIA EM LOTE (${listaAlvos.length})`
                  : "PATRIMÔNIO"}
              </Text>
            </View>

            <Text style={styles.materialNome}>{tituloMaterial}</Text>

            {listaAlvos.length > 0 && (
              <View style={styles.patrimoniosChipsContainer}>
                {listaAlvos.map((p) => (
                  <View
                    key={p.id || p.codigoPatrimonio}
                    style={styles.patrimonioChip}
                  >
                    <Ionicons
                      name="barcode-outline"
                      size={12}
                      color={IFPE.green}
                      style={{ marginRight: 4 }}
                    />
                    <Text style={styles.patrimonioChipText}>
                      {p.codigoPatrimonio || `PAT-${p.id}`}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.origemRow}>
              <Ionicons
                name="location-outline"
                size={14}
                color={IFPE.inkMuted}
                style={{ marginRight: 6 }}
              />
              <Text style={styles.origemText}>
                Local atual:{" "}
                <Text style={styles.bold}>{localAtualResumo()}</Text>
              </Text>
            </View>
          </GlassCard>

          {/* Card Formulário */}
          <GlassCard variant="light" style={styles.formCard}>
            {/* Solicitante autenticado (registrado automaticamente via JWT no backend) */}
            <View style={styles.solicitanteBanner}>
              <Ionicons
                name="person-circle-outline"
                size={20}
                color={IFPE.green}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.solicitanteBannerLabel}>
                  SOLICITANTE REGISTRADO
                </Text>
                <Text style={styles.solicitanteBannerNome}>
                  {usuario?.nome || "Usuário autenticado"}
                </Text>
              </View>
            </View>

            {/* Seletor de Local Destino */}
            <Text style={styles.label}>NOVO LOCAL DE DESTINO *</Text>
            {loadingLocais ? (
              <ActivityIndicator
                color={IFPE.green}
                style={{ marginBottom: 16 }}
              />
            ) : (
              <TouchableOpacity
                style={[
                  styles.selector,
                  errosCampos.localDestino && styles.inputErro,
                ]}
                onPress={() => setModalVisible(true)}
                activeOpacity={0.8}
              >
                <View style={styles.selectorLeft}>
                  <Ionicons
                    name="business-outline"
                    size={18}
                    color={errosCampos.localDestino ? IFPE.red : IFPE.green}
                    style={{ marginRight: 10 }}
                  />
                  <Text
                    style={
                      localSelecionado
                        ? styles.selectorText
                        : styles.selectorPlaceholder
                    }
                  >
                    {localSelecionado
                      ? localSelecionado.nome
                      : "Selecionar destino..."}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-down"
                  size={18}
                  color={IFPE.inkSubtle}
                />
              </TouchableOpacity>
            )}
            {renderErro("localDestino")}

            {/* Observação */}
            <View style={styles.labelRow}>
              <Text style={styles.label}>
                JUSTIFICATIVA / OBSERVAÇÃO (OPCIONAL)
              </Text>
              <Text style={styles.charCounter}>{observacao.length}/500</Text>
            </View>
            <View
              style={[
                styles.inputWrapperMultiline,
                focoObs && styles.inputWrapperFocado,
                errosCampos.observacao && styles.inputErro,
              ]}
            >
              <TextInput
                style={styles.inputMultiline}
                value={observacao}
                onChangeText={(texto) => {
                  setObservacao(texto);
                  limparErro("observacao");
                }}
                onFocus={() => setFocoObs(true)}
                onBlur={() => setFocoObs(false)}
                placeholder="Ex: Mudança de sala para alocação de nova equipe..."
                placeholderTextColor={IFPE.inkSubtle}
                multiline
                maxLength={500}
                numberOfLines={3}
                selectionColor={IFPE.green}
              />
            </View>
            {renderErro("observacao")}

            <Text style={styles.infoFluxoText}>
              A solicitação será registrada como PENDENTE até aprovação
              administrativa.
            </Text>

            {/* Botão de Envio Liquid Glass */}
            <GlassButton
              title="SOLICITAR TRANSFERÊNCIA"
              iconLeft="swap-horizontal"
              loading={loading}
              onPress={handleSolicitar}
            />
          </GlassCard>
        </ScrollView>

        {/* Modal de Locais */}
        <Modal
          visible={modalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setModalVisible(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalCard}>
              <View style={styles.modalHandle} />

              <View style={styles.modalHeader}>
                <View style={styles.modalHeaderIconBox}>
                  <Ionicons name="location" size={18} color={IFPE.green} />
                </View>
                <Text style={styles.modalTitulo}>
                  Selecionar Local de Destino
                </Text>
              </View>

              <FlatList
                data={locais}
                keyExtractor={(item) => String(item.id)}
                showsVerticalScrollIndicator={false}
                renderItem={({ item }) => {
                  const isSelected = localSelecionado?.id === item.id;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.modalItem,
                        isSelected && styles.modalItemSelected,
                      ]}
                      onPress={() => {
                        setLocalSelecionado(item);
                        limparErro("localDestino");
                        setModalVisible(false);
                      }}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.modalItemText,
                          isSelected && styles.modalItemTextSelected,
                        ]}
                      >
                        {item.nome}
                      </Text>
                      {isSelected && (
                        <Ionicons
                          name="checkmark-circle"
                          size={19}
                          color={IFPE.green}
                        />
                      )}
                    </TouchableOpacity>
                  );
                }}
                ListEmptyComponent={
                  <Text style={styles.modalVazio}>
                    Nenhum local disponível.
                  </Text>
                }
              />
              <TouchableOpacity
                style={styles.modalFechar}
                onPress={() => setModalVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalFecharText}>Fechar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </LiquidBackdrop>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 108 },
  materialCard: {
    marginBottom: 14,
  },
  materialTagRow: { flexDirection: "row", alignItems: "center", marginBottom: 6 },
  materialLabel: {
    fontSize: 11,
    color: IFPE.green,
    fontWeight: "900",
    letterSpacing: 0.7,
  },
  materialNome: {
    fontSize: 18.5,
    fontWeight: "900",
    color: IFPE.black,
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
    backgroundColor: IFPE.greenSoft,
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    alignSelf: "flex-start",
  },
  patrimonioChipText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: IFPE.greenDark,
  },
  origemRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: IFPE.borderNeutral,
  },
  origemText: { fontSize: 13, color: IFPE.inkMuted },
  bold: { fontWeight: "800", color: IFPE.black },
  formCard: {},
  solicitanteBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  solicitanteBannerLabel: {
    fontSize: 9.5,
    fontWeight: "800",
    color: IFPE.greenDark,
    letterSpacing: 0.5,
  },
  solicitanteBannerNome: {
    fontSize: 14,
    fontWeight: "800",
    color: IFPE.black,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
  },
  label: {
    fontSize: 11,
    fontWeight: "800",
    color: IFPE.inkMuted,
    marginBottom: 6,
    marginTop: 10,
    letterSpacing: 0.6,
  },
  charCounter: { fontSize: 11, color: IFPE.inkSubtle, fontWeight: "700" },
  selector: {
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderWidth: 1.5,
    borderColor: IFPE.glassBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  selectorLeft: { flexDirection: "row", alignItems: "center", flex: 1 },
  selectorText: { fontSize: 14.5, color: IFPE.black, fontWeight: "700" },
  selectorPlaceholder: { fontSize: 14, color: IFPE.inkSubtle },
  inputWrapperMultiline: {
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderWidth: 1.5,
    borderColor: IFPE.glassBorder,
    borderRadius: 14,
    padding: 12,
    marginBottom: 6,
  },
  inputWrapperFocado: { borderColor: IFPE.green, backgroundColor: IFPE.white },
  inputErro: {
    borderColor: IFPE.red,
    backgroundColor: "rgba(205, 25, 30, 0.06)",
  },
  inputMultiline: {
    height: 76,
    fontSize: 14.5,
    color: IFPE.black,
    textAlignVertical: "top",
    paddingVertical: 0,
  },
  erroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 8,
  },
  erroTexto: { fontSize: 11.5, color: IFPE.red, fontWeight: "700", flex: 1 },
  infoFluxoText: {
    fontSize: 11.5,
    color: IFPE.inkMuted,
    marginTop: 6,
    marginBottom: 18,
    lineHeight: 16,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(6, 21, 9, 0.62)",
  },
  modalCard: {
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1.5,
    borderColor: IFPE.glassRimLight,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 28,
    maxHeight: "75%",
  },
  modalHandle: {
    width: 38,
    height: 4,
    backgroundColor: IFPE.greenBorder,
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
    borderBottomColor: IFPE.borderNeutral,
  },
  modalHeaderIconBox: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  modalTitulo: { fontSize: 16, fontWeight: "900", color: IFPE.black },
  modalItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 4,
  },
  modalItemSelected: {
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
  },
  modalItemText: { fontSize: 14.5, color: IFPE.ink, fontWeight: "600" },
  modalItemTextSelected: { color: IFPE.green, fontWeight: "800" },
  modalVazio: {
    textAlign: "center",
    color: IFPE.inkSubtle,
    paddingVertical: 20,
    fontSize: 13,
  },
  modalFechar: {
    marginTop: 14,
    paddingVertical: 13,
    backgroundColor: IFPE.canvasLight,
    borderWidth: 1,
    borderColor: IFPE.borderNeutral,
    borderRadius: 14,
    alignItems: "center",
  },
  modalFecharText: { color: IFPE.inkMuted, fontSize: 14, fontWeight: "800" },
});
