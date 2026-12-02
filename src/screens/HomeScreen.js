import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useRef,
  useCallback,
} from "react";
import {
  View,
  Text,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
  Image,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  RefreshControl,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";
import NotificationBell from "../components/NotificationBell";
import OfflineBanner from "../components/OfflineBanner";
import LiquidBackdrop from "../components/LiquidBackdrop";
import GlassCard from "../components/GlassCard";
import GlassButton from "../components/GlassButton";
import { IFPE } from "../theme/theme";
import { formatarMoedaExibicao } from "../utils/masks";
import {
  CACHE_KEYS,
  salvarCache,
  lerCache,
  atualizarIndicePatrimoniosDeMateriais,
  filtrarMateriaisLocalmente,
  isErroDeConexao,
} from "../services/cacheService";

export default function HomeScreen({ navigation }) {
  const [materiais, setMateriais] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busca, setBusca] = useState("");
  const debounceRef = useRef(null);

  const [categorias, setCategorias] = useState([]);
  const [locais, setLocais] = useState([]);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState(null);
  const [localSelecionado, setLocalSelecionado] = useState(null);
  const [modalFiltro, setModalFiltro] = useState(false);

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

  const { usuario } = useAuth();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <View style={styles.headerRightContainer}>
          {usuario?.role === "ROLE_ADM" && (
            <TouchableOpacity
              onPress={() => navigation.navigate("CadastroMaterial")}
              style={styles.headerBtn}
              accessibilityLabel="Novo Material"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="add" size={22} color={IFPE.white} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => navigation.navigate("QrCodeScanner")}
            style={styles.headerBtn}
            accessibilityLabel="Ler QR Code"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="qr-code-outline" size={18} color={IFPE.white} />
          </TouchableOpacity>
          <NotificationBell />
        </View>
      ),
    });
  }, [navigation, usuario]);

  useEffect(() => {
    carregarFiltros();
  }, []);

  const carregarFiltros = async () => {
    try {
      const [resCat, resLoc] = await Promise.all([
        api.get("/categoria"),
        api.get("/local"),
      ]);
      const listaCat = resCat.data || [];
      const listaLoc = resLoc.data || [];
      setCategorias(listaCat);
      setLocais(listaLoc);
      await Promise.all([
        salvarCache(CACHE_KEYS.CATEGORIAS, listaCat),
        salvarCache(CACHE_KEYS.LOCAIS, listaLoc),
      ]);
    } catch {
      const [cacheCat, cacheLoc] = await Promise.all([
        lerCache(CACHE_KEYS.CATEGORIAS),
        lerCache(CACHE_KEYS.LOCAIS),
      ]);
      if (cacheCat?.data) setCategorias(cacheCat.data);
      if (cacheLoc?.data) setLocais(cacheLoc.data);
    }
  };

  const carregarMateriais = useCallback(
    async (nome = "", idCategoria = null, idLocal = null) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (nome) params.append("nome", nome);
        if (idCategoria) params.append("idCategoria", idCategoria);
        if (idLocal) params.append("idLocal", idLocal);

        const query = params.toString();
        const response = query
          ? await api.post(`/material/filtrar?${query}`)
          : await api.get("/material");

        const lista = response.data || [];
        setMateriais(lista);
        setModoOffline(false);

        if (!query) {
          await salvarCache(CACHE_KEYS.MATERIAIS, lista);
          await atualizarIndicePatrimoniosDeMateriais(lista);
        }
      } catch (error) {
        if (isErroDeConexao(error)) {
          const cache = await lerCache(CACHE_KEYS.MATERIAIS);
          if (cache?.data) {
            const filtrados = filtrarMateriaisLocalmente(
              cache.data,
              nome,
              idCategoria,
              idLocal
            );
            setMateriais(filtrados);
            setModoOffline(true);
            setCacheUpdatedAt(cache.updatedAt);
          } else {
            mostrarToast(
              "Sem conexão com o servidor e nenhum inventário em cache local.",
              "erro"
            );
          }
        } else {
          mostrarToast(
            error.response?.data?.message ||
              "Não foi possível carregar os materiais.",
            "erro"
          );
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [mostrarToast]
  );

  useFocusEffect(
    useCallback(() => {
      carregarMateriais(busca, categoriaSelecionada?.id, localSelecionado?.id);
    }, [busca, categoriaSelecionada?.id, localSelecionado?.id, carregarMateriais])
  );

  const onRefresh = () => {
    setRefreshing(true);
    carregarFiltros();
    carregarMateriais(busca, categoriaSelecionada?.id, localSelecionado?.id);
  };

  const handleBusca = (texto) => {
    setBusca(texto);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      carregarMateriais(texto, categoriaSelecionada?.id, localSelecionado?.id);
    }, 350);
  };

  const selecionarCategoriaRapida = (cat) => {
    const nova = categoriaSelecionada?.id === cat?.id ? null : cat;
    setCategoriaSelecionada(nova);
    carregarMateriais(busca, nova?.id, localSelecionado?.id);
  };

  const aplicarFiltros = () => {
    setModalFiltro(false);
    carregarMateriais(busca, categoriaSelecionada?.id, localSelecionado?.id);
  };

  const limparFiltros = () => {
    setCategoriaSelecionada(null);
    setLocalSelecionado(null);
    setBusca("");
    setModalFiltro(false);
    carregarMateriais();
  };

  const filtrosAtivos = !!categoriaSelecionada || !!localSelecionado;

  const renderItem = ({ item }) => {
    const BASE_URL = api.defaults.baseURL.replace("/api", "");
    const uriImagem = item.imagem
      ? item.imagem.startsWith("http")
        ? item.imagem
        : `${BASE_URL}/imagens/${encodeURIComponent(item.imagem)}`
      : null;

    const valorFormatado = formatarMoedaExibicao(item.valor);

    return (
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={() =>
          navigation.navigate("DetalhesMaterial", { material: item })
        }
        style={{ marginBottom: 16 }}
      >
        <GlassCard noPadding style={styles.card}>
          <View style={styles.imagemContainer}>
            {uriImagem ? (
              <Image
                source={{ uri: uriImagem }}
                style={styles.imagem}
                resizeMode="cover"
              />
            ) : (
              <LinearGradient
                colors={["#EAF4EC", "#F6FAF7"]}
                style={styles.imagemPlaceholder}
              >
                <Ionicons name="cube-outline" size={38} color="rgba(47,158,65,0.4)" />
              </LinearGradient>
            )}

            <LinearGradient
              pointerEvents="none"
              colors={["transparent", "rgba(6, 21, 9, 0.35)"]}
              style={styles.imagemScrim}
            />

            <View style={styles.badgeQtdFlutuante}>
              <Ionicons name="layers-outline" size={12} color={IFPE.white} />
              <Text style={styles.badgeQtdTexto}>{item.quantidade} un.</Text>
            </View>
          </View>

          <View style={styles.cardContent}>
            <View style={styles.metaRow}>
              <View style={styles.categoriaPill}>
                <Text style={styles.categoriaPillTexto}>
                  {item.categoria?.nome || "Geral"}
                </Text>
              </View>
              {valorFormatado && (
                <Text style={styles.valorTexto}>{valorFormatado}</Text>
              )}
            </View>

            <Text style={styles.nomeText} numberOfLines={2}>
              {item.nome}
            </Text>

            <View style={styles.localRow}>
              <View style={styles.localInfo}>
                <Ionicons name="location" size={13} color={IFPE.green} />
                <Text style={styles.localText} numberOfLines={1}>
                  {item.local?.nome || "Local não definido"}
                </Text>
              </View>
              <View style={styles.chevronGlass}>
                <Ionicons name="chevron-forward" size={14} color={IFPE.green} />
              </View>
            </View>
          </View>
        </GlassCard>
      </TouchableOpacity>
    );
  };

  return (
    <LiquidBackdrop variant="light">
      <StatusBar barStyle="light-content" backgroundColor="#071A0C" />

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

      {/* Barra Liquid Glass de Busca e Chips */}
      <View style={styles.topoContainer}>
        <View style={styles.buscaRow}>
          <View style={styles.buscaInputWrapper}>
            <Ionicons
              name="search-outline"
              size={18}
              color={IFPE.green}
              style={{ marginRight: 8 }}
            />
            <TextInput
              style={styles.buscaInput}
              value={busca}
              onChangeText={handleBusca}
              placeholder="Buscar materiais, patrimônios..."
              placeholderTextColor="#7C8E82"
              clearButtonMode="while-editing"
              selectionColor={IFPE.green}
            />
            {busca.length > 0 && (
              <TouchableOpacity onPress={() => handleBusca("")}>
                <Ionicons name="close-circle" size={18} color="#8B9B90" />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            style={[styles.btnFiltro, filtrosAtivos && styles.btnFiltroAtivo]}
            onPress={() => setModalFiltro(true)}
            accessibilityLabel="Filtros avançados"
          >
            <Ionicons
              name="options-outline"
              size={18}
              color={filtrosAtivos ? IFPE.white : IFPE.ink}
            />
            {filtrosAtivos && <View style={styles.dotFiltro} />}
          </TouchableOpacity>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsScroll}
        >
          <TouchableOpacity
            style={[styles.chip, !categoriaSelecionada && styles.chipAtivo]}
            onPress={() => selecionarCategoriaRapida(null)}
          >
            <Text
              style={[
                styles.chipTexto,
                !categoriaSelecionada && styles.chipTextoAtivo,
              ]}
            >
              Todos
            </Text>
          </TouchableOpacity>

          {categorias.map((cat) => {
            const isAtivo = categoriaSelecionada?.id === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.chip, isAtivo && styles.chipAtivo]}
                onPress={() => selecionarCategoriaRapida(cat)}
              >
                <Text
                  style={[styles.chipTexto, isAtivo && styles.chipTextoAtivo]}
                >
                  {cat.nome}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {filtrosAtivos && (
        <View style={styles.bannerFiltroAtivo}>
          <Text style={styles.bannerFiltroTexto} numberOfLines={1}>
            Filtros:{" "}
            {[categoriaSelecionada?.nome, localSelecionado?.nome]
              .filter(Boolean)
              .join(" • ")}
          </Text>
          <TouchableOpacity onPress={limparFiltros}>
            <Text style={styles.bannerLimparTexto}>Limpar</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={IFPE.green} />
          <Text style={styles.loadingText}>Carregando inventário...</Text>
        </View>
      ) : (
        <FlatList
          data={materiais}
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
          ListHeaderComponent={
            materiais.length > 0 ? (
              <View style={styles.headerLista}>
                <Text style={styles.totalItensTexto}>
                  {materiais.length}{" "}
                  {materiais.length === 1
                    ? "material no inventário"
                    : "materiais no inventário"}
                </Text>
                <TouchableOpacity
                  style={styles.quickScanChip}
                  onPress={() =>
                    navigation.navigate("QrCodeScanner", { modoLote: true })
                  }
                >
                  <Ionicons name="layers-outline" size={13} color={IFPE.green} />
                  <Text style={styles.quickScanText}>Scanner em Lote</Text>
                </TouchableOpacity>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.vazioContainer}>
              <View style={styles.vazioIconeCircle}>
                <Ionicons name="cube-outline" size={44} color={IFPE.green} />
              </View>
              <Text style={styles.vazioTitulo}>Nenhum material encontrado</Text>
              <Text style={styles.vazioSub}>
                {busca || filtrosAtivos
                  ? "Tente ajustar os termos de pesquisa ou remover os filtros."
                  : "Nenhum item cadastrado no sistema ainda."}
              </Text>
              {(busca || filtrosAtivos) && (
                <TouchableOpacity
                  style={styles.btnLimparVazio}
                  onPress={limparFiltros}
                >
                  <Text style={styles.btnLimparVazioTexto}>Limpar busca</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}

      {/* Modal de Filtros Liquid Glass */}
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
              <Text style={styles.modalTitulo}>Filtros de Inventário</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setModalFiltro(false)}
              >
                <Ionicons name="close" size={20} color={IFPE.inkMuted} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalSecaoTitulo}>Categoria</Text>
              <View style={styles.modalChipsContainer}>
                {categorias.map((cat) => {
                  const sel = categoriaSelecionada?.id === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      style={[
                        styles.modalChip,
                        sel && styles.modalChipSelecionado,
                      ]}
                      onPress={() =>
                        setCategoriaSelecionada(sel ? null : cat)
                      }
                    >
                      <Text
                        style={[
                          styles.modalChipTexto,
                          sel && styles.modalChipTextoSelecionado,
                        ]}
                      >
                        {cat.nome}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.modalSecaoTitulo}>
                Local de Armazenamento
              </Text>
              <View style={styles.modalChipsContainer}>
                {locais.map((loc) => {
                  const sel = localSelecionado?.id === loc.id;
                  return (
                    <TouchableOpacity
                      key={loc.id}
                      style={[
                        styles.modalChip,
                        sel && styles.modalChipSelecionado,
                      ]}
                      onPress={() => setLocalSelecionado(sel ? null : loc)}
                    >
                      <Text
                        style={[
                          styles.modalChipTexto,
                          sel && styles.modalChipTextoSelecionado,
                        ]}
                      >
                        {loc.nome}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </ScrollView>

            <View style={styles.modalAcoes}>
              <TouchableOpacity
                style={styles.modalBtnLimpar}
                onPress={limparFiltros}
              >
                <Text style={styles.modalBtnLimparTexto}>Redefinir</Text>
              </TouchableOpacity>
              <View style={{ flex: 1.5 }}>
                <GlassButton
                  title="Aplicar Filtros"
                  onPress={aplicarFiltros}
                  style={{ height: 48 }}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </LiquidBackdrop>
  );
}

const styles = StyleSheet.create({
  headerRightContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 4,
    gap: 6,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    justifyContent: "center",
    alignItems: "center",
  },
  topoContainer: {
    backgroundColor: "rgba(255, 255, 255, 0.78)",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.9)",
    paddingTop: 12,
    paddingBottom: 10,
  },
  buscaRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    gap: 10,
  },
  buscaInputWrapper: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderRadius: 15,
    paddingHorizontal: 13,
    height: 44,
    borderWidth: 1,
    borderColor: IFPE.glassBorder,
  },
  buscaInput: {
    flex: 1,
    fontSize: 14,
    color: IFPE.black,
    height: "100%",
    paddingVertical: 0,
  },
  btnFiltro: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: "rgba(255, 255, 255, 0.9)",
    borderWidth: 1,
    borderColor: IFPE.glassBorder,
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  btnFiltroAtivo: {
    backgroundColor: IFPE.green,
    borderColor: IFPE.green,
  },
  dotFiltro: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: IFPE.red,
    borderWidth: 1.5,
    borderColor: IFPE.white,
  },
  chipsScroll: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 2,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.85)",
    borderWidth: 1,
    borderColor: IFPE.glassBorder,
  },
  chipAtivo: {
    backgroundColor: IFPE.green,
    borderColor: IFPE.green,
  },
  chipTexto: { fontSize: 12.5, color: IFPE.inkMuted, fontWeight: "700" },
  chipTextoAtivo: { color: IFPE.white, fontWeight: "800" },
  bannerFiltroAtivo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(47, 158, 65, 0.12)",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: IFPE.greenBorder,
  },
  bannerFiltroTexto: {
    fontSize: 12,
    color: IFPE.greenDark,
    fontWeight: "600",
    flex: 1,
  },
  bannerLimparTexto: {
    fontSize: 12,
    color: IFPE.red,
    fontWeight: "800",
    marginLeft: 8,
  },
  lista: { padding: 16, paddingBottom: 104 },
  headerLista: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  totalItensTexto: { fontSize: 12.5, fontWeight: "700", color: IFPE.inkMuted },
  quickScanChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255, 255, 255, 0.88)",
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  quickScanText: { fontSize: 11.5, fontWeight: "800", color: IFPE.green },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  loadingText: { fontSize: 14, color: IFPE.inkMuted, fontWeight: "600" },
  card: { borderRadius: 22 },
  imagemContainer: {
    width: "100%",
    height: 158,
    backgroundColor: "#EBF3ED",
    position: "relative",
  },
  imagem: { width: "100%", height: "100%" },
  imagemScrim: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 50,
  },
  imagemPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
  },
  badgeQtdFlutuante: {
    position: "absolute",
    top: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(6, 21, 9, 0.72)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.25)",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  badgeQtdTexto: { color: IFPE.white, fontSize: 11, fontWeight: "800" },
  cardContent: { padding: 15 },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  categoriaPill: {
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 8,
  },
  categoriaPillTexto: { fontSize: 11, fontWeight: "800", color: IFPE.green },
  valorTexto: { fontSize: 14, fontWeight: "800", color: IFPE.greenDark },
  nomeText: {
    fontSize: 16.5,
    fontWeight: "800",
    color: IFPE.black,
    lineHeight: 22,
    marginBottom: 10,
  },
  localRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "rgba(15, 23, 17, 0.06)",
    paddingTop: 10,
  },
  localInfo: { flexDirection: "row", alignItems: "center", gap: 5, flex: 1 },
  localText: { fontSize: 12.5, color: IFPE.inkMuted, fontWeight: "600", flex: 1 },
  chevronGlass: {
    width: 26,
    height: 26,
    borderRadius: 9,
    backgroundColor: IFPE.greenSoft,
    justifyContent: "center",
    alignItems: "center",
  },
  vazioContainer: {
    alignItems: "center",
    marginTop: 60,
    paddingHorizontal: 32,
  },
  vazioIconeCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    backgroundColor: "rgba(255, 255, 255, 0.86)",
    borderWidth: 1.5,
    borderColor: IFPE.greenBorder,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },
  vazioTitulo: {
    fontSize: 17,
    fontWeight: "800",
    color: IFPE.black,
    marginBottom: 6,
  },
  vazioSub: {
    fontSize: 13,
    color: IFPE.inkMuted,
    textAlign: "center",
    lineHeight: 18,
  },
  btnLimparVazio: {
    marginTop: 18,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  btnLimparVazioTexto: { color: IFPE.green, fontWeight: "800", fontSize: 14 },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(6, 21, 9, 0.52)",
    justifyContent: "flex-end",
  },
  modalCard: {
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: 34,
    maxHeight: "80%",
    borderTopWidth: 1.5,
    borderColor: IFPE.white,
  },
  modalHandle: {
    width: 38,
    height: 4,
    backgroundColor: "#CBD5CE",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  modalTitulo: { fontSize: 18, fontWeight: "900", color: IFPE.black },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: IFPE.surfaceSubtle,
    justifyContent: "center",
    alignItems: "center",
  },
  modalSecaoTitulo: {
    fontSize: 12,
    fontWeight: "800",
    color: IFPE.inkMuted,
    marginTop: 14,
    marginBottom: 10,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  modalChipsContainer: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  modalChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: IFPE.surfaceSubtle,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 17, 0.1)",
  },
  modalChipSelecionado: {
    backgroundColor: IFPE.greenSoft,
    borderColor: IFPE.green,
  },
  modalChipTexto: { fontSize: 13, color: IFPE.inkMuted, fontWeight: "600" },
  modalChipTextoSelecionado: { color: IFPE.green, fontWeight: "800" },
  modalAcoes: { flexDirection: "row", gap: 12, marginTop: 22, alignItems: "center" },
  modalBtnLimpar: {
    flex: 1,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: IFPE.surfaceSubtle,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 17, 0.08)",
    borderRadius: 15,
  },
  modalBtnLimparTexto: { color: IFPE.inkMuted, fontWeight: "700", fontSize: 14.5 },
});
