import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  Modal,
  FlatList,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import api from "../services/api";
import Toast from "../components/Toast";
import OfflineBanner from "../components/OfflineBanner";
import LiquidBackdrop from "../components/LiquidBackdrop";
import GlassCard from "../components/GlassCard";
import GlassButton from "../components/GlassButton";
import { IFPE } from "../theme/theme";
import {
  aplicarMascaraMoeda,
  formatarMoedaDeNumero,
  converterMoedaParaNumero,
} from "../utils/masks";
import { validarFormularioMaterial } from "../utils/validators";
import {
  CACHE_KEYS,
  salvarCache,
  lerCache,
  isErroDeConexao,
} from "../services/cacheService";
import { dispararHapticoSucesso, dispararHapticoErro } from "../utils/haptics";

export default function CadastroMaterialScreen({ route, navigation }) {
  const materialEdicao = route.params?.material || null;
  const modoEdicao = !!materialEdicao;

  const [nome, setNome] = useState(materialEdicao?.nome || "");
  const [descricao, setDescricao] = useState(materialEdicao?.descricao || "");
  const [valorTexto, setValorTexto] = useState(
    formatarMoedaDeNumero(materialEdicao?.valor)
  );
  const [imagemUri, setImagemUri] = useState(materialEdicao?.imagem || "");
  const [quantidade, setQuantidade] = useState(
    materialEdicao?.quantidade ? String(materialEdicao.quantidade) : "1"
  );

  const [loading, setLoading] = useState(false);
  const [camposFocados, setCamposFocados] = useState({});
  const [errosCampos, setErrosCampos] = useState({});
  const [usandoCacheOpcoes, setUsandoCacheOpcoes] = useState(false);
  const [cacheUpdatedAt, setCacheUpdatedAt] = useState(null);

  const [categorias, setCategorias] = useState([]);
  const [locais, setLocais] = useState([]);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState(
    materialEdicao?.categoria || null
  );
  const [localSelecionado, setLocalSelecionado] = useState(
    materialEdicao?.local || null
  );

  const [modalCat, setModalCat] = useState(false);
  const [modalLoc, setModalLoc] = useState(false);

  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });
  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  const BASE_URL = api.defaults.baseURL.replace("/api", "");
  const imagemPreviewUri = imagemUri
    ? imagemUri.startsWith("http") ||
      imagemUri.startsWith("file:") ||
      imagemUri.startsWith("content:") ||
      imagemUri.startsWith("data:")
      ? imagemUri
      : `${BASE_URL}/imagens/${encodeURIComponent(imagemUri)}`
    : null;

  useEffect(() => {
    navigation.setOptions({
      title: modoEdicao ? "Editar Material" : "Novo Material",
    });
    carregarOpcoes();
  }, []);

  const carregarOpcoes = async () => {
    try {
      const [resCat, resLoc] = await Promise.all([
        api.get("/categoria"),
        api.get("/local"),
      ]);
      const listaCat = resCat.data || [];
      const listaLoc = resLoc.data || [];
      setCategorias(listaCat);
      setLocais(listaLoc);
      setUsandoCacheOpcoes(false);
      await Promise.all([
        salvarCache(CACHE_KEYS.CATEGORIAS, listaCat),
        salvarCache(CACHE_KEYS.LOCAIS, listaLoc),
      ]);
    } catch (error) {
      const [cacheCat, cacheLoc] = await Promise.all([
        lerCache(CACHE_KEYS.CATEGORIAS),
        lerCache(CACHE_KEYS.LOCAIS),
      ]);
      if (cacheCat?.data || cacheLoc?.data) {
        setCategorias(cacheCat?.data || []);
        setLocais(cacheLoc?.data || []);
        setUsandoCacheOpcoes(true);
        setCacheUpdatedAt(cacheCat?.updatedAt || cacheLoc?.updatedAt);
      } else {
        mostrarToast("Não foi possível carregar categorias e locais.", "erro");
      }
    }
  };

  const escolherImagem = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });

    if (!result.canceled) {
      setImagemUri(result.assets[0].uri);
    }
  };

  const limparErroCampo = (campo) => {
    if (errosCampos[campo]) {
      setErrosCampos((prev) => {
        const next = { ...prev };
        delete next[campo];
        return next;
      });
    }
  };

  const validarCampoIndividual = (campo, overrides = {}) => {
    const resultado = validarFormularioMaterial({
      nome: overrides.nome !== undefined ? overrides.nome : nome,
      descricao:
        overrides.descricao !== undefined ? overrides.descricao : descricao,
      valorTexto:
        overrides.valorTexto !== undefined ? overrides.valorTexto : valorTexto,
      quantidade:
        overrides.quantidade !== undefined ? overrides.quantidade : quantidade,
      categoriaSelecionada:
        overrides.categoriaSelecionada !== undefined
          ? overrides.categoriaSelecionada
          : categoriaSelecionada,
      localSelecionado:
        overrides.localSelecionado !== undefined
          ? overrides.localSelecionado
          : localSelecionado,
      modoEdicao,
    });

    setErrosCampos((prev) => {
      const next = { ...prev };
      if (resultado.erros[campo]) {
        next[campo] = resultado.erros[campo];
      } else {
        delete next[campo];
      }
      return next;
    });
  };

  const handleChangeValor = (texto) => {
    const mascarado = aplicarMascaraMoeda(texto);
    setValorTexto(mascarado);
    limparErroCampo("valor");
  };

  const handleChangeQuantidade = (texto) => {
    const somenteDigitos = texto.replace(/\D/g, "").slice(0, 3);
    setQuantidade(somenteDigitos);
    limparErroCampo("quantidade");
  };

  const validar = () => {
    const resultado = validarFormularioMaterial({
      nome,
      descricao,
      valorTexto,
      quantidade,
      categoriaSelecionada,
      localSelecionado,
      modoEdicao,
    });

    setErrosCampos(resultado.erros);

    if (!resultado.valido) {
      dispararHapticoErro();
      mostrarToast(
        resultado.primeiroErro || "Revise os campos destacados.",
        "aviso"
      );
      return false;
    }
    return true;
  };

  const handleSalvar = async () => {
    if (!validar()) return;
    setLoading(true);

    const valorNumerico = converterMoedaParaNumero(valorTexto);

    const payload = {
      nome: nome.trim(),
      descricao: descricao.trim() || null,
      quantidade: parseInt(quantidade, 10) || 1,
      categoriaId: categoriaSelecionada.id,
      localId: localSelecionado.id,
      valor: valorNumerico,
    };

    const isImagemNova = imagemUri && imagemUri !== materialEdicao?.imagem;

    if (modoEdicao && materialEdicao?.imagem && !isImagemNova) {
      payload.imagem = materialEdicao.imagem;
    }

    try {
      let materialId;

      if (modoEdicao) {
        await api.put(`/material/${materialEdicao.id}`, payload);
        materialId = materialEdicao.id;
      } else {
        const response = await api.post("/material", payload);
        materialId = response.data.id;
      }

      if (isImagemNova) {
        const formData = new FormData();

        if (Platform.OS === "web") {
          const response = await fetch(imagemUri);
          const blob = await response.blob();
          formData.append("imagem", blob, "imagem_upload.jpg");
        } else {
          let filename = imagemUri.split("/").pop() || "imagem_upload.jpg";
          let match = /\.(\w+)$/.exec(filename);
          let type = match ? `image/${match[1]}` : `image/jpeg`;

          formData.append("imagem", {
            uri: imagemUri,
            name: filename,
            type,
          });
        }

        await api.post(`/material/${materialId}/imagem`, formData, {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        });
      }

      dispararHapticoSucesso();
      mostrarToast(
        modoEdicao
          ? "Material atualizado com sucesso!"
          : "Material cadastrado com sucesso!",
        "sucesso"
      );
      setTimeout(() => navigation.goBack(), 1400);
    } catch (error) {
      dispararHapticoErro();
      const msg = isErroDeConexao(error)
        ? "Sem conexão com o servidor. Dados validados localmente — tente novamente ao reconectar."
        : error.response?.data?.message || "Erro ao salvar material ou imagem.";
      mostrarToast(msg, "erro");
    } finally {
      setLoading(false);
    }
  };

  const alterarQuantidade = (delta) => {
    const atual = parseInt(quantidade, 10) || 1;
    const novo = Math.min(500, Math.max(1, atual + delta));
    setQuantidade(String(novo));
    limparErroCampo("quantidade");
  };

  const renderErroInline = (campo) => {
    if (!errosCampos[campo]) return null;
    return (
      <View style={styles.erroRow}>
        <Ionicons name="alert-circle" size={13} color={IFPE.red} />
        <Text style={styles.erroTexto}>{errosCampos[campo]}</Text>
      </View>
    );
  };

  const renderModal = (
    visivel,
    setVisivel,
    dados,
    selecionado,
    setSelecionado,
    titulo,
    iconeNome,
    campoErro
  ) => (
    <Modal visible={visivel} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHandle} />

          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderIconBox}>
              <Ionicons name={iconeNome} size={20} color={IFPE.green} />
            </View>
            <Text style={styles.modalTitle}>{titulo}</Text>
          </View>

          <FlatList
            data={dados}
            keyExtractor={(item) => String(item.id)}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <Text style={styles.modalVazioText}>
                Nenhuma opção disponível no momento.
              </Text>
            }
            renderItem={({ item }) => {
              const isSelected = selecionado?.id === item.id;
              return (
                <TouchableOpacity
                  style={[
                    styles.modalItem,
                    isSelected && styles.modalItemSelected,
                  ]}
                  onPress={() => {
                    setSelecionado(item);
                    limparErroCampo(campoErro);
                    setVisivel(false);
                  }}
                  activeOpacity={0.75}
                >
                  <Text
                    style={[
                      styles.modalItemText,
                      isSelected && styles.modalItemTextSelected,
                    ]}
                  >
                    {item.nome || item.descricao}
                  </Text>
                  {isSelected && (
                    <Ionicons
                      name="checkmark-circle"
                      size={20}
                      color={IFPE.green}
                    />
                  )}
                </TouchableOpacity>
              );
            }}
          />

          <TouchableOpacity
            style={styles.modalCloseBtn}
            onPress={() => setVisivel(false)}
            activeOpacity={0.8}
          >
            <Text style={styles.modalCloseText}>Fechar</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );

  return (
    <LiquidBackdrop variant="light">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        enabled={Platform.OS === "ios"}
      >
        <Toast
          visivel={toast.visivel}
          mensagem={toast.mensagem}
          tipo={toast.tipo}
          onFechar={() => setToast({ ...toast, visivel: false })}
        />

        {usandoCacheOpcoes && (
          <OfflineBanner
            updatedAt={cacheUpdatedAt}
            onTentarNovamente={carregarOpcoes}
            mensagem="Offline — opções carregadas do cache local"
          />
        )}

        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Seção Imagem */}
          <GlassCard variant="light" style={styles.card}>
            <Text style={styles.cardSectionTitle}>FOTOGRAFIA DO BEM</Text>

            {imagemPreviewUri ? (
              <View style={styles.previewContainer}>
                <Image
                  source={{ uri: imagemPreviewUri }}
                  style={styles.imagePreview}
                />
                <View style={styles.previewActions}>
                  <TouchableOpacity
                    style={styles.btnAcaoImagem}
                    onPress={escolherImagem}
                    activeOpacity={0.8}
                  >
                    <Ionicons
                      name="camera"
                      size={16}
                      color={IFPE.white}
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.btnAcaoImagemText}>Trocar Foto</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.btnAcaoImagem, styles.btnRemoverFoto]}
                    onPress={() => setImagemUri("")}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="trash-outline" size={16} color={IFPE.red} />
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                style={styles.imagePickerBtn}
                onPress={escolherImagem}
                activeOpacity={0.8}
              >
                <View style={styles.cameraIconBox}>
                  <Ionicons name="camera-outline" size={28} color={IFPE.green} />
                </View>
                <Text style={styles.imagePickerTitle}>
                  Adicionar foto do material
                </Text>
                <Text style={styles.imagePickerSub}>
                  PNG, JPG ou JPEG até 5MB
                </Text>
              </TouchableOpacity>
            )}
          </GlassCard>

          {/* Seção Informações Básicas */}
          <GlassCard variant="light" style={styles.card}>
            <Text style={styles.cardSectionTitle}>IDENTIFICAÇÃO</Text>

            <Text style={styles.label}>NOME DO MATERIAL *</Text>
            <View
              style={[
                styles.inputWrapper,
                camposFocados.nome && styles.inputWrapperFocado,
                errosCampos.nome && styles.inputWrapperErro,
              ]}
            >
              <Ionicons
                name="cube-outline"
                size={18}
                color={
                  errosCampos.nome
                    ? IFPE.red
                    : camposFocados.nome
                    ? IFPE.green
                    : IFPE.inkSubtle
                }
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={nome}
                onChangeText={(texto) => {
                  setNome(texto);
                  limparErroCampo("nome");
                }}
                placeholder="Ex: Monitor Dell UltraSharp 27"
                placeholderTextColor={IFPE.inkSubtle}
                maxLength={100}
                onFocus={() => setCamposFocados((f) => ({ ...f, nome: true }))}
                onBlur={() => {
                  setCamposFocados((f) => ({ ...f, nome: false }));
                  validarCampoIndividual("nome");
                }}
                selectionColor={IFPE.green}
              />
            </View>
            {renderErroInline("nome")}

            {/* Preço com Máscara Monetária R$ 0,00 */}
            <Text style={styles.label}>PREÇO UNITÁRIO (OPCIONAL)</Text>
            <View
              style={[
                styles.inputWrapper,
                camposFocados.valor && styles.inputWrapperFocado,
                errosCampos.valor && styles.inputWrapperErro,
              ]}
            >
              <Ionicons
                name="cash-outline"
                size={18}
                color={
                  errosCampos.valor
                    ? IFPE.red
                    : camposFocados.valor || valorTexto
                    ? IFPE.green
                    : IFPE.inkSubtle
                }
                style={styles.inputIcon}
              />
              <TextInput
                style={[styles.input, valorTexto ? styles.inputValorAtivo : null]}
                value={valorTexto}
                onChangeText={handleChangeValor}
                placeholder="R$ 0,00"
                placeholderTextColor={IFPE.inkSubtle}
                keyboardType="numeric"
                onFocus={() => setCamposFocados((f) => ({ ...f, valor: true }))}
                onBlur={() => {
                  setCamposFocados((f) => ({ ...f, valor: false }));
                  validarCampoIndividual("valor");
                }}
                selectionColor={IFPE.green}
              />
              {valorTexto.length > 0 && (
                <TouchableOpacity
                  onPress={() => {
                    setValorTexto("");
                    limparErroCampo("valor");
                  }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name="close-circle"
                    size={18}
                    color={IFPE.inkSubtle}
                  />
                </TouchableOpacity>
              )}
            </View>
            {renderErroInline("valor")}
            <Text style={styles.helperText}>
              Digite apenas números — a máscara formata automaticamente em R$
              0,00.
            </Text>

            {/* Descrição */}
            <View style={styles.labelRow}>
              <Text style={styles.label}>DESCRIÇÃO (OPCIONAL)</Text>
              <Text style={styles.charCounter}>{descricao.length}/255</Text>
            </View>
            <View
              style={[
                styles.inputWrapperMultiline,
                camposFocados.descricao && styles.inputWrapperFocado,
                errosCampos.descricao && styles.inputWrapperErro,
              ]}
            >
              <TextInput
                style={styles.inputMultiline}
                value={descricao}
                onChangeText={(texto) => {
                  setDescricao(texto);
                  limparErroCampo("descricao");
                }}
                placeholder="Detalhes técnicos, modelo, cor ou especificações do bem..."
                placeholderTextColor={IFPE.inkSubtle}
                multiline
                numberOfLines={3}
                maxLength={255}
                textAlignVertical="top"
                onFocus={() =>
                  setCamposFocados((f) => ({ ...f, descricao: true }))
                }
                onBlur={() => {
                  setCamposFocados((f) => ({ ...f, descricao: false }));
                  validarCampoIndividual("descricao");
                }}
                selectionColor={IFPE.green}
              />
            </View>
            {renderErroInline("descricao")}

            {!modoEdicao && (
              <>
                <Text style={styles.label}>
                  QUANTIDADE DE UNIDADES A GERAR *
                </Text>
                <View
                  style={[
                    styles.stepperContainer,
                    errosCampos.quantidade && styles.inputWrapperErro,
                  ]}
                >
                  <TouchableOpacity
                    style={styles.stepperBtn}
                    onPress={() => alterarQuantidade(-1)}
                    activeOpacity={0.75}
                  >
                    <Ionicons name="remove" size={20} color={IFPE.green} />
                  </TouchableOpacity>
                  <TextInput
                    style={styles.stepperInput}
                    value={quantidade}
                    onChangeText={handleChangeQuantidade}
                    onBlur={() => validarCampoIndividual("quantidade")}
                    keyboardType="numeric"
                    textAlign="center"
                    selectionColor={IFPE.green}
                  />
                  <TouchableOpacity
                    style={styles.stepperBtn}
                    onPress={() => alterarQuantidade(1)}
                    activeOpacity={0.75}
                  >
                    <Ionicons name="add" size={20} color={IFPE.green} />
                  </TouchableOpacity>
                </View>
                {renderErroInline("quantidade")}
                <Text style={styles.helperText}>
                  O sistema gerará um código patrimonial individual (PAT-XXXXXX)
                  para cada unidade.
                </Text>
              </>
            )}
          </GlassCard>

          {/* Seção Classificação e Local */}
          <GlassCard variant="light" style={styles.card}>
            <Text style={styles.cardSectionTitle}>
              CLASSIFICAÇÃO & LOCALIZAÇÃO
            </Text>

            <Text style={styles.label}>CATEGORIA *</Text>
            <TouchableOpacity
              style={[
                styles.selectorBtn,
                errosCampos.categoria && styles.inputWrapperErro,
              ]}
              onPress={() => setModalCat(true)}
              activeOpacity={0.8}
            >
              <View style={styles.selectorLeft}>
                <Ionicons
                  name="pricetag-outline"
                  size={18}
                  color={errosCampos.categoria ? IFPE.red : IFPE.green}
                  style={{ marginRight: 10 }}
                />
                <Text
                  style={
                    categoriaSelecionada
                      ? styles.selectorText
                      : styles.selectorPlaceholder
                  }
                >
                  {categoriaSelecionada
                    ? categoriaSelecionada.nome
                    : "Selecione a categoria"}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={IFPE.inkSubtle} />
            </TouchableOpacity>
            {renderErroInline("categoria")}

            <Text style={styles.label}>LOCAL DE ARMAZENAMENTO *</Text>
            <TouchableOpacity
              style={[
                styles.selectorBtn,
                errosCampos.local && styles.inputWrapperErro,
              ]}
              onPress={() => setModalLoc(true)}
              activeOpacity={0.8}
            >
              <View style={styles.selectorLeft}>
                <Ionicons
                  name="location-outline"
                  size={18}
                  color={errosCampos.local ? IFPE.red : IFPE.green}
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
                    : "Selecione o local de armazenamento"}
                </Text>
              </View>
              <Ionicons name="chevron-down" size={18} color={IFPE.inkSubtle} />
            </TouchableOpacity>
            {renderErroInline("local")}
          </GlassCard>

          {/* Botão Liquid Glass de Salvar */}
          <GlassButton
            title={
              modoEdicao ? "Atualizar Material" : "Cadastrar no Inventário"
            }
            iconLeft={
              modoEdicao ? "save-outline" : "checkmark-circle-outline"
            }
            loading={loading}
            onPress={handleSalvar}
            style={{ marginTop: 6 }}
          />
        </ScrollView>

        {renderModal(
          modalCat,
          setModalCat,
          categorias,
          categoriaSelecionada,
          setCategoriaSelecionada,
          "Selecione a Categoria",
          "pricetag",
          "categoria"
        )}
        {renderModal(
          modalLoc,
          setModalLoc,
          locais,
          localSelecionado,
          setLocalSelecionado,
          "Local de Armazenamento",
          "location",
          "local"
        )}
      </KeyboardAvoidingView>
    </LiquidBackdrop>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 112,
  },
  card: {
    marginBottom: 14,
  },
  cardSectionTitle: {
    fontSize: 11.5,
    fontWeight: "900",
    color: IFPE.green,
    letterSpacing: 0.9,
    marginBottom: 10,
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
  charCounter: {
    fontSize: 11,
    color: IFPE.inkSubtle,
    fontWeight: "700",
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderWidth: 1.5,
    borderColor: IFPE.glassBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
  },
  inputWrapperMultiline: {
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderWidth: 1.5,
    borderColor: IFPE.glassBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  inputWrapperFocado: {
    borderColor: IFPE.green,
    backgroundColor: IFPE.white,
  },
  inputWrapperErro: {
    borderColor: IFPE.red,
    backgroundColor: "rgba(205, 25, 30, 0.06)",
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
    fontSize: 14.5,
    color: IFPE.black,
    fontWeight: "600",
  },
  inputValorAtivo: {
    color: IFPE.green,
    fontWeight: "800",
  },
  inputMultiline: {
    fontSize: 14,
    color: IFPE.black,
    minHeight: 68,
    textAlignVertical: "top",
    paddingVertical: 0,
  },
  erroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 5,
  },
  erroTexto: {
    fontSize: 11.5,
    color: IFPE.red,
    fontWeight: "700",
    flex: 1,
  },

  // Stepper
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderWidth: 1.5,
    borderColor: IFPE.glassBorder,
    borderRadius: 14,
    height: 48,
    paddingHorizontal: 6,
  },
  stepperBtn: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    justifyContent: "center",
    alignItems: "center",
  },
  stepperInput: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
    fontSize: 16,
    fontWeight: "800",
    color: IFPE.black,
  },
  helperText: {
    fontSize: 11.5,
    color: IFPE.inkSubtle,
    marginTop: 6,
    lineHeight: 16,
  },

  // Imagem
  imagePickerBtn: {
    backgroundColor: "rgba(255, 255, 255, 0.65)",
    borderWidth: 1.5,
    borderColor: IFPE.greenBorder,
    borderStyle: "dashed",
    borderRadius: 18,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  cameraIconBox: {
    width: 54,
    height: 54,
    borderRadius: 18,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  imagePickerTitle: {
    fontSize: 14,
    fontWeight: "800",
    color: IFPE.black,
  },
  imagePickerSub: {
    fontSize: 12,
    color: IFPE.inkMuted,
    marginTop: 2,
  },
  previewContainer: {
    borderRadius: 16,
    overflow: "hidden",
    position: "relative",
  },
  imagePreview: {
    width: "100%",
    height: 180,
    borderRadius: 16,
    backgroundColor: IFPE.canvasLightAlt,
  },
  previewActions: {
    position: "absolute",
    bottom: 10,
    right: 10,
    flexDirection: "row",
    gap: 8,
  },
  btnAcaoImagem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(6, 21, 9, 0.80)",
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.25)",
  },
  btnRemoverFoto: {
    backgroundColor: IFPE.white,
    borderColor: IFPE.redBorder,
  },
  btnAcaoImagemText: {
    color: IFPE.white,
    fontSize: 12,
    fontWeight: "700",
  },

  // Seletores
  selectorBtn: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderWidth: 1.5,
    borderColor: IFPE.glassBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
  },
  selectorLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
  },
  selectorText: {
    fontSize: 14.5,
    color: IFPE.black,
    fontWeight: "700",
  },
  selectorPlaceholder: {
    fontSize: 14,
    color: IFPE.inkSubtle,
  },

  // Modal Bottom Sheet
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(6, 21, 9, 0.62)",
  },
  modalContent: {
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
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: IFPE.borderNeutral,
  },
  modalHeaderIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: IFPE.greenSoft,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  modalTitle: {
    fontSize: 16.5,
    fontWeight: "900",
    color: IFPE.black,
  },
  modalVazioText: {
    textAlign: "center",
    color: IFPE.inkSubtle,
    paddingVertical: 24,
    fontSize: 13.5,
  },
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
  modalItemText: {
    fontSize: 14.5,
    color: IFPE.ink,
    fontWeight: "600",
  },
  modalItemTextSelected: {
    color: IFPE.green,
    fontWeight: "800",
  },
  modalCloseBtn: {
    marginTop: 14,
    paddingVertical: 13,
    backgroundColor: IFPE.canvasLight,
    borderWidth: 1,
    borderColor: IFPE.borderNeutral,
    borderRadius: 14,
    alignItems: "center",
  },
  modalCloseText: {
    color: IFPE.inkMuted,
    fontSize: 14,
    fontWeight: "800",
  },
});
