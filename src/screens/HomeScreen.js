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
import { useFocusEffect } from "@react-navigation/native";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";
import NotificationBell from "../components/NotificationBell";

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

  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });

  const mostrarToast = useCallback((mensagem, tipo = "erro") => {
    setToast({ visivel: true, tipo, mensagem });
  }, []);

  const { logout, usuario } = useAuth();

  useLayoutEffect(() => {
    navigation.setOptions({
      headerTitleAlign: "left",
      headerRight: () => (
        <View style={styles.headerRightContainer}>
          {usuario?.role === "ROLE_ADM" && (
            <TouchableOpacity
              onPress={() => navigation.navigate("CadastroMaterial")}
              style={styles.headerBtn}
              accessibilityLabel="Novo Material"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="add" size={22} color="#ffffff" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => navigation.navigate("QrCodeScanner")}
            style={styles.headerBtn}
            accessibilityLabel="Ler QR Code"
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="qr-code-outline" size={19} color="#ffffff" />
          </TouchableOpacity>
          <NotificationBell />
        </View>
      ),
    });
  }, [navigation, usuario]);

  useEffect(() => {
    carregarFiltros();
    carregarMateriais();
  }, []);

  const carregarFiltros = async () => {
    try {
      const [resCat, resLoc] = await Promise.all([
        api.get("/categoria"),
        api.get("/local"),
      ]);
      setCategorias(resCat.data || []);
      setLocais(resLoc.data || []);
    } catch (e) {
      console.error("Erro ao carregar filtros:", e);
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

        setMateriais(response.data || []);
      } catch (error) {
        console.error("Erro na API:", error);
        mostrarToast(
          "Não foi possível carregar os materiais. Verifique a conexão.",
          "erro"
        );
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
    }, 400);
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

  const formatarValor = (valor) => {
    if (!valor) return null;
    return Number(valor).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    });
  };

  const renderItem = ({ item }) => {
    const BASE_URL = api.defaults.baseURL.replace("/api", "");
    const uriImagem = item.imagem
      ? item.imagem.startsWith("http")
        ? item.imagem
        : `${BASE_URL}/imagens/${encodeURIComponent(item.imagem)}`
      : null;

    const valorFormatado = formatarValor(item.valor);

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() =>
          navigation.navigate("DetalhesMaterial", { material: item })
        }
        activeOpacity={0.88}
      >
        {/* Imagem com badge flutuante */}
        <View style={styles.imagemContainer}>
          {uriImagem ? (
            <Image
              source={{ uri: uriImagem }}
              style={styles.imagem}
              resizeMode="cover"
            />
          ) : (
            <View style={styles.imagemPlaceholder}>
              <Ionicons name="cube-outline" size={36} color="#cbd5e1" />
            </View>
          )}

          {/* Badge flutuante de quantidade */}
          <View style={styles.badgeQtdFlutuante}>
            <Ionicons name="layers-outline" size={12} color="#ffffff" />
            <Text style={styles.badgeQtdTexto}>{item.quantidade} un.</Text>
          </View>
        </View>

        {/* Conteúdo do Card */}
        <View style={styles.cardContent}>
          {/* Categoria e Preço */}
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

          {/* Título */}
          <Text style={styles.nomeText} numberOfLines={2}>
            {item.nome}
          </Text>

          {/* Localização e seta */}
          <View style={styles.localRow}>
            <View style={styles.localInfo}>
              <Ionicons name="location" size={13} color="#2563eb" />
              <Text style={styles.localText} numberOfLines={1}>
                {item.local?.nome || "Local não definido"}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#94a3b8" />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1e293b" />

      <Toast
        visivel={toast.visivel}
        tipo={toast.tipo}
        mensagem={toast.mensagem}
        onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
      />

      {/* Barra de Busca e Filtro */}
      <View style={styles.topoContainer}>
        <View style={styles.buscaRow}>
          <View style={styles.buscaInputWrapper}>
            <Ionicons
              name="search-outline"
              size={18}
              color="#64748b"
              style={{ marginRight: 8 }}
            />
            <TextInput
              style={styles.buscaInput}
              value={busca}
              onChangeText={handleBusca}
              placeholder="Buscar materiais, patrimônios..."
              placeholderTextColor="#94a3b8"
              clearButtonMode="while-editing"
            />
            {busca.length > 0 && (
              <TouchableOpacity onPress={() => handleBusca("")}>
                <Ionicons name="close-circle" size={18} color="#94a3b8" />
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
              color={filtrosAtivos ? "#ffffff" : "#475569"}
            />
            {filtrosAtivos && <View style={styles.dotFiltro} />}
          </TouchableOpacity>
        </View>

        {/* Chips Horizontais de Categorias */}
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

      {/* Indicador de Filtro Ativo */}
      {filtrosAtivos && (
        <View style={styles.bannerFiltroAtivo}>
          <Text style={styles.bannerFiltroTexto}>
            Filtros ativos:{" "}
            {[categoriaSelecionada?.nome, localSelecionado?.nome]
              .filter(Boolean)
              .join(" • ")}
          </Text>
          <TouchableOpacity onPress={limparFiltros}>
            <Text style={styles.bannerLimparTexto}>Limpar</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Lista de Materiais */}
      {loading && !refreshing ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Carregando inventário...</Text>
        </View>
      ) : (
        <FlatList
          data={materiais}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.lista}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={["#2563eb"]}
            />
          }
          ListHeaderComponent={
            materiais.length > 0 ? (
              <View style={styles.headerLista}>
                <Text style={styles.totalItensTexto}>
                  {materiais.length}{" "}
                  {materiais.length === 1
                    ? "material encontrado"
                    : "materiais encontrados"}
                </Text>
              </View>
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.vazioContainer}>
              <View style={styles.vazioIconeCircle}>
                <Ionicons name="cube-outline" size={44} color="#94a3b8" />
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

      {/* Modal de Filtros Avançados */}
      <Modal visible={modalFiltro} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitulo}>Filtros de Inventário</Text>
              <TouchableOpacity onPress={() => setModalFiltro(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Filtro por Categoria */}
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

              {/* Filtro por Local */}
              <Text style={styles.modalSecaoTitulo}>Local de Armazenamento</Text>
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

            {/* Ações do Modal */}
            <View style={styles.modalAcoes}>
              <TouchableOpacity
                style={styles.modalBtnLimpar}
                onPress={limparFiltros}
              >
                <Text style={styles.modalBtnLimparTexto}>Redefinir</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalBtnAplicar}
                onPress={aplicarFiltros}
              >
                <Text style={styles.modalBtnAplicarTexto}>Aplicar Filtros</Text>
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
  headerRightContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginRight: 10,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    justifyContent: "center",
    alignItems: "center",
  },
  headerRightContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginRight: 6,
    gap: 6,
  },
  headerBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    justifyContent: "center",
    alignItems: "center",
  },
  topoContainer: {
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
    paddingTop: 12,
    paddingBottom: 8,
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
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
  },
  buscaInput: {
    flex: 1,
    fontSize: 14,
    color: "#0f172a",
    height: "100%",
  },
  btnFiltro: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#f1f5f9",
    justifyContent: "center",
    alignItems: "center",
    position: "relative",
  },
  btnFiltroAtivo: {
    backgroundColor: "#2563eb",
  },
  dotFiltro: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#ef4444",
    borderWidth: 1.5,
    borderColor: "#ffffff",
  },
  chipsScroll: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 4,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  chipAtivo: {
    backgroundColor: "#2563eb",
    borderColor: "#2563eb",
  },
  chipTexto: {
    fontSize: 13,
    color: "#475569",
    fontWeight: "600",
  },
  chipTextoAtivo: {
    color: "#ffffff",
    fontWeight: "700",
  },
  bannerFiltroAtivo: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#eff6ff",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#bfdbfe",
  },
  bannerFiltroTexto: { fontSize: 12, color: "#1d4ed8", fontWeight: "500", flex: 1 },
  bannerLimparTexto: { fontSize: 12, color: "#2563eb", fontWeight: "700", marginLeft: 8 },
  lista: { padding: 16, paddingBottom: 32 },
  headerLista: { marginBottom: 12 },
  totalItensTexto: { fontSize: 13, fontWeight: "600", color: "#64748b" },
  centerContainer: { flex: 1, justifyContent: "center", alignItems: "center", gap: 12 },
  loadingText: { fontSize: 14, color: "#64748b", fontWeight: "500" },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    overflow: "hidden",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  imagemContainer: {
    width: "100%",
    height: 155,
    backgroundColor: "#f1f5f9",
    position: "relative",
  },
  imagem: { width: "100%", height: "100%" },
  imagemPlaceholder: {
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
  },
  badgeQtdFlutuante: {
    position: "absolute",
    top: 10,
    right: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeQtdTexto: { color: "#ffffff", fontSize: 11, fontWeight: "700" },
  cardContent: { padding: 14 },
  metaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  categoriaPill: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  categoriaPillTexto: { fontSize: 11, fontWeight: "700", color: "#2563eb" },
  valorTexto: { fontSize: 13, fontWeight: "700", color: "#059669" },
  nomeText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
    lineHeight: 22,
    marginBottom: 10,
  },
  localRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    paddingTop: 10,
  },
  localInfo: { flexDirection: "row", alignItems: "center", gap: 5, flex: 1 },
  localText: { fontSize: 12, color: "#64748b", fontWeight: "500", flex: 1 },
  vazioContainer: { alignItems: "center", marginTop: 60, paddingHorizontal: 32 },
  vazioIconeCircle: {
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
  btnLimparVazio: {
    marginTop: 18,
    backgroundColor: "#eff6ff",
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnLimparVazioTexto: { color: "#2563eb", fontWeight: "700", fontSize: 14 },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: "rgba(15, 23, 42, 0.5)", justifyContent: "flex-end" },
  modalCard: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
    maxHeight: "80%",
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
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  modalTitulo: { fontSize: 18, fontWeight: "700", color: "#0f172a" },
  modalSecaoTitulo: {
    fontSize: 13,
    fontWeight: "700",
    color: "#475569",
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
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  modalChipSelecionado: {
    backgroundColor: "#eff6ff",
    borderColor: "#2563eb",
  },
  modalChipTexto: { fontSize: 13, color: "#475569", fontWeight: "500" },
  modalChipTextoSelecionado: { color: "#2563eb", fontWeight: "700" },
  modalAcoes: { flexDirection: "row", gap: 12, marginTop: 24 },
  modalBtnLimpar: {
    flex: 1,
    paddingVertical: 14,
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
  },
  modalBtnLimparTexto: { color: "#475569", fontWeight: "600", fontSize: 15 },
  modalBtnAplicar: {
    flex: 1.5,
    paddingVertical: 14,
    alignItems: "center",
    backgroundColor: "#2563eb",
    borderRadius: 12,
  },
  modalBtnAplicarTexto: { color: "#ffffff", fontWeight: "700", fontSize: 15 },
});
