import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
  Modal,
  FlatList,
  ScrollView,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";
import Toast from "../components/Toast";
import LiquidBackdrop from "../components/LiquidBackdrop";
import GlassCard from "../components/GlassCard";
import GlassButton from "../components/GlassButton";
import IfpeLogo from "../components/IfpeLogo";
import { IFPE, GREEN_GLOW_SHADOW } from "../theme/theme";
import {
  dispararHapticoSucesso,
  dispararHapticoAviso,
  dispararHapticoErro,
  dispararHapticoImpactoLeve,
} from "../utils/haptics";
import {
  buscarPatrimonioOffline,
  isErroDeConexao,
} from "../services/cacheService";

const COOLDOWN_MS = 2200;

export default function QrCodeScannerScreen({ navigation, route }) {
  const modoInicialLote = route?.params?.modoLote === true;
  const [permission, requestPermission] = useCameraPermissions();
  const [modoLote, setModoLote] = useState(modoInicialLote);
  const [scanned, setScanned] = useState(false);
  const [processandoCodigo, setProcessandoCodigo] = useState(null);
  const [torch, setTorch] = useState(false);
  const [hudStatus, setHudStatus] = useState("idle"); // 'idle' | 'sucesso' | 'aviso' | 'erro'
  const [itensLote, setItensLote] = useState([]);
  const [ultimoItem, setUltimoItem] = useState(null);
  const [modalLoteVisivel, setModalLoteVisivel] = useState(false);
  const [abaModal, setAbaModal] = useState("itens"); // 'itens' | 'resumo'
  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });

  // Controle de cooldown por código para evitar leituras duplicadas em sequência rápida
  const ultimasLeiturasRef = useRef({});
  const emProcessamentoRef = useRef(new Set());
  const hudTimerRef = useRef(null);

  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  const pulsarHud = (status) => {
    setHudStatus(status);
    if (hudTimerRef.current) clearTimeout(hudTimerRef.current);
    hudTimerRef.current = setTimeout(() => setHudStatus("idle"), 900);
  };

  const normalizarCodigo = (valorLido) => {
    const texto = String(valorLido || "").trim();
    const match = texto.match(/PAT-\d+/i);
    const codigo = match ? match[0].toUpperCase() : texto;
    return { texto, codigo };
  };

  const buscarPatrimonio = async (texto, codigo) => {
    try {
      let response;
      try {
        response = await api.get(
          `/patrimonio/codigo/${encodeURIComponent(codigo)}`
        );
      } catch (errCodigo) {
        if (errCodigo.response?.status === 404) {
          response = await api.get(
            `/patrimonio/qrcode/${encodeURIComponent(texto)}`
          );
        } else {
          throw errCodigo;
        }
      }
      return { patrimonio: response.data, origemOffline: false };
    } catch (error) {
      if (isErroDeConexao(error)) {
        const patOffline = await buscarPatrimonioOffline(codigo || texto);
        if (patOffline) {
          return { patrimonio: patOffline, origemOffline: true };
        }
      }
      throw error;
    }
  };

  const processarLeituraUnica = async (texto, codigo) => {
    setScanned(true);
    setProcessandoCodigo(codigo);
    try {
      const { patrimonio, origemOffline } = await buscarPatrimonio(
        texto,
        codigo
      );
      const materialId = patrimonio?.material?.id;

      if (materialId) {
        await dispararHapticoSucesso();
        pulsarHud("sucesso");
        navigation.replace("DetalhesMaterial", {
          materialId,
          material: patrimonio.material,
        });
      } else {
        await dispararHapticoErro();
        pulsarHud("erro");
        mostrarToast(
          origemOffline
            ? "Patrimônio encontrado no cache sem material vinculado."
            : "Material associado a este patrimônio não foi encontrado.",
          "erro"
        );
        setScanned(false);
      }
    } catch (error) {
      await dispararHapticoErro();
      pulsarHud("erro");
      const msg =
        error.response?.status === 404
          ? `Patrimônio ${codigo} não cadastrado no sistema.`
          : isErroDeConexao(error)
          ? `Offline: patrimônio ${codigo} não encontrado no cache local.`
          : "Erro ao ler o código de patrimônio.";
      mostrarToast(msg, "erro");
      setTimeout(() => setScanned(false), 1200);
    } finally {
      setProcessandoCodigo(null);
    }
  };

  const processarLeituraLote = async (texto, codigo) => {
    const agora = Date.now();
    const ultimaVez = ultimasLeiturasRef.current[codigo] || 0;
    if (
      agora - ultimaVez < COOLDOWN_MS ||
      emProcessamentoRef.current.has(codigo)
    ) {
      return;
    }

    ultimasLeiturasRef.current[codigo] = agora;

    // Verifica duplicidade imediata na lista já bipada
    const jaExiste = itensLote.some(
      (i) =>
        String(i.codigoPatrimonio || "").toUpperCase() === codigo.toUpperCase()
    );
    if (jaExiste) {
      await dispararHapticoAviso();
      pulsarHud("aviso");
      mostrarToast(`${codigo} já foi bipado neste lote.`, "aviso");
      return;
    }

    emProcessamentoRef.current.add(codigo);
    setProcessandoCodigo(codigo);

    try {
      const { patrimonio, origemOffline } = await buscarPatrimonio(
        texto,
        codigo
      );

      const novoItem = {
        ...patrimonio,
        codigoPatrimonio: patrimonio?.codigoPatrimonio || codigo,
        origemOffline,
        bipadoEm: new Date().toISOString(),
      };

      let adicionado = false;
      setItensLote((prev) => {
        if (
          prev.some(
            (p) =>
              p.id === novoItem.id ||
              String(p.codigoPatrimonio).toUpperCase() ===
                String(novoItem.codigoPatrimonio).toUpperCase()
          )
        ) {
          return prev;
        }
        adicionado = true;
        return [novoItem, ...prev];
      });

      if (adicionado) {
        setUltimoItem(novoItem);
        await dispararHapticoSucesso();
        pulsarHud("sucesso");
      } else {
        await dispararHapticoAviso();
        pulsarHud("aviso");
      }
    } catch (error) {
      await dispararHapticoErro();
      pulsarHud("erro");
      const msg =
        error.response?.status === 404
          ? `Patrimônio ${codigo} não encontrado.`
          : isErroDeConexao(error)
          ? `Offline: ${codigo} não localizado no cache.`
          : `Falha ao consultar ${codigo}.`;
      mostrarToast(msg, "erro");
    } finally {
      emProcessamentoRef.current.delete(codigo);
      setProcessandoCodigo(null);
    }
  };

  const handleBarcodeScanned = ({ data }) => {
    if (!modoLote && scanned) return;
    if (modalLoteVisivel) return;

    const { texto, codigo } = normalizarCodigo(data);
    if (!codigo) {
      dispararHapticoErro();
      pulsarHud("erro");
      mostrarToast("QR Code inválido.", "aviso");
      return;
    }

    if (modoLote) {
      processarLeituraLote(texto, codigo);
    } else {
      processarLeituraUnica(texto, codigo);
    }
  };

  const alternarModo = async (novoModoLote) => {
    if (novoModoLote === modoLote) return;
    await dispararHapticoImpactoLeve();
    setScanned(false);
    setModoLote(novoModoLote);
    if (novoModoLote) {
      mostrarToast(
        "Modo Lote Contínuo ativado — bipe vários itens em sequência!",
        "info"
      );
    }
  };

  const removerItemLote = async (idOuCodigo) => {
    await dispararHapticoImpactoLeve();
    setItensLote((prev) =>
      prev.filter(
        (i) => i.id !== idOuCodigo && i.codigoPatrimonio !== idOuCodigo
      )
    );
  };

  const limparLote = async () => {
    await dispararHapticoImpactoLeve();
    setItensLote([]);
    setUltimoItem(null);
    ultimasLeiturasRef.current = {};
  };

  const transferirLote = async () => {
    const validos = itensLote.filter((p) => p?.id);
    if (validos.length === 0) {
      mostrarToast("Nenhum patrimônio válido para transferência.", "aviso");
      return;
    }
    await dispararHapticoImpactoLeve();
    setModalLoteVisivel(false);
    navigation.navigate("Movimentacao", {
      material: validos[0]?.material || {
        nome: `Lote (${validos.length} itens)`,
      },
      patrimonios: validos,
    });
  };

  // Agrupamento para conferência de sala no modal de resumo
  const resumoPorLocal = itensLote.reduce((acc, item) => {
    const nomeLocal =
      item.local?.nome || item.material?.local?.nome || "Sem local definido";
    if (!acc[nomeLocal]) acc[nomeLocal] = [];
    acc[nomeLocal].push(item);
    return acc;
  }, {});

  const corBordaHud =
    hudStatus === "sucesso"
      ? IFPE.green
      : hudStatus === "aviso"
      ? "#F59E0B"
      : hudStatus === "erro"
      ? IFPE.red
      : IFPE.greenLight;

  if (!permission) {
    return (
      <LiquidBackdrop variant="dark">
        <View style={styles.center}>
          <ActivityIndicator color={IFPE.greenLight} size="large" />
        </View>
      </LiquidBackdrop>
    );
  }

  if (!permission.granted) {
    return (
      <LiquidBackdrop variant="dark">
        <StatusBar
          barStyle="light-content"
          backgroundColor={IFPE.greenObsidian}
        />
        <Toast
          visivel={toast.visivel}
          tipo={toast.tipo}
          mensagem={toast.mensagem}
          onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
        />

        <View style={styles.permissionContainer}>
          <IfpeLogo
            variant="vertical"
            theme="dark"
            moduleSize={9}
            subtitle="Leitor Patrimonial"
            glassBadge
            style={{ marginBottom: 24 }}
          />

          <GlassCard variant="dark" style={styles.permissionCard}>
            <View style={styles.permissionIconCircle}>
              <Ionicons name="camera" size={36} color={IFPE.greenLight} />
            </View>

            <Text style={styles.permissionTitle}>Acesso à Câmera</Text>
            <Text style={styles.permissionText}>
              Precisamos da sua permissão para ler o QR Code ou código de barras
              dos bens patrimoniais do IFPE.
            </Text>

            <GlassButton
              title="Permitir Acesso"
              iconLeft="shield-checkmark-outline"
              onPress={requestPermission}
              style={{ width: "100%", marginBottom: 10 }}
            />

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => navigation.goBack()}
              activeOpacity={0.75}
            >
              <Text style={styles.secondaryButtonText}>Voltar</Text>
            </TouchableOpacity>
          </GlassCard>
        </View>
      </LiquidBackdrop>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={IFPE.black} />
      <Toast
        visivel={toast.visivel}
        tipo={toast.tipo}
        mensagem={toast.mensagem}
        onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
      />

      <CameraView
        style={styles.camera}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ["qr", "code128", "ean13"] }}
        onBarcodeScanned={
          (!modoLote && scanned) || modalLoteVisivel
            ? undefined
            : handleBarcodeScanned
        }
      />

      {/* Top Bar Liquid Glass */}
      <View style={styles.topControls}>
        <TouchableOpacity
          style={styles.iconCircleBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={22} color={IFPE.white} />
        </TouchableOpacity>

        {/* Seletor de Modo: Único vs Lote Contínuo */}
        <View style={styles.modeSwitchContainer}>
          <TouchableOpacity
            style={[styles.modeBtn, !modoLote && styles.modeBtnAtivo]}
            onPress={() => alternarModo(false)}
            activeOpacity={0.8}
          >
            <Ionicons
              name="scan-outline"
              size={14}
              color={!modoLote ? IFPE.white : "rgba(255,255,255,0.65)"}
            />
            <Text
              style={[styles.modeBtnText, !modoLote && styles.modeBtnTextAtivo]}
            >
              Único
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.modeBtn, modoLote && styles.modeBtnAtivo]}
            onPress={() => alternarModo(true)}
            activeOpacity={0.8}
          >
            <Ionicons
              name="layers-outline"
              size={14}
              color={modoLote ? IFPE.white : "rgba(255,255,255,0.65)"}
            />
            <Text
              style={[styles.modeBtnText, modoLote && styles.modeBtnTextAtivo]}
            >
              Lote Contínuo
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[styles.iconCircleBtn, torch && styles.iconCircleBtnActive]}
          onPress={() => {
            dispararHapticoImpactoLeve();
            setTorch((t) => !t);
          }}
          activeOpacity={0.8}
        >
          <Ionicons
            name={torch ? "flash" : "flash-off"}
            size={20}
            color={torch ? "#FBBF24" : IFPE.white}
          />
        </TouchableOpacity>
      </View>

      {/* Overlay com Visor HUD IFPE */}
      <View style={styles.overlay} pointerEvents="box-none">
        <View style={styles.targetFrame} pointerEvents="none">
          <View
            style={[
              styles.corner,
              styles.cornerTL,
              { borderColor: corBordaHud },
            ]}
          />
          <View
            style={[
              styles.corner,
              styles.cornerTR,
              { borderColor: corBordaHud },
            ]}
          />
          <View
            style={[
              styles.corner,
              styles.cornerBL,
              { borderColor: corBordaHud },
            ]}
          />
          <View
            style={[
              styles.corner,
              styles.cornerBR,
              { borderColor: corBordaHud },
            ]}
          />

          <View style={[styles.crosshairH, { backgroundColor: corBordaHud }]} />
          <View style={[styles.crosshairV, { backgroundColor: corBordaHud }]} />

          {processandoCodigo && (
            <View style={styles.scanningBadge}>
              <ActivityIndicator size="small" color={IFPE.greenLight} />
              <Text style={styles.scanningBadgeText}>{processandoCodigo}</Text>
            </View>
          )}
        </View>

        {!modoLote ? (
          <View style={styles.hintContainer}>
            <Text style={styles.title}>Posicione o QR Code</Text>
            <Text style={styles.subtitle}>
              Aponte para a etiqueta patrimonial do IFPE para abrir a ficha do
              bem instantaneamente.
            </Text>
          </View>
        ) : (
          <View style={styles.hintContainer}>
            <View style={styles.hapticPill}>
              <Ionicons name="radio-outline" size={13} color={IFPE.greenLight} />
              <Text style={styles.hapticPillText}>
                Leitura contínua + feedback háptico ativos
              </Text>
            </View>
            {ultimoItem ? (
              <Text style={styles.ultimoItemTexto} numberOfLines={1}>
                ✓ {ultimoItem.codigoPatrimonio} •{" "}
                {ultimoItem.material?.nome || "Patrimônio"}
              </Text>
            ) : (
              <Text style={styles.subtitle}>
                Bipe múltiplos bens em sequência sem fechar a câmera.
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Barra Inferior do Modo Lote Contínuo */}
      {modoLote && (
        <View style={styles.batchBar}>
          <TouchableOpacity
            style={styles.batchInfoBtn}
            onPress={() => {
              dispararHapticoImpactoLeve();
              setModalLoteVisivel(true);
            }}
            activeOpacity={0.85}
          >
            <View style={styles.batchCountCircle}>
              <Text style={styles.batchCountText}>{itensLote.length}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.batchBarTitle}>
                {itensLote.length === 0
                  ? "Nenhum bem bipado"
                  : itensLote.length === 1
                  ? "1 bem capturado no lote"
                  : `${itensLote.length} bens capturados no lote`}
              </Text>
              <Text style={styles.batchBarSub}>
                Toque para conferir sala ou transferir em lote
              </Text>
            </View>
            <Ionicons
              name="chevron-up"
              size={20}
              color="rgba(255,255,255,0.72)"
            />
          </TouchableOpacity>

          {itensLote.length > 0 && (
            <TouchableOpacity
              style={styles.batchTransferBtn}
              onPress={transferirLote}
              activeOpacity={0.85}
            >
              <Ionicons name="swap-horizontal" size={20} color={IFPE.white} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Modal de Lista e Resumo de Conferência do Lote */}
      <Modal
        visible={modalLoteVisivel}
        transparent
        animationType="slide"
        onRequestClose={() => setModalLoteVisivel(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />

            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitulo}>
                  Inventário em Lote ({itensLote.length})
                </Text>
                <Text style={styles.modalSub}>
                  Bens escaneados nesta sessão contínua
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setModalLoteVisivel(false)}
                style={styles.modalCloseIconBtn}
              >
                <Ionicons name="close" size={22} color={IFPE.inkMuted} />
              </TouchableOpacity>
            </View>

            {/* Abas do Modal */}
            <View style={styles.modalTabs}>
              <TouchableOpacity
                style={[
                  styles.modalTabBtn,
                  abaModal === "itens" && styles.modalTabBtnAtivo,
                ]}
                onPress={() => setAbaModal("itens")}
              >
                <Text
                  style={[
                    styles.modalTabText,
                    abaModal === "itens" && styles.modalTabTextAtivo,
                  ]}
                >
                  Itens ({itensLote.length})
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.modalTabBtn,
                  abaModal === "resumo" && styles.modalTabBtnAtivo,
                ]}
                onPress={() => setAbaModal("resumo")}
              >
                <Text
                  style={[
                    styles.modalTabText,
                    abaModal === "resumo" && styles.modalTabTextAtivo,
                  ]}
                >
                  Por Local ({Object.keys(resumoPorLocal).length})
                </Text>
              </TouchableOpacity>
            </View>

            {abaModal === "itens" ? (
              <FlatList
                data={itensLote}
                keyExtractor={(item) =>
                  String(item.id || item.codigoPatrimonio)
                }
                style={{ maxHeight: 330 }}
                ListEmptyComponent={
                  <View style={styles.modalVazioBox}>
                    <Ionicons
                      name="qr-code-outline"
                      size={38}
                      color={IFPE.inkSubtle}
                    />
                    <Text style={styles.modalVazioTexto}>
                      Aponte a câmera para começar a montar o lote.
                    </Text>
                  </View>
                }
                renderItem={({ item }) => (
                  <View style={styles.loteItemCard}>
                    <TouchableOpacity
                      style={{ flex: 1 }}
                      onPress={() => {
                        if (item.material?.id) {
                          setModalLoteVisivel(false);
                          navigation.navigate("DetalhesMaterial", {
                            materialId: item.material.id,
                            material: item.material,
                          });
                        }
                      }}
                    >
                      <View style={styles.loteItemTop}>
                        <Text style={styles.loteItemCodigo}>
                          {item.codigoPatrimonio}
                        </Text>
                        {item.origemOffline && (
                          <View style={styles.offlineTag}>
                            <Ionicons
                              name="cloud-offline-outline"
                              size={11}
                              color={IFPE.amber}
                            />
                            <Text style={styles.offlineTagText}>Cache</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.loteItemNome} numberOfLines={1}>
                        {item.material?.nome || "Material associado"}
                      </Text>
                      <Text style={styles.loteItemLocal} numberOfLines={1}>
                        <Ionicons
                          name="location-outline"
                          size={11}
                          color={IFPE.inkMuted}
                        />{" "}
                        {item.local?.nome ||
                          item.material?.local?.nome ||
                          "Local não definido"}
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.loteItemRemoverBtn}
                      onPress={() =>
                        removerItemLote(item.id || item.codigoPatrimonio)
                      }
                    >
                      <Ionicons
                        name="trash-outline"
                        size={17}
                        color={IFPE.red}
                      />
                    </TouchableOpacity>
                  </View>
                )}
              />
            ) : (
              <ScrollView style={{ maxHeight: 330 }}>
                {Object.keys(resumoPorLocal).length === 0 ? (
                  <View style={styles.modalVazioBox}>
                    <Text style={styles.modalVazioTexto}>
                      Nenhum item conferido ainda.
                    </Text>
                  </View>
                ) : (
                  Object.entries(resumoPorLocal).map(([localNome, lista]) => (
                    <View key={localNome} style={styles.resumoGrupoCard}>
                      <View style={styles.resumoGrupoHeader}>
                        <View
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 6,
                            flex: 1,
                          }}
                        >
                          <Ionicons
                            name="location"
                            size={15}
                            color={IFPE.green}
                          />
                          <Text
                            style={styles.resumoGrupoTitulo}
                            numberOfLines={1}
                          >
                            {localNome}
                          </Text>
                        </View>
                        <View style={styles.resumoGrupoBadge}>
                          <Text style={styles.resumoGrupoBadgeText}>
                            {lista.length} {lista.length === 1 ? "bem" : "bens"}
                          </Text>
                        </View>
                      </View>
                      <Text style={styles.resumoCodigos}>
                        {lista.map((i) => i.codigoPatrimonio).join(" • ")}
                      </Text>
                    </View>
                  ))
                )}
              </ScrollView>
            )}

            <View style={styles.modalFooterAcoes}>
              {itensLote.length > 0 && (
                <TouchableOpacity
                  style={styles.btnLimparLote}
                  onPress={limparLote}
                  activeOpacity={0.8}
                >
                  <Ionicons name="trash-outline" size={16} color={IFPE.red} />
                  <Text style={styles.btnLimparLoteText}>Limpar</Text>
                </TouchableOpacity>
              )}

              <GlassButton
                title={`Transferir Lote (${itensLote.length})`}
                iconLeft="swap-horizontal"
                disabled={itensLote.length === 0}
                onPress={transferirLote}
                style={{ flex: 1, height: 48 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: IFPE.black },
  camera: { flex: 1 },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  // Permissão Liquid Glass Dark
  permissionContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  permissionCard: {
    width: "100%",
    maxWidth: 340,
    alignItems: "center",
  },
  permissionIconCircle: {
    width: 74,
    height: 74,
    borderRadius: 24,
    backgroundColor: "rgba(47, 158, 65, 0.18)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 1.5,
    borderColor: "rgba(59, 181, 79, 0.42)",
    alignSelf: "center",
  },
  permissionTitle: {
    fontSize: 21,
    fontWeight: "900",
    color: IFPE.white,
    marginBottom: 8,
    textAlign: "center",
  },
  permissionText: {
    fontSize: 13.5,
    color: "rgba(255, 255, 255, 0.78)",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 22,
  },
  secondaryButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignSelf: "center",
  },
  secondaryButtonText: {
    color: "rgba(255, 255, 255, 0.78)",
    fontSize: 14,
    fontWeight: "700",
  },

  // Controles Superiores
  topControls: {
    position: "absolute",
    top: 44,
    left: 14,
    right: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    zIndex: 10,
  },
  iconCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(6, 21, 9, 0.78)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.22)",
  },
  iconCircleBtnActive: {
    backgroundColor: "rgba(251, 191, 36, 0.24)",
    borderColor: "#FBBF24",
  },
  modeSwitchContainer: {
    flexDirection: "row",
    backgroundColor: "rgba(6, 21, 9, 0.82)",
    borderRadius: 24,
    padding: 4,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.20)",
  },
  modeBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
  },
  modeBtnAtivo: {
    backgroundColor: IFPE.green,
  },
  modeBtnText: {
    color: "rgba(255, 255, 255, 0.70)",
    fontSize: 12,
    fontWeight: "700",
  },
  modeBtnTextAtivo: {
    color: IFPE.white,
    fontWeight: "800",
  },

  // Overlay e HUD
  overlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "rgba(0, 0, 0, 0.28)",
  },
  targetFrame: {
    width: 242,
    height: 242,
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 24,
  },
  corner: {
    position: "absolute",
    width: 30,
    height: 30,
    borderColor: IFPE.greenLight,
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 4,
    borderLeftWidth: 4,
    borderTopLeftRadius: 14,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 4,
    borderRightWidth: 4,
    borderTopRightRadius: 14,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 4,
    borderLeftWidth: 4,
    borderBottomLeftRadius: 14,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 4,
    borderRightWidth: 4,
    borderBottomRightRadius: 14,
  },
  crosshairH: {
    position: "absolute",
    width: 22,
    height: 1.5,
    opacity: 0.65,
  },
  crosshairV: {
    position: "absolute",
    height: 22,
    width: 1.5,
    opacity: 0.65,
  },
  scanningBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(6, 21, 9, 0.88)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(47, 158, 65, 0.55)",
  },
  scanningBadgeText: {
    color: IFPE.white,
    fontSize: 12.5,
    fontWeight: "800",
  },
  hintContainer: {
    alignItems: "center",
    backgroundColor: "rgba(6, 21, 9, 0.82)",
    paddingVertical: 13,
    paddingHorizontal: 18,
    borderRadius: 18,
    maxWidth: 320,
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.18)",
  },
  hapticPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 4,
  },
  hapticPillText: {
    color: IFPE.greenLight,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  ultimoItemTexto: {
    color: "#86EFAC",
    fontSize: 13.5,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 2,
  },
  title: {
    color: IFPE.white,
    fontSize: 16,
    fontWeight: "900",
    textAlign: "center",
  },
  subtitle: {
    color: "rgba(255, 255, 255, 0.78)",
    fontSize: 12.5,
    textAlign: "center",
    marginTop: 4,
    lineHeight: 18,
  },

  // Barra de Lote Inferior
  batchBar: {
    position: "absolute",
    bottom: 24,
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    zIndex: 20,
  },
  batchInfoBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "rgba(6, 21, 9, 0.88)",
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderWidth: 1.5,
    borderColor: "rgba(47, 158, 65, 0.55)",
  },
  batchCountCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: IFPE.green,
    justifyContent: "center",
    alignItems: "center",
  },
  batchCountText: {
    color: IFPE.white,
    fontSize: 15,
    fontWeight: "900",
  },
  batchBarTitle: {
    color: IFPE.white,
    fontSize: 13.5,
    fontWeight: "800",
  },
  batchBarSub: {
    color: "rgba(255, 255, 255, 0.68)",
    fontSize: 11,
    marginTop: 1,
  },
  batchTransferBtn: {
    width: 58,
    height: 58,
    borderRadius: 20,
    backgroundColor: IFPE.green,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: IFPE.greenLight,
    ...GREEN_GLOW_SHADOW,
  },

  // Modal de Lote
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(6, 21, 9, 0.65)",
  },
  modalCard: {
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1.5,
    borderColor: IFPE.glassRimLight,
    padding: 20,
    paddingBottom: 28,
    maxHeight: "82%",
  },
  modalHandle: {
    width: 38,
    height: 4,
    backgroundColor: IFPE.greenBorder,
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 14,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  modalTitulo: {
    fontSize: 18,
    fontWeight: "900",
    color: IFPE.black,
  },
  modalSub: {
    fontSize: 12.5,
    color: IFPE.inkMuted,
    marginTop: 2,
  },
  modalCloseIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: IFPE.canvasLight,
    justifyContent: "center",
    alignItems: "center",
  },
  modalTabs: {
    flexDirection: "row",
    backgroundColor: IFPE.canvasLightAlt,
    borderRadius: 14,
    padding: 4,
    marginBottom: 14,
  },
  modalTabBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    alignItems: "center",
  },
  modalTabBtnAtivo: {
    backgroundColor: IFPE.white,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
  },
  modalTabText: {
    fontSize: 13,
    fontWeight: "700",
    color: IFPE.inkMuted,
  },
  modalTabTextAtivo: {
    color: IFPE.green,
    fontWeight: "800",
  },
  modalVazioBox: {
    alignItems: "center",
    paddingVertical: 32,
    gap: 8,
  },
  modalVazioTexto: {
    color: IFPE.inkSubtle,
    fontSize: 13.5,
    textAlign: "center",
  },
  loteItemCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: IFPE.surfaceSubtle,
    borderRadius: 16,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    gap: 10,
  },
  loteItemTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  loteItemCodigo: {
    fontSize: 13,
    fontWeight: "900",
    color: IFPE.green,
  },
  offlineTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: IFPE.amberSoft,
    borderWidth: 1,
    borderColor: IFPE.amberBorder,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  offlineTagText: {
    fontSize: 10,
    fontWeight: "800",
    color: IFPE.amber,
  },
  loteItemNome: {
    fontSize: 14,
    fontWeight: "800",
    color: IFPE.black,
    marginTop: 2,
  },
  loteItemLocal: {
    fontSize: 12,
    color: IFPE.inkMuted,
    marginTop: 2,
  },
  loteItemRemoverBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: IFPE.redSoft,
    borderWidth: 1,
    borderColor: IFPE.redBorder,
    justifyContent: "center",
    alignItems: "center",
  },
  resumoGrupoCard: {
    backgroundColor: IFPE.surfaceSubtle,
    borderRadius: 16,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
  },
  resumoGrupoHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  resumoGrupoTitulo: {
    fontSize: 14,
    fontWeight: "800",
    color: IFPE.black,
  },
  resumoGrupoBadge: {
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  resumoGrupoBadgeText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: IFPE.green,
  },
  resumoCodigos: {
    fontSize: 12,
    color: IFPE.inkMuted,
    lineHeight: 18,
  },
  modalFooterAcoes: {
    flexDirection: "row",
    gap: 10,
    marginTop: 14,
  },
  btnLimparLote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: IFPE.redSoft,
    borderWidth: 1.5,
    borderColor: IFPE.redBorder,
    borderRadius: 16,
    height: 48,
    paddingHorizontal: 14,
  },
  btnLimparLoteText: {
    color: IFPE.red,
    fontWeight: "800",
    fontSize: 13.5,
  },
});
