import React, { useState, useCallback, useEffect } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Modal,
  TextInput,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import api from "../services/api";
import Toast from "../components/Toast";
import OfflineBanner from "../components/OfflineBanner";
import LiquidBackdrop from "../components/LiquidBackdrop";
import GlassCard from "../components/GlassCard";
import GlassButton from "../components/GlassButton";
import { IFPE } from "../theme/theme";
import { formatarDataHora } from "../utils/masks";
import {
  CACHE_KEYS,
  salvarCache,
  lerCache,
  isErroDeConexao,
} from "../services/cacheService";

const ENTIDADES = [
  { id: null, label: "Todas" },
  { id: "MATERIAL", label: "Material" },
  { id: "PATRIMONIO", label: "Patrimônio" },
  { id: "MOVIMENTACAO", label: "Movimentação" },
  { id: "MANUTENCAO", label: "Manutenção" },
  { id: "CATEGORIA", label: "Categoria" },
  { id: "LOCAL", label: "Local" },
  { id: "USUARIO", label: "Usuário" },
  { id: "AUTENTICACAO", label: "Autenticação" },
];

const ACOES = [
  { id: null, label: "Todas as ações" },
  { id: "CRIACAO", label: "Criação" },
  { id: "ATUALIZACAO", label: "Atualização" },
  { id: "EXCLUSAO", label: "Exclusão" },
  { id: "SOLICITACAO", label: "Solicitação" },
  { id: "APROVACAO", label: "Aprovação" },
  { id: "REPROVACAO", label: "Reprovação" },
  { id: "CONCLUSAO", label: "Conclusão" },
  { id: "LOGIN_SUCESSO", label: "Login Sucesso" },
  { id: "LOGIN_FALHA", label: "Login Falha" },
  { id: "UPLOAD", label: "Upload" },
  { id: "REGENERACAO_QRCODE", label: "Regeneração QR" },
  { id: "DESATIVACAO", label: "Desativação" },
];

const PERIODOS = [
  { id: "todos", label: "Qualquer período", dias: null },
  { id: "24h", label: "Últimas 24h", dias: 1 },
  { id: "7d", label: "Últimos 7 dias", dias: 7 },
  { id: "30d", label: "Últimos 30 dias", dias: 30 },
];

function obterEstiloAcao(acao) {
  switch (acao) {
    case "CRIACAO":
    case "APROVACAO":
    case "CONCLUSAO":
    case "LOGIN_SUCESSO":
      return {
        bg: IFPE.greenSoft,
        cor: IFPE.green,
        borda: IFPE.greenBorder,
        icone: "checkmark-circle-outline",
      };
    case "ATUALIZACAO":
    case "LEITURA":
      return {
        bg: "rgba(11, 38, 17, 0.08)",
        cor: IFPE.greenDark,
        borda: "rgba(33, 118, 48, 0.28)",
        icone: "create-outline",
      };
    case "SOLICITACAO":
      return {
        bg: IFPE.amberSoft,
        cor: IFPE.amber,
        borda: IFPE.amberBorder,
        icone: "time-outline",
      };
    case "EXCLUSAO":
    case "REPROVACAO":
    case "LOGIN_FALHA":
    case "DESATIVACAO":
      return {
        bg: IFPE.redSoft,
        cor: IFPE.red,
        borda: IFPE.redBorder,
        icone: "alert-circle-outline",
      };
    case "UPLOAD":
    case "DOWNLOAD":
    case "REGENERACAO_QRCODE":
      return {
        bg: "rgba(0, 0, 0, 0.06)",
        cor: IFPE.black,
        borda: "rgba(0, 0, 0, 0.16)",
        icone: "qr-code-outline",
      };
    default:
      return {
        bg: "rgba(15, 23, 17, 0.06)",
        cor: IFPE.inkMuted,
        borda: IFPE.borderNeutral,
        icone: "document-text-outline",
      };
  }
}

function formatarIsoLocal(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
  );
}

