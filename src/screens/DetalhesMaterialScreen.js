import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Image,
  ActivityIndicator,
  TouchableOpacity,
  Alert,
  Modal,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";

export default function DetalhesMaterialScreen({ route, navigation }) {
  const materialParam = route.params?.material || null;
  const materialId = route.params?.materialId || materialParam?.id || null;
  const [materialAtual, setMaterialAtual] = useState(materialParam);
  const [historico, setHistorico] = useState([]);
  const [historicoManutencoes, setHistoricoManutencoes] = useState([]);
  const [abaHistorico, setAbaHistorico] = useState("movimentacoes"); // 'movimentacoes' | 'manutencoes'
  const [loadingMaterial, setLoadingMaterial] = useState(!materialParam && !!materialId);
  const [loadingHistorico, setLoadingHistorico] = useState(true);
  const [patrimoniosSelecionados, setPatrimoniosSelecionados] = useState([]);
  const [modalQrCode, setModalQrCode] = useState({
    visivel: false,
    patrimonio: null,
    loading: false,
  });
  const { usuario } = useAuth();

  const toggleSelecionar = (pat) => {
    if (patrimoniosSelecionados.some((p) => p.id === pat.id)) {
      setPatrimoniosSelecionados(patrimoniosSelecionados.filter((p) => p.id !== pat.id));
    } else {
      setPatrimoniosSelecionados([...patrimoniosSelecionados, pat]);
    }
  };

  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });
  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  useFocusEffect(
    useCallback(() => {
      setPatrimoniosSelecionados([]);
      carregarDados();
    }, [materialId])
  );

  const carregarDados = async () => {
    if (!materialId) {
      mostrarToast("Não foi possível identificar o material.", "erro");
      setLoadingMaterial(false);
      setLoadingHistorico(false);
      return;
    }

    try {
      setLoadingMaterial(true);
      const responseMaterial = await api.get(`/material/${materialId}`);
      setMaterialAtual(responseMaterial.data);

      setLoadingHistorico(true);
      const responseHistorico = await api.get("/movimentacao");

      const listPatrimonios = responseMaterial.data.patrimonios || [];
      const listPatrimonioIds = listPatrimonios.map((p) => p.id);
      const historicoFiltrado = (responseHistorico.data || []).filter(
        (mov) => mov.patrimonio?.id && listPatrimonioIds.includes(mov.patrimonio.id)
      );
      setHistorico(historicoFiltrado);

      if (listPatrimonioIds.length > 0) {
        const promessasManut = listPatrimonioIds.map((id) =>
          api.get(`/manutencao/patrimonio/${id}`).catch(() => ({ data: [] }))
        );
        const respsManut = await Promise.all(promessasManut);
        const todasManut = respsManut.flatMap((r) => r.data || []);
        todasManut.sort((a, b) => new Date(b.dataSolicitacao || 0) - new Date(a.dataSolicitacao || 0));
        setHistoricoManutencoes(todasManut);
      } else {
        setHistoricoManutencoes([]);
      }
    } catch {
      mostrarToast("Não foi possível carregar os dados do material.", "erro");
    } finally {
      setLoadingMaterial(false);
      setLoadingHistorico(false);
    }
  };

  const handleExcluir = () => {
    Alert.alert(
      "Excluir material",
      "Tem certeza que deseja excluir este item? Essa ação não pode ser desfeita.",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Excluir",
          style: "destructive",
          onPress: async () => {
            try {
              await api.delete(`/material/${materialAtual.id}`);
              mostrarToast("Material excluído com sucesso!", "sucesso");
              navigation.goBack();
            } catch {
              mostrarToast("Não foi possível excluir o material.", "erro");
            }
          },
        },
      ]
    );
  };

  const abrirModalQrCode = (pat) => {
    setModalQrCode({
      visivel: true,
      patrimonio: pat,
      loading: false,
    });
  };

  const handleRegenerarNoModal = async () => {
    if (!modalQrCode.patrimonio) return;
    setModalQrCode((prev) => ({ ...prev, loading: true }));
    try {
      const resp = await api.post(`/patrimonio/${modalQrCode.patrimonio.id}/qrcode/regenerar`);
      setModalQrCode((prev) => ({
        ...prev,
        loading: false,
        patrimonio: resp.data || prev.patrimonio,
      }));
      mostrarToast("QR Code regenerado com sucesso!", "sucesso");
    } catch {
      setModalQrCode((prev) => ({ ...prev, loading: false }));
      mostrarToast("Não foi possível regenerar o QR Code.", "erro");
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

  const formatarValor = (valor) => {
    if (!valor) return null;
    return Number(valor).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  };

  const obterStatusPatrimonioBadge = (status) => {
    switch (status) {
      case "DISPONIVEL":
        return { rotulo: "Disponível", bg: "#ecfdf5", cor: "#059669", borda: "#a7f3d0" };
      case "EM_USO":
        return { rotulo: "Em Uso", bg: "#eff6ff", cor: "#2563eb", borda: "#bfdbfe" };
      case "EM_MANUTENCAO":
        return { rotulo: "Manutenção", bg: "#fffbeb", cor: "#d97706", borda: "#fde68a" };
      case "BAIXADO":
        return { rotulo: "Baixado", bg: "#fef2f2", cor: "#dc2626", borda: "#fecaca" };
      default:
        return { rotulo: status || "Ativo", bg: "#f1f5f9", cor: "#475569", borda: "#cbd5e1" };
    }
  };

  const obterStatusManutencaoBadge = (status) => {
    switch (status) {
      case "PENDENTE":
        return { rotulo: "Pendente", bg: "#fffbeb", cor: "#d97706", borda: "#fde68a" };
      case "APROVADA":
        return { rotulo: "Aprovada", bg: "#ecfdf5", cor: "#059669", borda: "#a7f3d0" };
      case "REPROVADA":
        return { rotulo: "Reprovada", bg: "#fef2f2", cor: "#dc2626", borda: "#fecaca" };
      case "CONCLUIDA":
        return { rotulo: "Concluída", bg: "#eff6ff", cor: "#2563eb", borda: "#bfdbfe" };
      default:
        return { rotulo: status || "Status", bg: "#f1f5f9", cor: "#475569", borda: "#cbd5e1" };
    }
  };

  const BASE_URL = api.defaults.baseURL.replace("/api", "");
  const uriImagem = materialAtual?.imagem
    ? materialAtual.imagem.startsWith("http")
      ? materialAtual.imagem
      : `${BASE_URL}/imagens/${encodeURIComponent(materialAtual.imagem)}`
    : null;

  if (loadingMaterial) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
      </View>
    );
  }

  if (!materialAtual) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.erroTitulo}>Material não encontrado.</Text>
        <TouchableOpacity
          style={styles.btnVoltar}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.btnVoltarTexto}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const patrimonios = materialAtual.patrimonios || [];
  const totalDisponiveis = patrimonios.filter((p) => p.status === "DISPONIVEL").length;
  const totalEmUso = patrimonios.filter((p) => p.status === "EM_USO").length;
  const totalManutencao = patrimonios.filter((p) => p.status === "EM_MANUTENCAO").length;

  return (
    <View style={styles.container}>
      <Toast
        visivel={toast.visivel}
        tipo={toast.tipo}
        mensagem={toast.mensagem}
        onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Hero Image */}
        <View style={styles.heroContainer}>
          {uriImagem ? (
            <Image
              source={{ uri: uriImagem }}
              style={styles.heroImagem}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.heroPlaceholder}>
              <Ionicons name="cube-outline" size={64} color="#cbd5e1" />
              <Text style={styles.heroPlaceholderTexto}>Sem foto anexada</Text>
            </View>
          )}
        </View>

        {/* Card Principal de Informações */}
        <View style={styles.mainInfoCard}>
          <View style={styles.pillRow}>
            {materialAtual.categoria?.nome && (
              <View style={styles.categoriaPill}>
                <Ionicons name="pricetag" size={11} color="#2563eb" />
                <Text style={styles.categoriaPillTexto}>
                  {materialAtual.categoria.nome}
                </Text>
              </View>
            )}
            {materialAtual.local?.nome && (
              <View style={styles.localPill}>
                <Ionicons name="location" size={11} color="#475569" />
                <Text style={styles.localPillTexto}>{materialAtual.local.nome}</Text>
              </View>
            )}
          </View>

          <Text style={styles.tituloNome}>{materialAtual.nome}</Text>

          {materialAtual.descricao ? (
            <Text style={styles.descricaoTexto}>{materialAtual.descricao}</Text>
          ) : null}

          {materialAtual.valor && (
            <Text style={styles.precoTexto}>
              {formatarValor(materialAtual.valor)}
            </Text>
          )}

          {/* Grid de Métricas Rápidas */}
          <View style={styles.metricasGrid}>
            <View style={styles.metricaBox}>
              <Text style={styles.metricaNumero}>{materialAtual.quantidade}</Text>
              <Text style={styles.metricaRotulo}>Total</Text>
            </View>
            <View style={[styles.metricaBox, { borderColor: "#a7f3d0", backgroundColor: "#f0fdf4" }]}>
              <Text style={[styles.metricaNumero, { color: "#059669" }]}>
                {totalDisponiveis}
              </Text>
              <Text style={styles.metricaRotulo}>Disponíveis</Text>
            </View>
            <View style={[styles.metricaBox, { borderColor: "#bfdbfe", backgroundColor: "#eff6ff" }]}>
              <Text style={[styles.metricaNumero, { color: "#2563eb" }]}>
                {totalEmUso}
              </Text>
              <Text style={styles.metricaRotulo}>Em Uso</Text>
            </View>
            {totalManutencao > 0 && (
              <View style={[styles.metricaBox, { borderColor: "#fde68a", backgroundColor: "#fffbeb" }]}>
                <Text style={[styles.metricaNumero, { color: "#d97706" }]}>
                  {totalManutencao}
                </Text>
                <Text style={styles.metricaRotulo}>Reparo</Text>
              </View>
            )}
          </View>
        </View>

        {/* Lista de Patrimônios Individuais */}
        {patrimonios.length > 0 && (
          <View style={styles.secaoPatrimonios}>
            <View style={styles.secaoHeader}>
              <Text style={styles.secaoTitulo}>
                Itens Patrimoniais ({patrimonios.length})
              </Text>
              <Text style={styles.secaoSub}>
                {patrimoniosSelecionados.length > 0
                  ? `${patrimoniosSelecionados.length} selecionado(s)`
                  : "Toque no item para selecionar em lote"}
              </Text>
            </View>

            {patrimonios.map((pat) => {
              const isSelected = patrimoniosSelecionados.some((p) => p.id === pat.id);
              const statusBadge = obterStatusPatrimonioBadge(pat.status);

              return (
                <View
                  key={pat.id}
                  style={[
                    styles.patrimonioCard,
                    isSelected && styles.patrimonioCardSelecionado,
                  ]}
                >
                  <TouchableOpacity
                    onPress={() => toggleSelecionar(pat)}
                    activeOpacity={0.8}
                    style={styles.patrimonioCardTop}
                  >
                    <View style={styles.patrimonioLeft}>
                      <Ionicons
                        name={isSelected ? "checkbox" : "square-outline"}
                        size={22}
                        color={isSelected ? "#2563eb" : "#94a3b8"}
                      />
                      <View style={{ gap: 2 }}>
                        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                          <Text style={styles.codigoPatrimonio}>
                            {pat.codigoPatrimonio}
                          </Text>
                        </View>
                        <Text style={styles.localPatrimonio}>
                          Local: {pat.local?.nome || materialAtual.local?.nome || "Sem local"}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        {
                          backgroundColor: statusBadge.bg,
                          borderColor: statusBadge.borda,
                        },
                      ]}
                    >
                      <Text
                        style={[styles.statusBadgeTexto, { color: statusBadge.cor }]}
                      >
                        {statusBadge.rotulo}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  {/* Ações Rápidas */}
                  <View style={styles.patrimonioAcoesRow}>
                    <TouchableOpacity
                      style={styles.btnAcaoPill}
                      onPress={() =>
                        navigation.navigate("Movimentacao", {
                          material: materialAtual,
                          patrimonio: pat,
                        })
                      }
                    >
                      <Ionicons name="swap-horizontal" size={14} color="#2563eb" />
                      <Text style={styles.btnAcaoPillTexto}>Transferir</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[styles.btnAcaoPill, styles.btnAcaoManutencao]}
                      onPress={() =>
                        navigation.navigate("ManutencaoForm", {
                          material: materialAtual,
                          patrimonio: pat,
                        })
                      }
                    >
                      <Ionicons name="construct" size={13} color="#d97706" />
                      <Text style={[styles.btnAcaoPillTexto, { color: "#d97706" }]}>
                        Manutenção
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.btnQrCodePill}
                      onPress={() => abrirModalQrCode(pat)}
                      accessibilityLabel="Ver QR Code do Patrimônio"
                    >
                      <Ionicons name="qr-code-outline" size={15} color="#2563eb" />
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Ações de Edição para ADM */}
        {usuario?.role === "ROLE_ADM" && (
          <View style={styles.adminAcoesContainer}>
            <TouchableOpacity
              style={styles.btnEditarMaterial}
              onPress={() =>
                navigation.navigate("CadastroMaterial", {
                  material: materialAtual,
                })
              }
            >
              <Ionicons name="create-outline" size={18} color="#2563eb" />
              <Text style={styles.btnEditarMaterialTexto}>Editar Material</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnExcluirMaterial}
              onPress={handleExcluir}
            >
              <Ionicons name="trash-outline" size={18} color="#dc2626" />
              <Text style={styles.btnExcluirMaterialTexto}>Excluir</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Abas de Histórico */}
        <View style={styles.historicoTabsContainer}>
          <TouchableOpacity
            style={[
              styles.historicoTabBtn,
              abaHistorico === "movimentacoes" && styles.historicoTabBtnAtivo,
            ]}
            onPress={() => setAbaHistorico("movimentacoes")}
          >
            <Ionicons
              name="swap-horizontal-outline"
              size={15}
              color={abaHistorico === "movimentacoes" ? "#2563eb" : "#64748b"}
            />
            <Text
              style={[
                styles.historicoTabTexto,
                abaHistorico === "movimentacoes" && styles.historicoTabTextoAtivo,
              ]}
            >
              Transferências ({historico.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.historicoTabBtn,
              abaHistorico === "manutencoes" && styles.historicoTabBtnAtivo,
            ]}
            onPress={() => setAbaHistorico("manutencoes")}
          >
            <Ionicons
              name="construct-outline"
              size={15}
              color={abaHistorico === "manutencoes" ? "#2563eb" : "#64748b"}
            />
            <Text
              style={[
                styles.historicoTabTexto,
                abaHistorico === "manutencoes" && styles.historicoTabTextoAtivo,
              ]}
            >
              Manutenções ({historicoManutencoes.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Conteúdo das Abas de Histórico */}
        {loadingHistorico ? (
          <ActivityIndicator color="#2563eb" style={{ marginVertical: 24 }} />
        ) : abaHistorico === "movimentacoes" ? (
          historico.length === 0 ? (
            <View style={styles.vazioHistorico}>
              <Ionicons name="swap-horizontal-outline" size={36} color="#cbd5e1" />
              <Text style={styles.vazioHistoricoTexto}>
                Nenhuma movimentação registrada para este material.
              </Text>
            </View>
          ) : (
            historico.map((item) => (
              <View key={item.id} style={styles.historicoCard}>
                <View style={styles.historicoHeader}>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                    <Ionicons name="barcode-outline" size={14} color="#2563eb" />
                    <Text style={styles.historicoCodigo}>
                      {item.patrimonio?.codigoPatrimonio || "Geral"}
                    </Text>
                  </View>
                  <Text style={styles.historicoData}>
                    {formatarData(item.dataMovimentacao || item.createdAt)}
                  </Text>
                </View>

                <View style={styles.rotaBox}>
                  <View style={styles.rotaLocal}>
                    <Text style={styles.rotaLabel}>ORIGEM</Text>
                    <Text style={styles.rotaNome}>
                      {item.localOrigem?.nome || "—"}
                    </Text>
                  </View>
                  <Ionicons name="arrow-forward" size={16} color="#2563eb" />
                  <View style={styles.rotaLocal}>
                    <Text style={styles.rotaLabel}>DESTINO</Text>
                    <Text style={styles.rotaNome}>
                      {item.localDestino?.nome || "—"}
                    </Text>
                  </View>
                </View>

                {item.observacao ? (
                  <Text style={styles.historicoObs}>"{item.observacao}"</Text>
                ) : null}

                <Text style={styles.historicoAutor}>
                  Por: <Text style={{ fontWeight: "700", color: "#334155" }}>{item.usuario?.nome || "—"}</Text>
                </Text>
              </View>
            ))
          )
        ) : (
          historicoManutencoes.length === 0 ? (
            <View style={styles.vazioHistorico}>
              <Ionicons name="construct-outline" size={36} color="#cbd5e1" />
              <Text style={styles.vazioHistoricoTexto}>
                Nenhuma manutenção registrada para este material.
              </Text>
            </View>
          ) : (
            historicoManutencoes.map((item) => {
              const badge = obterStatusManutencaoBadge(item.status);
              return (
                <View key={item.id} style={styles.historicoCard}>
                  <View style={styles.historicoHeader}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                      <Ionicons name="construct-outline" size={14} color="#d97706" />
                      <Text style={styles.historicoCodigo}>
                        {item.patrimonio?.codigoPatrimonio || "PAT-" + item.patrimonio?.id}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: badge.bg, borderColor: badge.borda },
                      ]}
                    >
                      <Text style={[styles.statusBadgeTexto, { color: badge.cor }]}>
                        {badge.rotulo}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.defeitoDescricao}>"{item.descricao}"</Text>

                  {item.observacaoAdmin ? (
                    <View style={styles.obsAdminCard}>
                      <Text style={styles.obsAdminLabel}>Parecer ADM:</Text>
                      <Text style={styles.obsAdminTexto}>{item.observacaoAdmin}</Text>
                    </View>
                  ) : null}

                  <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                    <Text style={styles.historicoAutor}>
                      Solicitante: <Text style={{ fontWeight: "700", color: "#334155" }}>{item.solicitante?.nome || "—"}</Text>
                    </Text>
                    <Text style={styles.historicoData}>
                      {formatarData(item.dataSolicitacao)}
                    </Text>
                  </View>
                </View>
              );
            })
          )
        )}
      </ScrollView>

      {/* Barra Inferior Flutuante de Transferência em Lote */}
      {patrimoniosSelecionados.length > 0 && (
        <View style={styles.barraLoteFlutuante}>
          <TouchableOpacity
            style={styles.btnLoteConfirmar}
            onPress={() =>
              navigation.navigate("Movimentacao", {
                material: materialAtual,
                patrimonios: patrimoniosSelecionados,
              })
            }
          >
            <Ionicons name="swap-horizontal" size={18} color="#ffffff" />
            <Text style={styles.btnLoteTexto}>
              Transferir Selecionados ({patrimoniosSelecionados.length})
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Modal Visualizador do QR Code */}
      <Modal
        visible={modalQrCode.visivel}
        transparent
        animationType="fade"
        onRequestClose={() => setModalQrCode((prev) => ({ ...prev, visivel: false }))}
      >
        <View style={styles.modalQrOverlay}>
          <View style={styles.modalQrCard}>
            <View style={styles.modalQrHeader}>
              <View style={styles.modalQrIconBox}>
                <Ionicons name="qr-code" size={20} color="#2563eb" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalQrTitulo}>Etiqueta de Patrimônio</Text>
                <Text style={styles.modalQrSub} numberOfLines={1}>{materialAtual?.nome}</Text>
              </View>
              <TouchableOpacity
                onPress={() => setModalQrCode((prev) => ({ ...prev, visivel: false }))}
                style={styles.modalQrCloseBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={20} color="#64748b" />
              </TouchableOpacity>
            </View>

            {modalQrCode.patrimonio && (
              <>
                <View style={styles.modalQrCodeBox}>
                  <Image
                    source={{
                      uri: `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(
                        modalQrCode.patrimonio.codigoPatrimonio
                      )}`,
                    }}
                    style={styles.modalQrImage}
                    resizeMode="contain"
                  />
                </View>

                <View style={styles.modalQrInfoRow}>
                  <Text style={styles.modalQrCodigo}>
                    {modalQrCode.patrimonio.codigoPatrimonio}
                  </Text>
                  <View style={styles.modalQrLocalPill}>
                    <Ionicons name="location-outline" size={13} color="#475569" style={{ marginRight: 4 }} />
                    <Text style={styles.modalQrLocalText}>
                      {modalQrCode.patrimonio.local?.nome || materialAtual?.local?.nome || "Não definido"}
                    </Text>
                  </View>
                </View>

                <Text style={styles.modalQrDica}>
                  Aponte a câmera do leitor de qualquer celular para identificar este bem automaticamente.
                </Text>

                {usuario?.role === "ROLE_ADM" && (
                  <TouchableOpacity
                    style={[styles.btnRegenerarModal, modalQrCode.loading && { opacity: 0.6 }]}
                    onPress={handleRegenerarNoModal}
                    disabled={modalQrCode.loading}
                    activeOpacity={0.8}
                  >
                    {modalQrCode.loading ? (
                      <ActivityIndicator size="small" color="#2563eb" />
                    ) : (
                      <>
                        <Ionicons name="refresh" size={16} color="#2563eb" style={{ marginRight: 6 }} />
                        <Text style={styles.btnRegenerarModalTexto}>Regenerar Imagem no Servidor</Text>
                      </>
                    )}
                  </TouchableOpacity>
                )}
              </>
            )}

            <TouchableOpacity
              style={styles.btnModalQrFechar}
              onPress={() => setModalQrCode((prev) => ({ ...prev, visivel: false }))}
              activeOpacity={0.8}
            >
              <Text style={styles.btnModalQrFecharTexto}>Concluído</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f8fafc" },
  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  erroTitulo: { fontSize: 16, fontWeight: "600", color: "#0f172a" },
  btnVoltar: { backgroundColor: "#2563eb", paddingHorizontal: 20, paddingVertical: 10, borderRadius: 10 },
  btnVoltarTexto: { color: "#ffffff", fontWeight: "700" },
  content: { paddingBottom: 60 },
  heroContainer: {
    width: "100%",
    height: 230,
    backgroundColor: "#e2e8f0",
  },
  heroImagem: { width: "100%", height: "100%" },
  heroPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  heroPlaceholderTexto: { color: "#94a3b8", fontSize: 13 },
  mainInfoCard: {
    backgroundColor: "#ffffff",
    marginHorizontal: 16,
    marginTop: -28,
    borderRadius: 20,
    padding: 18,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  categoriaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#eff6ff",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  categoriaPillTexto: { fontSize: 11, fontWeight: "700", color: "#2563eb" },
  localPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  localPillTexto: { fontSize: 11, fontWeight: "600", color: "#475569" },
  tituloNome: {
    fontSize: 21,
    fontWeight: "bold",
    color: "#0f172a",
    lineHeight: 28,
    marginBottom: 6,
  },
  descricaoTexto: { fontSize: 13, color: "#64748b", lineHeight: 19, marginBottom: 10 },
  precoTexto: { fontSize: 18, fontWeight: "800", color: "#059669", marginBottom: 14 },
  metricasGrid: {
    flexDirection: "row",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 14,
  },
  metricaBox: {
    flex: 1,
    backgroundColor: "#f8fafc",
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  metricaNumero: { fontSize: 17, fontWeight: "800", color: "#0f172a" },
  metricaRotulo: { fontSize: 11, color: "#64748b", fontWeight: "600", marginTop: 2 },
  secaoPatrimonios: { marginHorizontal: 16, marginTop: 20, gap: 10 },
  secaoHeader: { marginBottom: 4 },
  secaoTitulo: { fontSize: 14, fontWeight: "700", color: "#334155", textTransform: "uppercase", letterSpacing: 0.5 },
  secaoSub: { fontSize: 12, color: "#94a3b8", marginTop: 2 },
  patrimonioCard: {
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
    gap: 12,
  },
  patrimonioCardSelecionado: {
    borderColor: "#2563eb",
    backgroundColor: "#f8faff",
  },
  patrimonioCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  patrimonioLeft: { flexDirection: "row", alignItems: "center", gap: 12 },
  codigoPatrimonio: { fontSize: 15, fontWeight: "700", color: "#0f172a" },
  localPatrimonio: { fontSize: 12, color: "#64748b" },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusBadgeTexto: { fontSize: 11, fontWeight: "700" },
  patrimonioAcoesRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 10,
  },
  btnAcaoPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#eff6ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  btnAcaoPillTexto: { color: "#2563eb", fontSize: 12, fontWeight: "700" },
  btnAcaoManutencao: {
    backgroundColor: "#fffbeb",
    borderColor: "#fde68a",
  },
  btnQrCodePill: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  adminAcoesContainer: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 18,
    gap: 10,
  },
  btnEditarMaterial: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#eff6ff",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  btnEditarMaterialTexto: { color: "#2563eb", fontWeight: "700", fontSize: 14 },
  btnExcluirMaterial: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "#fef2f2",
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderWidth: 1,
    borderColor: "#fecaca",
  },
  btnExcluirMaterialTexto: { color: "#dc2626", fontWeight: "700", fontSize: 14 },
  historicoTabsContainer: {
    flexDirection: "row",
    backgroundColor: "#ffffff",
    marginHorizontal: 16,
    marginTop: 22,
    marginBottom: 12,
    borderRadius: 12,
    padding: 4,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  historicoTabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 9,
    borderRadius: 9,
    gap: 6,
  },
  historicoTabBtnAtivo: { backgroundColor: "#eff6ff" },
  historicoTabTexto: { fontSize: 13, fontWeight: "600", color: "#64748b" },
  historicoTabTextoAtivo: { color: "#2563eb", fontWeight: "700" },
  vazioHistorico: { alignItems: "center", padding: 28, gap: 8 },
  vazioHistoricoTexto: { color: "#94a3b8", fontSize: 13, textAlign: "center" },
  historicoCard: {
    backgroundColor: "#ffffff",
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 1,
  },
  historicoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  historicoCodigo: { fontSize: 13, fontWeight: "700", color: "#0f172a" },
  historicoData: { fontSize: 11, color: "#94a3b8" },
  rotaBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f8fafc",
    padding: 10,
    borderRadius: 10,
    marginBottom: 8,
  },
  rotaLocal: { flex: 1, alignItems: "center" },
  rotaLabel: { fontSize: 10, color: "#94a3b8", fontWeight: "700", letterSpacing: 0.4 },
  rotaNome: { fontSize: 13, fontWeight: "600", color: "#0f172a", marginTop: 2 },
  historicoObs: { fontSize: 12, color: "#64748b", fontStyle: "italic", marginBottom: 6 },
  historicoAutor: { fontSize: 12, color: "#94a3b8" },
  defeitoDescricao: { fontSize: 13, color: "#334155", fontStyle: "italic", marginBottom: 8 },
  obsAdminCard: {
    backgroundColor: "#f8fafc",
    borderRadius: 8,
    padding: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  obsAdminLabel: { fontSize: 11, fontWeight: "700", color: "#64748b" },
  obsAdminTexto: { fontSize: 12, color: "#0f172a", marginTop: 2 },
  barraLoteFlutuante: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#ffffff",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#e2e8f0",
  },
  btnLoteConfirmar: {
    backgroundColor: "#2563eb",
    paddingVertical: 14,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  btnLoteTexto: { color: "#ffffff", fontWeight: "700", fontSize: 15 },

  // Modal QR Code
  modalQrOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalQrCard: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 22,
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
    elevation: 10,
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
  },
  modalQrHeader: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  modalQrIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  modalQrTitulo: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0f172a",
  },
  modalQrSub: {
    fontSize: 12,
    color: "#64748b",
  },
  modalQrCloseBtn: {
    padding: 4,
  },
  modalQrCodeBox: {
    backgroundColor: "#ffffff",
    padding: 14,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: 16,
  },
  modalQrImage: {
    width: 200,
    height: 200,
  },
  modalQrInfoRow: {
    alignItems: "center",
    marginBottom: 10,
    gap: 6,
  },
  modalQrCodigo: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
    letterSpacing: 0.5,
  },
  modalQrLocalPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  modalQrLocalText: {
    fontSize: 12,
    color: "#475569",
    fontWeight: "600",
  },
  modalQrDica: {
    fontSize: 11.5,
    color: "#94a3b8",
    textAlign: "center",
    marginBottom: 16,
    lineHeight: 16,
    paddingHorizontal: 8,
  },
  btnRegenerarModal: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eff6ff",
    borderWidth: 1,
    borderColor: "#bfdbfe",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  btnRegenerarModalTexto: {
    color: "#2563eb",
    fontSize: 13,
    fontWeight: "700",
  },
  btnModalQrFechar: {
    width: "100%",
    backgroundColor: "#0f172a",
    paddingVertical: 13,
    borderRadius: 14,
    alignItems: "center",
  },
  btnModalQrFecharTexto: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
});
