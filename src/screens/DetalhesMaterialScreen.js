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
import OfflineBanner from "../components/OfflineBanner";
import LiquidBackdrop from "../components/LiquidBackdrop";
import GlassCard from "../components/GlassCard";
import GlassButton from "../components/GlassButton";
import IfpeLogo from "../components/IfpeLogo";
import { IFPE, GLASS_SHADOW } from "../theme/theme";
import { formatarDataHora, formatarMoedaExibicao } from "../utils/masks";
import {
  CACHE_KEYS,
  salvarCache,
  lerCache,
  atualizarIndicePatrimoniosDeMateriais,
  isErroDeConexao,
} from "../services/cacheService";
import { dispararHapticoImpactoLeve } from "../utils/haptics";

export default function DetalhesMaterialScreen({ route, navigation }) {
  const materialParam = route.params?.material || null;
  const materialId = route.params?.materialId || materialParam?.id || null;
  const [materialAtual, setMaterialAtual] = useState(materialParam);
  const [historico, setHistorico] = useState([]);
  const [historicoManutencoes, setHistoricoManutencoes] = useState([]);
  const [abaHistorico, setAbaHistorico] = useState("movimentacoes");
  const [loadingMaterial, setLoadingMaterial] = useState(!materialParam && !!materialId);
  const [loadingHistorico, setLoadingHistorico] = useState(true);
  const [patrimoniosSelecionados, setPatrimoniosSelecionados] = useState([]);
  const [modoOffline, setModoOffline] = useState(false);
  const [cacheUpdatedAt, setCacheUpdatedAt] = useState(null);
  const [modalQrCode, setModalQrCode] = useState({
    visivel: false,
    patrimonio: null,
    loading: false,
    usarFallbackExterno: false,
    cacheBust: Date.now(),
  });
  const { usuario } = useAuth();

  const toggleSelecionar = (pat) => {
    dispararHapticoImpactoLeve();
    if (patrimoniosSelecionados.some((p) => p.id === pat.id)) {
      setPatrimoniosSelecionados(
        patrimoniosSelecionados.filter((p) => p.id !== pat.id)
      );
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
      setLoadingMaterial(!materialAtual);
      setLoadingHistorico(true);

      const responseMaterial = await api.get(`/material/${materialId}`);
      const matData = responseMaterial.data;
      setMaterialAtual(matData);
      setModoOffline(false);

      await salvarCache(CACHE_KEYS.materialDetalhe(materialId), matData);
      await atualizarIndicePatrimoniosDeMateriais([matData]);

      const responseHistorico = await api.get("/movimentacao");
      const todasMovs = responseHistorico.data || [];
      await salvarCache(CACHE_KEYS.MOVIMENTACOES, todasMovs);

      const listPatrimonios = matData.patrimonios || [];
      const listPatrimonioIds = listPatrimonios.map((p) => p.id);
      const historicoFiltrado = todasMovs.filter(
        (mov) =>
          mov.patrimonio?.id && listPatrimonioIds.includes(mov.patrimonio.id)
      );
      setHistorico(historicoFiltrado);

      if (listPatrimonioIds.length > 0) {
        const promessasManut = listPatrimonioIds.map((id) =>
          api.get(`/manutencao/patrimonio/${id}`).catch(() => ({ data: [] }))
        );
        const respsManut = await Promise.all(promessasManut);
        const todasManut = respsManut.flatMap((r) => r.data || []);
        todasManut.sort(
          (a, b) =>
            new Date(b.dataSolicitacao || 0) - new Date(a.dataSolicitacao || 0)
        );
        setHistoricoManutencoes(todasManut);
        await salvarCache(
          CACHE_KEYS.manutencoesMaterial(materialId),
          todasManut
        );
      } else {
        setHistoricoManutencoes([]);
      }
    } catch (error) {
      if (isErroDeConexao(error)) {
        const [cacheMat, cacheMovs, cacheManut] = await Promise.all([
          lerCache(CACHE_KEYS.materialDetalhe(materialId)),
          lerCache(CACHE_KEYS.MOVIMENTACOES),
          lerCache(CACHE_KEYS.manutencoesMaterial(materialId)),
        ]);

        const matFallback = cacheMat?.data || materialParam;
        if (matFallback) {
          setMaterialAtual(matFallback);
          setModoOffline(true);
          setCacheUpdatedAt(
            cacheMat?.updatedAt || cacheMovs?.updatedAt || null
          );

          const patIds = (matFallback.patrimonios || []).map((p) => p.id);
          if (Array.isArray(cacheMovs?.data)) {
            setHistorico(
              cacheMovs.data.filter(
                (mov) => mov.patrimonio?.id && patIds.includes(mov.patrimonio.id)
              )
            );
          }
          if (Array.isArray(cacheManut?.data)) {
            setHistoricoManutencoes(cacheManut.data);
          }
        } else {
          mostrarToast(
            "Sem conexão e sem dados em cache para este material.",
            "erro"
          );
        }
      } else {
        mostrarToast("Não foi possível carregar os dados do material.", "erro");
      }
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
            } catch (error) {
              const msg = isErroDeConexao(error)
                ? "Sem conexão para excluir o material."
                : "Não foi possível excluir o material.";
              mostrarToast(msg, "erro");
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
      usarFallbackExterno: false,
      cacheBust: Date.now(),
    });
  };

  const handleRegenerarNoModal = async () => {
    if (!modalQrCode.patrimonio) return;
    setModalQrCode((prev) => ({ ...prev, loading: true }));
    try {
      const resp = await api.post(
        `/patrimonio/${modalQrCode.patrimonio.id}/qrcode/regenerar`
      );
      setModalQrCode((prev) => ({
        ...prev,
        loading: false,
        patrimonio: resp.data || prev.patrimonio,
        usarFallbackExterno: false,
        cacheBust: Date.now(),
      }));
      mostrarToast("QR Code regenerado com sucesso!", "sucesso");
    } catch {
      setModalQrCode((prev) => ({ ...prev, loading: false }));
      mostrarToast("Não foi possível regenerar o QR Code.", "erro");
    }
  };

  const obterStatusPatrimonioBadge = (status) => {
    switch (status) {
      case "DISPONIVEL":
        return {
          rotulo: "Disponível",
          bg: IFPE.greenSoft,
          cor: IFPE.green,
          borda: IFPE.greenBorder,
        };
      case "EM_USO":
        return {
          rotulo: "Em Uso",
          bg: "rgba(11, 38, 17, 0.08)",
          cor: IFPE.greenDark,
          borda: "rgba(33, 118, 48, 0.28)",
        };
      case "EM_MANUTENCAO":
        return {
          rotulo: "Manutenção",
          bg: IFPE.amberSoft,
          cor: IFPE.amber,
          borda: IFPE.amberBorder,
        };
      case "BAIXADO":
        return {
          rotulo: "Baixado",
          bg: IFPE.redSoft,
          cor: IFPE.red,
          borda: IFPE.redBorder,
        };
      default:
        return {
          rotulo: status || "Ativo",
          bg: "rgba(15, 23, 17, 0.06)",
          cor: IFPE.inkMuted,
          borda: IFPE.borderNeutral,
        };
    }
  };

  const obterStatusMovBadge = (status) => {
    switch (status) {
      case "APROVADA":
        return {
          rotulo: "Aprovada",
          bg: IFPE.greenSoft,
          cor: IFPE.green,
          borda: IFPE.greenBorder,
        };
      case "PENDENTE":
        return {
          rotulo: "Pendente",
          bg: IFPE.amberSoft,
          cor: IFPE.amber,
          borda: IFPE.amberBorder,
        };
      case "REPROVADA":
        return {
          rotulo: "Reprovada",
          bg: IFPE.redSoft,
          cor: IFPE.red,
          borda: IFPE.redBorder,
        };
      default:
        return {
          rotulo: status || "Registrada",
          bg: IFPE.greenSoft,
          cor: IFPE.greenDark,
          borda: IFPE.greenBorder,
        };
    }
  };

  const obterStatusManutencaoBadge = (status) => {
    switch (status) {
      case "PENDENTE":
        return {
          rotulo: "Pendente",
          bg: IFPE.amberSoft,
          cor: IFPE.amber,
          borda: IFPE.amberBorder,
        };
      case "APROVADA":
        return {
          rotulo: "Aprovada",
          bg: IFPE.greenSoft,
          cor: IFPE.green,
          borda: IFPE.greenBorder,
        };
      case "REPROVADA":
        return {
          rotulo: "Reprovada",
          bg: IFPE.redSoft,
          cor: IFPE.red,
          borda: IFPE.redBorder,
        };
      case "CONCLUIDA":
        return {
          rotulo: "Concluída",
          bg: "rgba(11, 38, 17, 0.09)",
          cor: IFPE.greenDark,
          borda: "rgba(33, 118, 48, 0.28)",
        };
      default:
        return {
          rotulo: status || "Status",
          bg: "rgba(15, 23, 17, 0.06)",
          cor: IFPE.inkMuted,
          borda: IFPE.borderNeutral,
        };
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
      <LiquidBackdrop variant="light">
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={IFPE.green} />
        </View>
      </LiquidBackdrop>
    );
  }

  if (!materialAtual) {
    return (
      <LiquidBackdrop variant="light">
        <View style={styles.centerContainer}>
          <GlassCard style={{ width: "84%", alignItems: "center" }}>
            <Ionicons
              name="alert-circle-outline"
              size={44}
              color={IFPE.red}
              style={{ marginBottom: 10 }}
            />
            <Text style={styles.erroTitulo}>Material não encontrado.</Text>
            <GlassButton
              title="Voltar"
              iconLeft="arrow-back"
              onPress={() => navigation.goBack()}
              style={{ width: "100%", marginTop: 14 }}
            />
          </GlassCard>
        </View>
      </LiquidBackdrop>
    );
  }

  const patrimonios = materialAtual.patrimonios || [];
  const totalDisponiveis = patrimonios.filter((p) => p.status === "DISPONIVEL").length;
  const totalEmUso = patrimonios.filter((p) => p.status === "EM_USO").length;
  const totalManutencao = patrimonios.filter((p) => p.status === "EM_MANUTENCAO").length;
  const valorFormatado = formatarMoedaExibicao(materialAtual.valor);

  const qrCodigoAtual = modalQrCode.patrimonio?.codigoPatrimonio || "";
  const qrImageUri = modalQrCode.usarFallbackExterno
    ? `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(
        qrCodigoAtual
      )}`
    : `${BASE_URL}/qrcodes/${encodeURIComponent(qrCodigoAtual)}.png?t=${modalQrCode.cacheBust}`;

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
          onTentarNovamente={carregarDados}
        />
      )}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroContainer}>
          {uriImagem ? (
            <Image
              source={{ uri: uriImagem }}
              style={styles.heroImagem}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.heroPlaceholder}>
              <View style={styles.heroPlaceholderIcon}>
                <Ionicons name="cube-outline" size={44} color={IFPE.green} />
              </View>
              <Text style={styles.heroPlaceholderTexto}>Sem foto anexada</Text>
            </View>
          )}
        </View>

        <GlassCard variant="strong" style={styles.mainInfoCard}>
          <View style={styles.pillRow}>
            {materialAtual.categoria?.nome && (
              <View style={styles.categoriaPill}>
                <Ionicons name="pricetag" size={11} color={IFPE.green} />
                <Text style={styles.categoriaPillTexto}>
                  {materialAtual.categoria.nome}
                </Text>
              </View>
            )}
            {materialAtual.local?.nome && (
              <View style={styles.localPill}>
                <Ionicons name="location" size={11} color={IFPE.inkMuted} />
                <Text style={styles.localPillTexto}>
                  {materialAtual.local.nome}
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.tituloNome}>{materialAtual.nome}</Text>

          {materialAtual.descricao ? (
            <Text style={styles.descricaoTexto}>{materialAtual.descricao}</Text>
          ) : null}

          {valorFormatado && (
            <View style={styles.precoBadge}>
              <Ionicons name="cash-outline" size={15} color={IFPE.green} />
              <Text style={styles.precoTexto}>{valorFormatado}</Text>
            </View>
          )}

          <View style={styles.metricasGrid}>
            <View style={styles.metricaBox}>
              <Text style={styles.metricaNumero}>{materialAtual.quantidade}</Text>
              <Text style={styles.metricaRotulo}>Total</Text>
            </View>
            <View
              style={[
                styles.metricaBox,
                { borderColor: IFPE.greenBorder, backgroundColor: IFPE.greenSoft },
              ]}
            >
              <Text style={[styles.metricaNumero, { color: IFPE.green }]}>
                {totalDisponiveis}
              </Text>
              <Text style={styles.metricaRotulo}>Disponíveis</Text>
            </View>
            <View
              style={[
                styles.metricaBox,
                {
                  borderColor: "rgba(11, 38, 17, 0.16)",
                  backgroundColor: "rgba(11, 38, 17, 0.06)",
                },
              ]}
            >
              <Text style={[styles.metricaNumero, { color: IFPE.greenDeep }]}>
                {totalEmUso}
              </Text>
              <Text style={styles.metricaRotulo}>Em Uso</Text>
            </View>
            {totalManutencao > 0 && (
              <View
                style={[
                  styles.metricaBox,
                  {
                    borderColor: IFPE.amberBorder,
                    backgroundColor: IFPE.amberSoft,
                  },
                ]}
              >
                <Text style={[styles.metricaNumero, { color: IFPE.amber }]}>
                  {totalManutencao}
                </Text>
                <Text style={styles.metricaRotulo}>Reparo</Text>
              </View>
            )}
          </View>
        </GlassCard>

        {patrimonios.length > 0 && (
          <View style={styles.secaoPatrimonios}>
            <View style={styles.secaoHeader}>
              <Text style={styles.secaoTitulo}>
                Itens Patrimoniais ({patrimonios.length})
              </Text>
              <Text style={styles.secaoSub}>
                {patrimoniosSelecionados.length > 0
                  ? `${patrimoniosSelecionados.length} selecionado(s) para lote`
                  : "Toque no item para selecionar em lote"}
              </Text>
            </View>

            {patrimonios.map((pat) => {
              const isSelected = patrimoniosSelecionados.some(
                (p) => p.id === pat.id
              );
              const statusBadge = obterStatusPatrimonioBadge(pat.status);

              return (
                <GlassCard
                  key={pat.id}
                  variant={isSelected ? "accent" : "light"}
                  noPadding
                  style={[
                    styles.patrimonioCard,
                    isSelected && styles.patrimonioCardSelecionado,
                  ]}
                  contentStyle={styles.patrimonioCardInner}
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
                        color={isSelected ? IFPE.green : IFPE.inkSubtle}
                      />
                      <View style={{ gap: 2 }}>
                        <Text style={styles.codigoPatrimonio}>
                          {pat.codigoPatrimonio}
                        </Text>
                        <Text style={styles.localPatrimonio}>
                          Local:{" "}
                          {pat.local?.nome ||
                            materialAtual.local?.nome ||
                            "Sem local"}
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
                        style={[
                          styles.statusBadgeTexto,
                          { color: statusBadge.cor },
                        ]}
                      >
                        {statusBadge.rotulo}
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.patrimonioAcoesRow}>
                    <TouchableOpacity
                      style={styles.btnAcaoPill}
                      onPress={() =>
                        navigation.navigate("Movimentacao", {
                          material: materialAtual,
                          patrimonio: pat,
                        })
                      }
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name="swap-horizontal"
                        size={14}
                        color={IFPE.green}
                      />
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
                      activeOpacity={0.8}
                    >
                      <Ionicons name="construct" size={13} color={IFPE.amber} />
                      <Text
                        style={[
                          styles.btnAcaoPillTexto,
                          { color: IFPE.amber },
                        ]}
                      >
                        Manutenção
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.btnQrCodePill}
                      onPress={() => abrirModalQrCode(pat)}
                      accessibilityLabel="Ver QR Code do Patrimônio"
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name="qr-code-outline"
                        size={16}
                        color={IFPE.greenDeep}
                      />
                    </TouchableOpacity>
                  </View>
                </GlassCard>
              );
            })}
          </View>
        )}

        {/* Ações de Gestão para ADM (Editar, Auditoria, Excluir) */}
        {usuario?.role === "ROLE_ADM" && (
          <View style={styles.adminAcoesContainer}>
            <TouchableOpacity
              style={styles.btnEditarMaterial}
              onPress={() =>
                navigation.navigate("CadastroMaterial", {
                  material: materialAtual,
                })
              }
              activeOpacity={0.8}
            >
              <Ionicons name="create-outline" size={18} color={IFPE.green} />
              <Text style={styles.btnEditarMaterialTexto}>Editar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnAuditoriaMaterial}
              onPress={() =>
                navigation.navigate("AuditoriaRegistro", {
                  entidade: "MATERIAL",
                  registroId: materialAtual.id,
                  titulo: materialAtual.nome,
                })
              }
              activeOpacity={0.8}
            >
              <Ionicons
                name="shield-checkmark-outline"
                size={18}
                color={IFPE.black}
              />
              <Text style={styles.btnAuditoriaMaterialTexto}>Auditoria</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.btnExcluirMaterial}
              onPress={handleExcluir}
              activeOpacity={0.8}
            >
              <Ionicons name="trash-outline" size={18} color={IFPE.red} />
              <Text style={styles.btnExcluirMaterialTexto}>Excluir</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Abas de Histórico Liquid Glass */}
        <View style={styles.historicoTabsContainer}>
          <TouchableOpacity
            style={[
              styles.historicoTabBtn,
              abaHistorico === "movimentacoes" && styles.historicoTabBtnAtivo,
            ]}
            onPress={() => setAbaHistorico("movimentacoes")}
            activeOpacity={0.8}
          >
            <Ionicons
              name="swap-horizontal-outline"
              size={15}
              color={
                abaHistorico === "movimentacoes" ? IFPE.green : IFPE.inkMuted
              }
            />
            <Text
              style={[
                styles.historicoTabTexto,
                abaHistorico === "movimentacoes" &&
                  styles.historicoTabTextoAtivo,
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
            activeOpacity={0.8}
          >
            <Ionicons
              name="construct-outline"
              size={15}
              color={abaHistorico === "manutencoes" ? IFPE.green : IFPE.inkMuted}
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

        {loadingHistorico ? (
          <ActivityIndicator color={IFPE.green} style={{ marginVertical: 24 }} />
        ) : abaHistorico === "movimentacoes" ? (
          historico.length === 0 ? (
            <GlassCard style={styles.vazioCard}>
              <Ionicons
                name="swap-horizontal-outline"
                size={34}
                color={IFPE.inkSubtle}
              />
              <Text style={styles.vazioHistoricoTexto}>
                Nenhuma movimentação registrada para este material.
              </Text>
            </GlassCard>
          ) : (
            historico.map((item) => {
              const badge = obterStatusMovBadge(item.status);
              const autorNome =
                item.solicitante?.nome ||
                item.aprovador?.nome ||
                item.usuario?.nome ||
                "—";
              const dataRef =
                item.dataMovimentacao ||
                item.dataResposta ||
                item.dataSolicitacao ||
                item.createdAt;

              return (
                <GlassCard
                  key={item.id}
                  noPadding
                  style={styles.historicoCard}
                  contentStyle={styles.historicoCardInner}
                >
                  <View style={styles.historicoHeader}>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 5,
                      }}
                    >
                      <Ionicons
                        name="barcode-outline"
                        size={14}
                        color={IFPE.green}
                      />
                      <Text style={styles.historicoCodigo}>
                        {item.patrimonio?.codigoPatrimonio || "Geral"}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.statusBadge,
                        { backgroundColor: badge.bg, borderColor: badge.borda },
                      ]}
                    >
                      <Text
                        style={[styles.statusBadgeTexto, { color: badge.cor }]}
                      >
                        {badge.rotulo}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.rotaBox}>
                    <View style={styles.rotaLocal}>
                      <Text style={styles.rotaLabel}>ORIGEM</Text>
                      <Text style={styles.rotaNome}>
                        {item.localOrigem?.nome || "—"}
                      </Text>
                    </View>
                    <View style={styles.rotaArrowBadge}>
                      <Ionicons
                        name="arrow-forward"
                        size={14}
                        color={IFPE.green}
                      />
                    </View>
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

                  {item.observacaoAdmin ? (
                    <View style={styles.obsAdminCard}>
                      <Text style={styles.obsAdminLabel}>Parecer ADM:</Text>
                      <Text style={styles.obsAdminTexto}>
                        {item.observacaoAdmin}
                      </Text>
                    </View>
                  ) : null}

                  <View
                    style={{
                      flexDirection: "row",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <Text style={styles.historicoAutor}>
                      Solicitante:{" "}
                      <Text style={{ fontWeight: "700", color: IFPE.ink }}>
                        {autorNome}
                      </Text>
                    </Text>
                    <Text style={styles.historicoData}>
                      {formatarDataHora(dataRef)}
                    </Text>
                  </View>
                </GlassCard>
              );
            })
          )
        ) : historicoManutencoes.length === 0 ? (
          <GlassCard style={styles.vazioCard}>
            <Ionicons
              name="construct-outline"
              size={34}
              color={IFPE.inkSubtle}
            />
            <Text style={styles.vazioHistoricoTexto}>
              Nenhuma manutenção registrada para este material.
            </Text>
          </GlassCard>
        ) : (
          historicoManutencoes.map((item) => {
            const badge = obterStatusManutencaoBadge(item.status);
            return (
              <GlassCard
                key={item.id}
                noPadding
                style={styles.historicoCard}
                contentStyle={styles.historicoCardInner}
              >
                <View style={styles.historicoHeader}>
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    <Ionicons
                      name="construct-outline"
                      size={14}
                      color={IFPE.amber}
                    />
                    <Text style={styles.historicoCodigo}>
                      {item.patrimonio?.codigoPatrimonio ||
                        "PAT-" + item.patrimonio?.id}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      { backgroundColor: badge.bg, borderColor: badge.borda },
                    ]}
                  >
                    <Text
                      style={[styles.statusBadgeTexto, { color: badge.cor }]}
                    >
                      {badge.rotulo}
                    </Text>
                  </View>
                </View>

                <Text style={styles.defeitoDescricao}>"{item.descricao}"</Text>

                {item.observacaoAdmin ? (
                  <View style={styles.obsAdminCard}>
                    <Text style={styles.obsAdminLabel}>Parecer ADM:</Text>
                    <Text style={styles.obsAdminTexto}>
                      {item.observacaoAdmin}
                    </Text>
                  </View>
                ) : null}

                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                  }}
                >
                  <Text style={styles.historicoAutor}>
                    Solicitante:{" "}
                    <Text style={{ fontWeight: "700", color: IFPE.ink }}>
                      {item.solicitante?.nome || "—"}
                    </Text>
                  </Text>
                  <Text style={styles.historicoData}>
                    {formatarDataHora(item.dataSolicitacao)}
                  </Text>
                </View>
              </GlassCard>
            );
          })
        )}
      </ScrollView>

      {patrimoniosSelecionados.length > 0 && (
        <View style={styles.barraLoteFlutuante}>
          <GlassButton
            title={`Transferir Selecionados (${patrimoniosSelecionados.length})`}
            iconLeft="swap-horizontal"
            onPress={() =>
              navigation.navigate("Movimentacao", {
                material: materialAtual,
                patrimonios: patrimoniosSelecionados,
              })
            }
          />
        </View>
      )}

      {/* Modal Etiqueta Patrimonial Oficial IFPE */}
      <Modal
        visible={modalQrCode.visivel}
        transparent
        animationType="fade"
        onRequestClose={() =>
          setModalQrCode((prev) => ({ ...prev, visivel: false }))
        }
      >
        <View style={styles.modalQrOverlay}>
          <GlassCard variant="strong" style={styles.modalQrCard}>
            <View style={styles.modalQrHeader}>
              <IfpeLogo
                variant="horizontal"
                moduleSize={5.5}
                subtitle="Etiqueta Patrimonial"
              />
              <TouchableOpacity
                onPress={() =>
                  setModalQrCode((prev) => ({ ...prev, visivel: false }))
                }
                style={styles.modalQrCloseBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={20} color={IFPE.inkMuted} />
              </TouchableOpacity>
            </View>

            <Text style={styles.modalQrSub} numberOfLines={2}>
              {materialAtual?.nome}
            </Text>

            {modalQrCode.patrimonio && (
              <>
                <View style={styles.modalQrCodeBox}>
                  <Image
                    source={{ uri: qrImageUri }}
                    style={styles.modalQrImage}
                    resizeMode="contain"
                    onError={() => {
                      if (!modalQrCode.usarFallbackExterno) {
                        setModalQrCode((prev) => ({
                          ...prev,
                          usarFallbackExterno: true,
                        }));
                      }
                    }}
                  />
                </View>

                <View style={styles.modalQrInfoRow}>
                  <Text style={styles.modalQrCodigo}>
                    {modalQrCode.patrimonio.codigoPatrimonio}
                  </Text>
                  <View style={styles.modalQrLocalPill}>
                    <Ionicons
                      name="location-outline"
                      size={13}
                      color={IFPE.green}
                      style={{ marginRight: 4 }}
                    />
                    <Text style={styles.modalQrLocalText}>
                      {modalQrCode.patrimonio.local?.nome ||
                        materialAtual?.local?.nome ||
                        "Não definido"}
                    </Text>
                  </View>
                </View>

                <Text style={styles.modalQrDica}>
                  Aponte a câmera do leitor do app IFPE Patrimônio para
                  identificar ou auditar este bem automaticamente.
                </Text>

                {usuario?.role === "ROLE_ADM" && (
                  <GlassButton
                    variant="glass"
                    title="Regenerar Imagem no Servidor"
                    iconLeft="refresh"
                    loading={modalQrCode.loading}
                    onPress={handleRegenerarNoModal}
                    style={{ width: "100%", height: 46, marginBottom: 10 }}
                    textStyle={{ fontSize: 13.5 }}
                  />
                )}
              </>
            )}

            <GlassButton
              title="Concluído"
              iconLeft="checkmark"
              onPress={() =>
                setModalQrCode((prev) => ({ ...prev, visivel: false }))
              }
              style={{ width: "100%", height: 48 }}
            />
          </GlassCard>
        </View>
      </Modal>
    </LiquidBackdrop>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  erroTitulo: {
    fontSize: 16,
    fontWeight: "700",
    color: IFPE.black,
    textAlign: "center",
  },
  content: { paddingBottom: 160 },
  heroContainer: {
    width: "100%",
    height: 230,
    backgroundColor: IFPE.canvasLightAlt,
  },
  heroImagem: { width: "100%", height: "100%" },
  heroPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  heroPlaceholderIcon: {
    width: 82,
    height: 82,
    borderRadius: 26,
    backgroundColor: "rgba(255, 255, 255, 0.8)",
    borderWidth: 1.5,
    borderColor: IFPE.greenBorder,
    justifyContent: "center",
    alignItems: "center",
  },
  heroPlaceholderTexto: {
    color: IFPE.inkMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  mainInfoCard: {
    marginHorizontal: 16,
    marginTop: -28,
  },
  pillRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 10 },
  categoriaPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  categoriaPillTexto: { fontSize: 11, fontWeight: "800", color: IFPE.green },
  localPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(15, 23, 17, 0.06)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  localPillTexto: { fontSize: 11, fontWeight: "700", color: IFPE.inkMuted },
  tituloNome: {
    fontSize: 21,
    fontWeight: "900",
    color: IFPE.black,
    lineHeight: 28,
    marginBottom: 6,
  },
  descricaoTexto: {
    fontSize: 13.5,
    color: IFPE.inkMuted,
    lineHeight: 19,
    marginBottom: 10,
  },
  precoBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginBottom: 14,
  },
  precoTexto: {
    fontSize: 16.5,
    fontWeight: "900",
    color: IFPE.green,
  },
  metricasGrid: {
    flexDirection: "row",
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: IFPE.borderNeutral,
    paddingTop: 14,
  },
  metricaBox: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: "center",
    borderWidth: 1,
    borderColor: IFPE.borderNeutral,
  },
  metricaNumero: { fontSize: 17, fontWeight: "900", color: IFPE.black },
  metricaRotulo: {
    fontSize: 11,
    color: IFPE.inkMuted,
    fontWeight: "600",
    marginTop: 2,
  },
  secaoPatrimonios: { marginTop: 20, marginHorizontal: 16 },
  secaoHeader: { marginBottom: 10 },
  secaoTitulo: { fontSize: 16, fontWeight: "900", color: IFPE.black },
  secaoSub: { fontSize: 12, color: IFPE.inkMuted, marginTop: 2 },
  patrimonioCard: {
    marginBottom: 10,
    borderRadius: 20,
  },
  patrimonioCardInner: {
    padding: 14,
  },
  patrimonioCardSelecionado: {
    borderColor: IFPE.green,
  },
  patrimonioCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  patrimonioLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  codigoPatrimonio: { fontSize: 14.5, fontWeight: "800", color: IFPE.black },
  localPatrimonio: { fontSize: 12, color: IFPE.inkMuted },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  statusBadgeTexto: { fontSize: 11, fontWeight: "800" },
  patrimonioAcoesRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: IFPE.borderNeutral,
  },
  btnAcaoPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    paddingVertical: 8,
    borderRadius: 12,
  },
  btnAcaoManutencao: {
    backgroundColor: IFPE.amberSoft,
    borderColor: IFPE.amberBorder,
  },
  btnAcaoPillTexto: { fontSize: 12.5, fontWeight: "800", color: IFPE.green },
  btnQrCodePill: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    borderRadius: 12,
  },
  adminAcoesContainer: {
    flexDirection: "row",
    gap: 8,
    marginHorizontal: 16,
    marginTop: 16,
  },
  btnEditarMaterial: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "rgba(255, 255, 255, 0.84)",
    borderWidth: 1.5,
    borderColor: IFPE.greenBorder,
    paddingVertical: 12,
    borderRadius: 16,
    ...GLASS_SHADOW,
  },
  btnEditarMaterialTexto: {
    color: IFPE.green,
    fontWeight: "800",
    fontSize: 13.5,
  },
  btnAuditoriaMaterial: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: "rgba(255, 255, 255, 0.84)",
    borderWidth: 1.5,
    borderColor: "rgba(0, 0, 0, 0.16)",
    paddingVertical: 12,
    borderRadius: 16,
    ...GLASS_SHADOW,
  },
  btnAuditoriaMaterialTexto: {
    color: IFPE.black,
    fontWeight: "800",
    fontSize: 13.5,
  },
  btnExcluirMaterial: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    backgroundColor: IFPE.redSoft,
    borderWidth: 1.5,
    borderColor: IFPE.redBorder,
    paddingVertical: 12,
    borderRadius: 16,
  },
  btnExcluirMaterialTexto: {
    color: IFPE.red,
    fontWeight: "800",
    fontSize: 13.5,
  },
  historicoTabsContainer: {
    flexDirection: "row",
    marginHorizontal: 16,
    marginTop: 22,
    marginBottom: 12,
    backgroundColor: "rgba(255, 255, 255, 0.65)",
    borderWidth: 1.5,
    borderColor: IFPE.glassRimLight,
    borderRadius: 16,
    padding: 4,
    gap: 4,
    ...GLASS_SHADOW,
  },
  historicoTabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 12,
  },
  historicoTabBtnAtivo: {
    backgroundColor: IFPE.white,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
  },
  historicoTabTexto: {
    fontSize: 12.5,
    fontWeight: "700",
    color: IFPE.inkMuted,
  },
  historicoTabTextoAtivo: { color: IFPE.green, fontWeight: "800" },
  vazioCard: {
    marginHorizontal: 16,
    alignItems: "center",
    gap: 8,
  },
  vazioHistoricoTexto: {
    fontSize: 13,
    color: IFPE.inkMuted,
    textAlign: "center",
  },
  historicoCard: {
    marginHorizontal: 16,
    marginBottom: 10,
    borderRadius: 20,
  },
  historicoCardInner: {
    padding: 14,
    gap: 8,
  },
  historicoHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  historicoCodigo: { fontSize: 13.5, fontWeight: "800", color: IFPE.black },
  historicoData: { fontSize: 11, color: IFPE.inkSubtle, fontWeight: "600" },
  rotaBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(246, 250, 247, 0.9)",
    borderRadius: 14,
    padding: 10,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
  },
  rotaLocal: { flex: 1, alignItems: "center" },
  rotaArrowBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: IFPE.greenSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  rotaLabel: { fontSize: 9.5, color: IFPE.inkSubtle, fontWeight: "800" },
  rotaNome: {
    fontSize: 12.5,
    fontWeight: "800",
    color: IFPE.ink,
    marginTop: 2,
    textAlign: "center",
  },
  historicoObs: { fontSize: 12.5, color: IFPE.inkMuted, fontStyle: "italic" },
  defeitoDescricao: {
    fontSize: 13,
    color: "#78350f",
    fontStyle: "italic",
    backgroundColor: IFPE.amberSoft,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: IFPE.amberBorder,
  },
  obsAdminCard: {
    backgroundColor: IFPE.greenSoft,
    borderLeftWidth: 3,
    borderLeftColor: IFPE.green,
    padding: 8,
    borderRadius: 10,
  },
  obsAdminLabel: { fontSize: 10.5, fontWeight: "800", color: IFPE.greenDark },
  obsAdminTexto: { fontSize: 12, color: IFPE.ink, marginTop: 2 },
  historicoAutor: { fontSize: 12, color: IFPE.inkMuted },
  barraLoteFlutuante: {
    position: "absolute",
    bottom: 86,
    left: 16,
    right: 16,
  },

  // Modal Etiqueta QR Code IFPE
  modalQrOverlay: {
    flex: 1,
    backgroundColor: "rgba(6, 21, 9, 0.70)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalQrCard: {
    width: "100%",
    maxWidth: 360,
  },
  modalQrHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    width: "100%",
    marginBottom: 10,
  },
  modalQrSub: {
    fontSize: 14,
    fontWeight: "800",
    color: IFPE.black,
    textAlign: "center",
    marginBottom: 14,
  },
  modalQrCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: "rgba(15, 23, 17, 0.06)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalQrCodeBox: {
    backgroundColor: IFPE.white,
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: IFPE.greenBorder,
    marginBottom: 14,
    alignSelf: "center",
  },
  modalQrImage: { width: 200, height: 200 },
  modalQrInfoRow: {
    alignItems: "center",
    gap: 6,
    marginBottom: 10,
  },
  modalQrCodigo: {
    fontSize: 20,
    fontWeight: "900",
    color: IFPE.black,
    letterSpacing: 1.1,
  },
  modalQrLocalPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  modalQrLocalText: { fontSize: 12, color: IFPE.greenDark, fontWeight: "700" },
  modalQrDica: {
    fontSize: 12,
    color: IFPE.inkMuted,
    textAlign: "center",
    lineHeight: 17,
    marginBottom: 16,
  },
});