function formatarValorDetalhe(val) {
  if (val === null || val === undefined) return "—";
  if (typeof val === "boolean") return val ? "Sim" : "Não";
  if (Array.isArray(val)) return val.join(", ") || "—";
  if (typeof val === "object") return JSON.stringify(val);
  return String(val);
}

export default function AuditoriaScreen({ route, navigation }) {
  const entidadeInicial = route?.params?.entidade || null;
  const registroIdInicial = route?.params?.registroId
    ? String(route.params.registroId)
    : "";
  const tituloContexto = route?.params?.titulo || null;

  const [registros, setRegistros] = useState([]);
  const [pagina, setPagina] = useState(0);
  const [totalElementos, setTotalElementos] = useState(0);
  const [temMais, setTemMais] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMais, setLoadingMais] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [entidadeFiltro, setEntidadeFiltro] = useState(entidadeInicial);
  const [acaoFiltro, setAcaoFiltro] = useState(null);
  const [periodoFiltro, setPeriodoFiltro] = useState("todos");
  const [registroIdFiltro, setRegistroIdFiltro] = useState(registroIdInicial);
  const [modalFiltro, setModalFiltro] = useState(false);
  const [expandidos, setExpandidos] = useState({});

  const [modoOffline, setModoOffline] = useState(false);
  const [cacheUpdatedAt, setCacheUpdatedAt] = useState(null);
  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });

  const mostrarToast = useCallback((mensagem, tipo = "erro") => {
    setToast({ visivel: true, tipo, mensagem });
  }, []);

  useEffect(() => {
    if (tituloContexto) {
      navigation.setOptions({ title: `Auditoria • ${tituloContexto}` });
    }
  }, [tituloContexto, navigation]);

  const carregarAuditoria = useCallback(
    async ({
      pageNumber = 0,
      acumular = false,
      entidade = entidadeFiltro,
      acao = acaoFiltro,
      periodo = periodoFiltro,
      registroId = registroIdFiltro,
    } = {}) => {
      if (acumular) {
        setLoadingMais(true);
      } else {
        setLoading(true);
      }

      try {
        const params = {
          page: pageNumber,
          size: 20,
        };

        if (entidade) params.entidade = entidade;
        if (acao) params.acao = acao;

        const regNum = String(registroId || "").replace(/\D/g, "");
        if (regNum) params.registroId = Number(regNum);

        const confPeriodo = PERIODOS.find((p) => p.id === periodo);
        if (confPeriodo?.dias) {
          const agora = new Date();
          const inicio = new Date(
            agora.getTime() - confPeriodo.dias * 24 * 60 * 60 * 1000
          );
          params.dataInicio = formatarIsoLocal(inicio);
          params.dataFim = formatarIsoLocal(agora);
        }

        const response = await api.get("/auditoria", { params });
        const pageData = response.data || {};
        const lista = Array.isArray(pageData.content)
          ? pageData.content
          : Array.isArray(pageData)
          ? pageData
          : [];

        setRegistros((prev) => (acumular ? [...prev, ...lista] : lista));
        setPagina(pageData.number ?? pageNumber);
        setTotalElementos(pageData.totalElements ?? lista.length);
        setTemMais(pageData.last === false);
        setModoOffline(false);

        if (
          pageNumber === 0 &&
          !entidade &&
          !acao &&
          !regNum &&
          periodo === "todos"
        ) {
          await salvarCache(CACHE_KEYS.AUDITORIA, {
            content: lista,
            totalElements: pageData.totalElements ?? lista.length,
          });
        }
      } catch (error) {
        if (error.response?.status === 403) {
          mostrarToast("Acesso à auditoria restrito a administradores.", "erro");
        } else if (isErroDeConexao(error)) {
          const cache = await lerCache(CACHE_KEYS.AUDITORIA);
          if (cache?.data) {
            let listaCache = cache.data.content || [];
            if (entidade) {
              listaCache = listaCache.filter(
                (r) => String(r.entidade || "").toUpperCase() === entidade
              );
            }
            if (acao) {
              listaCache = listaCache.filter((r) => r.acao === acao);
            }
            const regNum = String(registroId || "").replace(/\D/g, "");
            if (regNum) {
              listaCache = listaCache.filter(
                (r) => String(r.registroId) === regNum
              );
            }
            setRegistros(listaCache);
            setTotalElementos(listaCache.length);
            setTemMais(false);
            setModoOffline(true);
            setCacheUpdatedAt(cache.updatedAt);
          } else {
            mostrarToast("Sem conexão e sem registros em cache local.", "erro");
          }
        } else {
          mostrarToast(
            error.response?.data?.message || "Erro ao consultar auditoria.",
            "erro"
          );
        }
      } finally {
        setLoading(false);
        setLoadingMais(false);
        setRefreshing(false);
      }
    },
    [entidadeFiltro, acaoFiltro, periodoFiltro, registroIdFiltro, mostrarToast]
  );

  useFocusEffect(
    useCallback(() => {
      carregarAuditoria({ pageNumber: 0, acumular: false });
    }, [carregarAuditoria])
  );

  const onRefresh = () => {
    setRefreshing(true);
    carregarAuditoria({ pageNumber: 0, acumular: false });
  };

  const selecionarEntidade = (novaEntidade) => {
    const valor = entidadeFiltro === novaEntidade ? null : novaEntidade;
    setEntidadeFiltro(valor);
    carregarAuditoria({ pageNumber: 0, acumular: false, entidade: valor });
  };

  const aplicarFiltrosAvancados = () => {
    setModalFiltro(false);
    carregarAuditoria({ pageNumber: 0, acumular: false });
  };

  const limparFiltros = () => {
    setEntidadeFiltro(null);
    setAcaoFiltro(null);
    setPeriodoFiltro("todos");
    setRegistroIdFiltro("");
    setModalFiltro(false);
    carregarAuditoria({
      pageNumber: 0,
      acumular: false,
      entidade: null,
      acao: null,
      periodo: "todos",
      registroId: "",
    });
  };

  const filtrosAvancadosAtivos =
    !!acaoFiltro || periodoFiltro !== "todos" || !!registroIdFiltro.trim();

  const toggleExpandir = (id) => {
    setExpandidos((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const renderBlocoDados = (titulo, dados, cor) => {
    if (
      !dados ||
      typeof dados !== "object" ||
      Object.keys(dados).length === 0
    ) {
      return null;
    }
    return (
      <View style={[styles.diffBox, { borderLeftColor: cor }]}>
        <Text style={[styles.diffTitulo, { color: cor }]}>{titulo}</Text>
        {Object.entries(dados).map(([chave, val]) => (
          <View key={chave} style={styles.diffRow}>
            <Text style={styles.diffKey}>{chave}:</Text>
            <Text style={styles.diffVal}>{formatarValorDetalhe(val)}</Text>
          </View>
        ))}
      </View>
    );
  };

  const renderItem = ({ item }) => {
    const estilo = obterEstiloAcao(item.acao);
    const temDetalhes = !!(item.dadosAnteriores || item.dadosNovos);
    const aberto = !!expandidos[item.id];

    return (
      <GlassCard noPadding style={styles.card}>
        <TouchableOpacity
          style={styles.cardInner}
          activeOpacity={temDetalhes ? 0.85 : 1}
          onPress={() => temDetalhes && toggleExpandir(item.id)}
        >
          <View style={styles.cardTop}>
            <View
              style={[
                styles.acaoBadge,
                { backgroundColor: estilo.bg, borderColor: estilo.borda },
              ]}
            >
              <Ionicons name={estilo.icone} size={12} color={estilo.cor} />
              <Text style={[styles.acaoBadgeText, { color: estilo.cor }]}>
                {String(item.acao || "OUTRO").replace(/_/g, " ")}
              </Text>
            </View>

            <View style={styles.entidadePill}>
              <Text style={styles.entidadePillText}>
                {item.entidade}
                {item.registroId ? ` #${item.registroId}` : ""}
              </Text>
            </View>
          </View>

          <Text style={styles.descricao}>{item.descricao}</Text>

          <View style={styles.metaFooter}>
            <View style={styles.usuarioRow}>
              <View style={styles.avatarMini}>
                <Text style={styles.avatarMiniText}>
                  {(item.usuarioNome || "A").charAt(0).toUpperCase()}
                </Text>
              </View>
              <Text style={styles.usuarioTexto} numberOfLines={1}>
                {item.usuarioNome || "Sistema"}
              </Text>
              {item.usuarioTipo ? (
                <Text style={styles.usuarioTipoTag}>{item.usuarioTipo}</Text>
              ) : null}
            </View>

            <Text style={styles.dataHora}>
              {formatarDataHora(item.dataHora)}
            </Text>
          </View>

          {temDetalhes && (
            <View style={styles.expandToggleRow}>
              <Text style={styles.expandToggleText}>
                {aberto ? "Ocultar detalhes técnicos" : "Ver dados registrados"}
              </Text>
              <Ionicons
                name={aberto ? "chevron-up" : "chevron-down"}
                size={14}
                color={IFPE.green}
              />
            </View>
          )}

          {aberto && (
            <View style={styles.detalhesContainer}>
              {renderBlocoDados(
                "DADOS ANTERIORES",
                item.dadosAnteriores,
                IFPE.amber
              )}
              {renderBlocoDados("DADOS NOVOS", item.dadosNovos, IFPE.green)}
            </View>
          )}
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

      {/* Barra de Filtros Liquid Glass */}
      <View style={styles.topoContainer}>
        <View style={styles.topoRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.contadorTexto}>
              {totalElementos}{" "}
              {totalElementos === 1
                ? "registro de auditoria"
                : "registros de auditoria"}
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.btnFiltroAvancado,
              filtrosAvancadosAtivos && styles.btnFiltroAvancadoAtivo,
            ]}
            onPress={() => setModalFiltro(true)}
            activeOpacity={0.8}
          >
            <Ionicons
              name="options-outline"
              size={16}
              color={filtrosAvancadosAtivos ? IFPE.white : IFPE.green}
            />
            <Text
              style={[
                styles.btnFiltroAvancadoText,
                filtrosAvancadosAtivos && { color: IFPE.white },
              ]}
            >
              Filtros
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          {ENTIDADES.map((ent) => {
            const ativo = entidadeFiltro === ent.id;
            return (
              <TouchableOpacity
                key={String(ent.id || "todas")}
                style={[styles.chip, ativo && styles.chipAtivo]}
                onPress={() => selecionarEntidade(ent.id)}
                activeOpacity={0.8}
              >
                <Text style={[styles.chipTexto, ativo && styles.chipTextoAtivo]}>
                  {ent.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {filtrosAvancadosAtivos && (
        <View style={styles.bannerFiltro}>
          <Text style={styles.bannerFiltroText} numberOfLines={1}>
            {[
              acaoFiltro && `Ação: ${acaoFiltro}`,
              periodoFiltro !== "todos" &&
                PERIODOS.find((p) => p.id === periodoFiltro)?.label,
              registroIdFiltro && `ID #${registroIdFiltro}`,
            ]
              .filter(Boolean)
              .join(" • ")}
          </Text>
          <TouchableOpacity onPress={limparFiltros}>
            <Text style={styles.bannerLimpar}>Limpar</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading && !refreshing ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={IFPE.green} />
          <Text style={styles.loadingText}>
            Carregando trilha de auditoria...
          </Text>
        </View>
      ) : (
        <FlatList
          data={registros}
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
              <View style={styles.vazioIcone}>
                <Ionicons
                  name="shield-checkmark-outline"
                  size={40}
                  color={IFPE.green}
                />
              </View>
              <Text style={styles.vazioTitulo}>Nenhum registro encontrado</Text>
              <Text style={styles.vazioSub}>
                Não há eventos de auditoria correspondentes aos filtros
                aplicados.
              </Text>
            </GlassCard>
          }
          ListFooterComponent={
            temMais ? (
              <GlassButton
                variant="glass"
                title="Carregar mais registros"
                iconLeft="chevron-down"
                loading={loadingMais}
                onPress={() =>
                  carregarAuditoria({ pageNumber: pagina + 1, acumular: true })
                }
                style={{ marginTop: 4, height: 46 }}
                textStyle={{ fontSize: 13.5 }}
              />
            ) : null
          }
        />
      )}

      {/* Modal de Filtros Avançados */}
      <Modal
        visible={modalFiltro}
        transparent
        animationType="slide"
        onRequestClose={() => setModalFiltro(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitulo}>Filtrar Auditoria</Text>
              <TouchableOpacity onPress={() => setModalFiltro(false)}>
                <Ionicons name="close" size={24} color={IFPE.inkMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalSecao}>Período</Text>
              <View style={styles.modalChips}>
                {PERIODOS.map((p) => {
                  const sel = periodoFiltro === p.id;
                  return (
                    <TouchableOpacity
                      key={p.id}
                      style={[styles.modalChip, sel && styles.modalChipSel]}
                      onPress={() => setPeriodoFiltro(p.id)}
                    >
                      <Text
                        style={[
                          styles.modalChipText,
                          sel && styles.modalChipTextSel,
                        ]}
                      >
                        {p.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.modalSecao}>Tipo de Ação</Text>
              <View style={styles.modalChips}>
                {ACOES.map((a) => {
                  const sel = acaoFiltro === a.id;
                  return (
                    <TouchableOpacity
                      key={String(a.id || "todas")}
                      style={[styles.modalChip, sel && styles.modalChipSel]}
                      onPress={() => setAcaoFiltro(a.id)}
                    >
                      <Text
                        style={[
                          styles.modalChipText,
                          sel && styles.modalChipTextSel,
                        ]}
                      >
                        {a.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.modalSecao}>ID do Registro (opcional)</Text>
              <TextInput
                style={styles.inputRegistroId}
                value={registroIdFiltro}
                onChangeText={(t) => setRegistroIdFiltro(t.replace(/\D/g, ""))}
                placeholder="Ex: 12"
                placeholderTextColor={IFPE.inkSubtle}
                keyboardType="numeric"
                selectionColor={IFPE.green}
              />
            </ScrollView>

            <View style={styles.modalAcoes}>
              <TouchableOpacity
                style={styles.modalBtnLimpar}
                onPress={limparFiltros}
                activeOpacity={0.8}
              >
                <Text style={styles.modalBtnLimparText}>Limpar</Text>
              </TouchableOpacity>
              <GlassButton
                title="Aplicar Filtros"
                onPress={aplicarFiltrosAvancados}
                style={{ flex: 1.6, height: 48 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </LiquidBackdrop>
  );
}

const styles = StyleSheet.create({
  topoContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.78)",
    borderBottomWidth: 1,
    borderBottomColor: IFPE.glassBorder,
    paddingTop: 12,
    paddingBottom: 10,
  },
  topoRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  contadorTexto: {
    fontSize: 13,
    fontWeight: "800",
    color: IFPE.inkMuted,
  },
  btnFiltroAvancado: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
  },
  btnFiltroAvancadoAtivo: {
    backgroundColor: IFPE.green,
    borderColor: IFPE.green,
  },
  btnFiltroAvancadoText: {
    fontSize: 12.5,
    fontWeight: "800",
    color: IFPE.green,
  },
  chipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    borderWidth: 1,
    borderColor: IFPE.glassBorder,
  },
  chipAtivo: {
    backgroundColor: IFPE.green,
    borderColor: IFPE.green,
  },
  chipTexto: { fontSize: 12.5, fontWeight: "700", color: IFPE.inkMuted },
  chipTextoAtivo: { color: IFPE.white, fontWeight: "800" },
  bannerFiltro: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: IFPE.greenSoft,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: IFPE.greenBorder,
  },
  bannerFiltroText: {
    fontSize: 12,
    color: IFPE.greenDark,
    fontWeight: "700",
    flex: 1,
  },
  bannerLimpar: {
    fontSize: 12,
    color: IFPE.red,
    fontWeight: "800",
    marginLeft: 8,
  },
  center: { flex: 1, justifyContent: "center", alignItems: "center", gap: 10 },
  loadingText: { fontSize: 13.5, color: IFPE.inkMuted, fontWeight: "600" },
  lista: { padding: 16, paddingBottom: 108, gap: 12 },
  card: {
    borderRadius: 20,
  },
  cardInner: {
    padding: 15,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
    gap: 8,
  },
  acaoBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9,
    borderWidth: 1,
  },
  acaoBadgeText: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.3,
  },
  entidadePill: {
    backgroundColor: "rgba(15, 23, 17, 0.06)",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  entidadePillText: {
    fontSize: 11,
    fontWeight: "800",
    color: IFPE.ink,
  },
  descricao: {
    fontSize: 14,
    fontWeight: "700",
    color: IFPE.black,
    lineHeight: 20,
    marginBottom: 10,
  },
  metaFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: IFPE.borderNeutral,
    paddingTop: 8,
    gap: 8,
  },
  usuarioRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  avatarMini: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: IFPE.greenDeep,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarMiniText: { fontSize: 10.5, fontWeight: "800", color: IFPE.white },
  usuarioTexto: {
    fontSize: 12,
    fontWeight: "700",
    color: IFPE.ink,
    flexShrink: 1,
  },
  usuarioTipoTag: {
    fontSize: 9.5,
    fontWeight: "800",
    color: IFPE.green,
    backgroundColor: IFPE.greenSoft,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dataHora: { fontSize: 11, color: IFPE.inkSubtle, fontWeight: "600" },
  expandToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "flex-end",
    gap: 4,
    marginTop: 8,
  },
  expandToggleText: { fontSize: 11.5, fontWeight: "800", color: IFPE.green },
  detalhesContainer: { marginTop: 10, gap: 8 },
  diffBox: {
    backgroundColor: "rgba(246, 250, 247, 0.92)",
    borderRadius: 12,
    padding: 10,
    borderLeftWidth: 3,
  },
  diffTitulo: {
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
    marginBottom: 4,
  },
  diffRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginBottom: 2,
  },
  diffKey: { fontSize: 11.5, fontWeight: "700", color: IFPE.inkMuted },
  diffVal: { fontSize: 11.5, color: IFPE.black, flexShrink: 1 },
  vazio: {
    alignItems: "center",
    marginTop: 40,
    paddingVertical: 28,
  },
  vazioIcone: {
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
    marginBottom: 6,
  },
  vazioSub: {
    fontSize: 13,
    color: IFPE.inkMuted,
    textAlign: "center",
    lineHeight: 18,
  },

  // Modal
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
    paddingBottom: 32,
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
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  modalTitulo: { fontSize: 18, fontWeight: "900", color: IFPE.black },
  modalSecao: {
    fontSize: 11.5,
    fontWeight: "800",
    color: IFPE.green,
    marginTop: 14,
    marginBottom: 8,
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  modalChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  modalChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: IFPE.canvasLight,
    borderWidth: 1,
    borderColor: IFPE.borderNeutral,
  },
  modalChipSel: { backgroundColor: IFPE.greenSoft, borderColor: IFPE.green },
  modalChipText: { fontSize: 12.5, color: IFPE.inkMuted, fontWeight: "600" },
  modalChipTextSel: { color: IFPE.green, fontWeight: "800" },
  inputRegistroId: {
    backgroundColor: IFPE.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: IFPE.glassBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 46,
    fontSize: 14,
    color: IFPE.black,
    marginBottom: 12,
  },
  modalAcoes: { flexDirection: "row", gap: 12, marginTop: 18 },
  modalBtnLimpar: {
    flex: 1,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: IFPE.redSoft,
    borderWidth: 1.5,
    borderColor: IFPE.redBorder,
    borderRadius: 16,
  },
  modalBtnLimparText: { color: IFPE.red, fontWeight: "800", fontSize: 14 },
});
