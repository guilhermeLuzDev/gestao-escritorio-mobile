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
import OfflineBanner from "../components/OfflineBanner";
import LiquidBackdrop from "../components/LiquidBackdrop";
import GlassCard from "../components/GlassCard";
import GlassButton from "../components/GlassButton";
import { IFPE, GREEN_GLOW_SHADOW } from "../theme/theme";
import { formatarDataHora } from "../utils/masks";
import {
  CACHE_KEYS,
  salvarCache,
  lerCache,
  isErroDeConexao,
} from "../services/cacheService";
import { dispararHapticoSucesso, dispararHapticoErro } from "../utils/haptics";

export default function SolicitacoesPendentesScreen() {
  const [abaAtiva, setAbaAtiva] = useState("transferencias");
  const [transferencias, setTransferencias] = useState([]);
  const [manutencoes, setManutencoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modoOffline, setModoOffline] = useState(false);
  const [cacheUpdatedAt, setCacheUpdatedAt] = useState(null);

  const [modalVisible, setModalVisible] = useState(false);
  const [itemSelecionado, setItemSelecionado] = useState(null);
  const [acao, setAcao] = useState(null);
  const [observacaoAdmin, setObservacaoAdmin] = useState("");
  const [erroObs, setErroObs] = useState(null);
  const [salvando, setSalvando] = useState(false);
  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });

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
      const listaTransf = resTransf.data || [];
      const listaManut = resManut.data || [];
      setTransferencias(listaTransf);
      setManutencoes(listaManut);
      setModoOffline(false);
      await Promise.all([
        salvarCache(CACHE_KEYS.PENDENTES_MOV, listaTransf),
        salvarCache(CACHE_KEYS.PENDENTES_MANUT, listaManut),
      ]);
    } catch (error) {
      if (isErroDeConexao(error)) {
        const [cacheMov, cacheManut] = await Promise.all([
          lerCache(CACHE_KEYS.PENDENTES_MOV),
          lerCache(CACHE_KEYS.PENDENTES_MANUT),
        ]);
        if (cacheMov?.data || cacheManut?.data) {
          setTransferencias(cacheMov?.data || []);
          setManutencoes(cacheManut?.data || []);
          setModoOffline(true);
          setCacheUpdatedAt(cacheMov?.updatedAt || cacheManut?.updatedAt);
        } else {
          mostrarToast(
            "Sem conexão e sem solicitações em cache local.",
            "erro"
          );
        }
      } else {
        mostrarToast("Não foi possível carregar as solicitações.", "erro");
      }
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
    setErroObs(null);
    setModalVisible(true);
  };

  const confirmarAcao = async () => {
    if (observacaoAdmin.trim().length > 500) {
      setErroObs("O parecer deve ter no máximo 500 caracteres.");
      dispararHapticoErro();
      return;
    }

    setSalvando(true);
    try {
      const endpoint =
        abaAtiva === "transferencias"
          ? `/movimentacao/${itemSelecionado.id}/${acao}`
          : `/manutencao/${itemSelecionado.id}/${acao}`;

      await api.put(endpoint, {
        observacaoAdmin: observacaoAdmin.trim() || null,
      });

      setModalVisible(false);
      dispararHapticoSucesso();
      mostrarToast(
        acao === "aprovar"
          ? "Solicitação aprovada com sucesso!"
          : "Solicitação reprovada.",
        acao === "aprovar" ? "sucesso" : "aviso"
      );
      carregarTodas();
    } catch (error) {
      dispararHapticoErro();
      const msg = isErroDeConexao(error)
        ? "Sem conexão para processar esta solicitação."
        : error.response?.data?.message || "Erro ao processar solicitação.";
      mostrarToast(msg, "erro");
    } finally {
      setSalvando(false);
    }
  };

  const renderItemTransferencia = ({ item }) => (
    <GlassCard noPadding style={styles.card} contentStyle={styles.cardInner}>
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardMaterialNome}>
            {item.patrimonio?.material?.nome ||
              item.patrimonio?.nome ||
              "Material"}
          </Text>
          <View style={styles.badgePatrimonio}>
            <Ionicons name="barcode-outline" size={12} color={IFPE.green} />
            <Text style={styles.badgePatrimonioTexto}>
              {item.patrimonio?.codigoPatrimonio ||
                "PAT-" + item.patrimonio?.id}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.rotaBox}>
        <View style={styles.rotaItem}>
          <Text style={styles.rotaLabel}>DE</Text>
          <Text style={styles.rotaNome}>
            {item.localOrigem?.nome || "Origem"}
          </Text>
        </View>
        <View style={styles.rotaArrowBadge}>
          <Ionicons name="arrow-forward" size={14} color={IFPE.white} />
        </View>
        <View style={styles.rotaItem}>
          <Text style={[styles.rotaLabel, { color: IFPE.green }]}>PARA</Text>
          <Text style={styles.rotaNome}>
            {item.localDestino?.nome || "Destino"}
          </Text>
        </View>
      </View>

      <View style={styles.solicitanteRow}>
        <Ionicons name="person-outline" size={14} color={IFPE.inkMuted} />
        <Text style={styles.solicitanteTexto}>
          Solicitado por:{" "}
          <Text style={{ fontWeight: "800", color: IFPE.black }}>
            {item.solicitante?.nome || "Colaborador"}
          </Text>
        </Text>
      </View>

      {item.dataSolicitacao ? (
        <View style={styles.solicitanteRow}>
          <Ionicons name="calendar-outline" size={14} color={IFPE.inkMuted} />
          <Text style={styles.solicitanteTexto}>
            Data: {formatarDataHora(item.dataSolicitacao)}
          </Text>
        </View>
      ) : null}

      {item.observacao ? (
        <View style={styles.obsBox}>
          <Text style={styles.obsTexto}>"{item.observacao}"</Text>
        </View>
      ) : null}

      <View style={styles.cardAcoes}>
        <TouchableOpacity
          style={[styles.btnAcao, styles.btnReprovar]}
          onPress={() => abrirModal(item, "reprovar")}
          activeOpacity={0.8}
        >
          <Ionicons name="close" size={16} color={IFPE.red} />
          <Text style={[styles.btnAcaoTexto, { color: IFPE.red }]}>
            Reprovar
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btnAcao, styles.btnAprovar]}
          onPress={() => abrirModal(item, "aprovar")}
          activeOpacity={0.85}
        >
          <Ionicons name="checkmark" size={16} color={IFPE.white} />
          <Text style={[styles.btnAcaoTexto, { color: IFPE.white }]}>
            Aprovar
          </Text>
        </TouchableOpacity>
      </View>
    </GlassCard>
  );

  const renderItemManutencao = ({ item }) => (
    <GlassCard noPadding style={styles.card} contentStyle={styles.cardInner}>
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={styles.cardMaterialNome}>
            {item.patrimonio?.material?.nome ||
              item.patrimonio?.nome ||
              "Equipamento"}
          </Text>
          <View
            style={[
              styles.badgePatrimonio,
              {
                backgroundColor: IFPE.amberSoft,
                borderColor: IFPE.amberBorder,
              },
            ]}
          >
            <Ionicons name="construct-outline" size={12} color={IFPE.amber} />
            <Text style={[styles.badgePatrimonioTexto, { color: IFPE.amber }]}>
              {item.patrimonio?.codigoPatrimonio ||
                "PAT-" + item.patrimonio?.id}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.solicitanteRow}>
        <Ionicons name="person-outline" size={14} color={IFPE.inkMuted} />
        <Text style={styles.solicitanteTexto}>
          Solicitado por:{" "}
          <Text style={{ fontWeight: "800", color: IFPE.black }}>
            {item.solicitante?.nome || "Colaborador"}
          </Text>
        </Text>
      </View>

      <View style={styles.solicitanteRow}>
        <Ionicons name="calendar-outline" size={14} color={IFPE.inkMuted} />
        <Text style={styles.solicitanteTexto}>
          Data: {formatarDataHora(item.dataSolicitacao)}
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
          activeOpacity={0.8}
        >
          <Ionicons name="close" size={16} color={IFPE.red} />
          <Text style={[styles.btnAcaoTexto, { color: IFPE.red }]}>
            Reprovar
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.btnAcao, styles.btnAprovar]}
          onPress={() => abrirModal(item, "aprovar")}
          activeOpacity={0.85}
        >
          <Ionicons name="checkmark" size={16} color={IFPE.white} />
          <Text style={[styles.btnAcaoTexto, { color: IFPE.white }]}>
            Aprovar
          </Text>
        </TouchableOpacity>
      </View>
    </GlassCard>
  );

  const dadosAtivos =
    abaAtiva === "transferencias" ? transferencias : manutencoes;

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

      {/* Controle Segmentado Liquid Glass */}
      <View style={styles.tabContainer}>
        <View style={styles.segmentedWrapper}>
          <TouchableOpacity
            style={[
              styles.segmentedBtn,
              abaAtiva === "transferencias" && styles.segmentedBtnAtivo,
            ]}
            onPress={() => setAbaAtiva("transferencias")}
            activeOpacity={0.8}
          >
            <Ionicons
              name="swap-horizontal"
              size={16}
              color={
                abaAtiva === "transferencias" ? IFPE.green : IFPE.inkMuted
              }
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
                    abaAtiva === "transferencias" &&
                      styles.contadorPillTextoAtivo,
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
            activeOpacity={0.8}
          >
            <Ionicons
              name="construct"
              size={15}
              color={abaAtiva === "manutencoes" ? IFPE.green : IFPE.inkMuted}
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

      {loading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={IFPE.green} />
          <Text style={styles.loadingText}>Carregando solicitações...</Text>
        </View>
      ) : (
        <FlatList
          data={dadosAtivos}
          keyExtractor={(item) => String(item.id)}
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
          renderItem={
            abaAtiva === "transferencias"
              ? renderItemTransferencia
              : renderItemManutencao
          }
          ListEmptyComponent={
            <GlassCard style={styles.vazioContainer}>
              <View style={styles.vazioIcone}>
                <Ionicons
                  name="checkmark-done-circle-outline"
                  size={44}
                  color={IFPE.green}
                />
              </View>
              <Text style={styles.vazioTitulo}>Tudo em dia!</Text>
              <Text style={styles.vazioSub}>
                Nenhuma solicitação de {abaAtiva} aguardando aprovação no
                momento.
              </Text>
            </GlassCard>
          }
        />
      )}

      {/* Modal de Parecer ADM */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitulo}>
              {acao === "aprovar"
                ? "Aprovar solicitação"
                : "Reprovar solicitação"}
            </Text>
            <Text style={styles.modalDesc}>
              {itemSelecionado?.patrimonio?.material?.nome ||
                itemSelecionado?.patrimonio?.nome ||
                "Item selecionado"}{" "}
              (
              {itemSelecionado?.patrimonio?.codigoPatrimonio ||
                "PAT-" + itemSelecionado?.patrimonio?.id}
              )
            </Text>

            <View style={styles.labelRow}>
              <Text style={styles.labelInput}>
                Observação do Administrador (opcional)
              </Text>
              <Text style={styles.charCounter}>
                {observacaoAdmin.length}/500
              </Text>
            </View>
            <TextInput
              style={[
                styles.modalInputMultiline,
                erroObs && styles.modalInputErro,
              ]}
              value={observacaoAdmin}
              onChangeText={(t) => {
                setObservacaoAdmin(t);
                if (erroObs) setErroObs(null);
              }}
              placeholder="Digite um parecer ou instrução..."
              placeholderTextColor={IFPE.inkSubtle}
              multiline
              maxLength={500}
              numberOfLines={3}
              textAlignVertical="top"
              selectionColor={IFPE.green}
            />
            {erroObs && <Text style={styles.erroObsTexto}>{erroObs}</Text>}

            <View style={styles.modalAcoes}>
              <TouchableOpacity
                style={styles.modalBtnCancelar}
                onPress={() => setModalVisible(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnCancelarTexto}>Cancelar</Text>
              </TouchableOpacity>

              <GlassButton
                variant={acao === "aprovar" ? "primary" : "danger"}
                title={
                  acao === "aprovar"
                    ? "Confirmar Aprovação"
                    : "Confirmar Reprovação"
                }
                loading={salvando}
                onPress={confirmarAcao}
                style={{ flex: 1.5, height: 48 }}
                textStyle={{ fontSize: 13.5 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </LiquidBackdrop>
  );
}

const styles = StyleSheet.create({
  tabContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.78)",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: IFPE.glassBorder,
  },
  segmentedWrapper: {
    flexDirection: "row",
    backgroundColor: IFPE.canvasLightAlt,
    borderRadius: 16,
    padding: 4,
    gap: 4,
    borderWidth: 1,
    borderColor: IFPE.glassBorder,
  },
  segmentedBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
  },
  segmentedBtnAtivo: {
    backgroundColor: IFPE.white,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
  },
  segmentedBtnTexto: {
    fontSize: 13,
    fontWeight: "700",
    color: IFPE.inkMuted,
  },
  segmentedBtnTextoAtivo: { color: IFPE.green, fontWeight: "800" },
  contadorPill: {
    backgroundColor: "rgba(15, 23, 17, 0.08)",
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
  },
  contadorPillAtivo: { backgroundColor: IFPE.greenSoft },
  contadorPillTexto: {
    fontSize: 11,
    fontWeight: "800",
    color: IFPE.inkMuted,
  },
  contadorPillTextoAtivo: { color: IFPE.green },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: { fontSize: 14, color: IFPE.inkMuted, fontWeight: "600" },
  lista: { padding: 16, paddingBottom: 108, gap: 12 },
  card: {
    borderRadius: 22,
  },
  cardInner: {
    padding: 16,
    gap: 10,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  cardMaterialNome: {
    fontSize: 16,
    fontWeight: "900",
    color: IFPE.black,
    lineHeight: 22,
  },
  badgePatrimonio: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
    marginTop: 5,
  },
  badgePatrimonioTexto: {
    fontSize: 11,
    fontWeight: "800",
    color: IFPE.green,
  },
  rotaBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(246, 250, 247, 0.92)",
    padding: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
  },
  rotaItem: { flex: 1, alignItems: "center" },
  rotaArrowBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: IFPE.green,
    alignItems: "center",
    justifyContent: "center",
  },
  rotaLabel: {
    fontSize: 10,
    color: IFPE.inkSubtle,
    fontWeight: "800",
    letterSpacing: 0.4,
  },
  rotaNome: {
    fontSize: 13,
    fontWeight: "800",
    color: IFPE.black,
    marginTop: 2,
    textAlign: "center",
  },
  solicitanteRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  solicitanteTexto: { fontSize: 13, color: IFPE.inkMuted },
  obsBox: {
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderRadius: 12,
    padding: 10,
    borderLeftWidth: 3,
    borderLeftColor: IFPE.green,
  },
  obsTexto: { fontSize: 12, color: IFPE.inkMuted, fontStyle: "italic" },
  defeitoBox: {
    backgroundColor: IFPE.amberSoft,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: IFPE.amberBorder,
  },
  defeitoLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: IFPE.amber,
    textTransform: "uppercase",
  },
  defeitoTexto: {
    fontSize: 13,
    color: "#78350f",
    marginTop: 3,
    fontStyle: "italic",
  },
  cardAcoes: { flexDirection: "row", gap: 10, marginTop: 4 },
  btnAcao: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 12,
    borderRadius: 14,
  },
  btnReprovar: {
    backgroundColor: IFPE.redSoft,
    borderWidth: 1.5,
    borderColor: IFPE.redBorder,
  },
  btnAprovar: {
    backgroundColor: IFPE.green,
    ...GREEN_GLOW_SHADOW,
  },
  btnAcaoTexto: { fontWeight: "800", fontSize: 14 },
  vazioContainer: {
    alignItems: "center",
    marginTop: 38,
    paddingVertical: 32,
  },
  vazioIcone: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  vazioTitulo: {
    fontSize: 17.5,
    fontWeight: "900",
    color: IFPE.black,
    marginBottom: 6,
  },
  vazioSub: {
    fontSize: 13,
    color: IFPE.inkMuted,
    textAlign: "center",
    lineHeight: 18,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(6, 21, 9, 0.62)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1.5,
    borderColor: IFPE.glassRimLight,
    padding: 20,
    paddingBottom: 34,
  },
  modalHandle: {
    width: 38,
    height: 4,
    backgroundColor: IFPE.greenBorder,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  modalTitulo: {
    fontSize: 18.5,
    fontWeight: "900",
    color: IFPE.black,
    marginBottom: 4,
  },
  modalDesc: { fontSize: 13, color: IFPE.inkMuted, marginBottom: 16 },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  labelInput: {
    fontSize: 11,
    fontWeight: "800",
    color: IFPE.inkMuted,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  charCounter: { fontSize: 11, color: IFPE.inkSubtle, fontWeight: "700" },
  modalInputMultiline: {
    backgroundColor: IFPE.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: IFPE.glassBorder,
    borderRadius: 14,
    padding: 14,
    fontSize: 14,
    color: IFPE.black,
    minHeight: 85,
    marginBottom: 16,
  },
  modalInputErro: {
    borderColor: IFPE.red,
    backgroundColor: "rgba(205, 25, 30, 0.06)",
  },
  erroObsTexto: {
    fontSize: 12,
    color: IFPE.red,
    fontWeight: "700",
    marginTop: -10,
    marginBottom: 14,
  },
  modalAcoes: { flexDirection: "row", gap: 12 },
  modalBtnCancelar: {
    flex: 1,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: IFPE.canvasLight,
    borderWidth: 1,
    borderColor: IFPE.borderNeutral,
    borderRadius: 16,
  },
  modalBtnCancelarTexto: {
    color: IFPE.inkMuted,
    fontWeight: "800",
    fontSize: 14.5,
  },
});
