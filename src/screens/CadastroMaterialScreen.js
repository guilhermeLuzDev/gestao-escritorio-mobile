import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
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

export default function CadastroMaterialScreen({ route, navigation }) {
  const materialEdicao = route.params?.material || null;
  const modoEdicao = !!materialEdicao;

  const [nome, setNome] = useState(materialEdicao?.nome || "");
  const [imagemUri, setImagemUri] = useState(materialEdicao?.imagem || "");
  const [quantidade, setQuantidade] = useState(
    materialEdicao?.quantidade ? String(materialEdicao.quantidade) : "1"
  );

  const [loading, setLoading] = useState(false);
  const [camposFocados, setCamposFocados] = useState({});

  const [categorias, setCategorias] = useState([]);
  const [locais, setLocais] = useState([]);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState(
    materialEdicao?.categoria || null,
  );
  const [localSelecionado, setLocalSelecionado] = useState(
    materialEdicao?.local || null,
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
      setCategorias(resCat.data);
      setLocais(resLoc.data);
    } catch (error) {
      mostrarToast("Não foi possível carregar categorias e locais.", "erro");
    }
  };

  const escolherImagem = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.85,
    });

    if (!result.canceled) {
      setImagemUri(result.assets[0].uri);
    }
  };

  const validar = () => {
    if (!nome.trim()) {
      mostrarToast("Informe o nome do material.", "aviso");
      return false;
    }
    if (!categoriaSelecionada) {
      mostrarToast("Selecione uma categoria.", "aviso");
      return false;
    }
    if (!localSelecionado) {
      mostrarToast("Selecione um local de armazenamento.", "aviso");
      return false;
    }
    const qtdNum = parseInt(quantidade, 10);
    if (isNaN(qtdNum) || qtdNum <= 0) {
      mostrarToast("A quantidade deve ser um número maior que zero.", "aviso");
      return false;
    }
    return true;
  };

  const handleSalvar = async () => {
    if (!validar()) return;
    setLoading(true);

    const payload = {
      nome: nome.trim(),
      quantidade: parseInt(quantidade, 10),
      categoriaId: categoriaSelecionada.id,
      localId: localSelecionado.id,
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

      mostrarToast(
        modoEdicao
          ? "Material atualizado com sucesso!"
          : "Material cadastrado com sucesso!",
        "sucesso",
      );
      setTimeout(() => navigation.goBack(), 1500);
    } catch (error) {
      const msg =
        error.response?.data?.message || "Erro ao salvar material ou imagem.";
      mostrarToast(msg, "erro");
    } finally {
      setLoading(false);
    }
  };

  const alterarQuantidade = (delta) => {
    const atual = parseInt(quantidade, 10) || 1;
    const novo = Math.max(1, atual + delta);
    setQuantidade(String(novo));
  };

  const renderModal = (visivel, setVisivel, dados, selecionado, setSelecionado, titulo, iconeNome) => (
    <Modal visible={visivel} animationType="slide" transparent={true}>
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHandle} />
          
          <View style={styles.modalHeader}>
            <View style={styles.modalHeaderIconBox}>
              <Ionicons name={iconeNome} size={20} color="#2563eb" />
            </View>
            <Text style={styles.modalTitle}>{titulo}</Text>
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
                    {item.nome || item.descricao}
                  </Text>
                  {isSelected && (
                    <Ionicons name="checkmark-circle" size={20} color="#2563eb" />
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
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#f8fafc" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      enabled={Platform.OS === "ios"}
    >
      <Toast
        visivel={toast.visivel}
        mensagem={toast.mensagem}
        tipo={toast.tipo}
        onFechar={() => setToast({ ...toast, visivel: false })}
      />

      <ScrollView 
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Seção Imagem */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>FOTOGRAFIA DO BEM</Text>
          
          {imagemPreviewUri ? (
            <View style={styles.previewContainer}>
              <Image source={{ uri: imagemPreviewUri }} style={styles.imagePreview} />
              <View style={styles.previewActions}>
                <TouchableOpacity 
                  style={styles.btnAcaoImagem} 
                  onPress={escolherImagem}
                  activeOpacity={0.8}
                >
                  <Ionicons name="camera" size={16} color="#ffffff" style={{ marginRight: 6 }} />
                  <Text style={styles.btnAcaoImagemText}>Trocar Foto</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={[styles.btnAcaoImagem, styles.btnRemoverFoto]} 
                  onPress={() => setImagemUri("")}
                  activeOpacity={0.8}
                >
                  <Ionicons name="trash-outline" size={16} color="#ef4444" />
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
                <Ionicons name="camera-outline" size={28} color="#2563eb" />
              </View>
              <Text style={styles.imagePickerTitle}>Adicionar foto do material</Text>
              <Text style={styles.imagePickerSub}>PNG, JPG ou JPEG até 5MB</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Seção Informações Básicas */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>IDENTIFICAÇÃO</Text>

          <Text style={styles.label}>NOME DO MATERIAL *</Text>
          <View style={[styles.inputWrapper, camposFocados.nome && styles.inputWrapperFocado]}>
            <Ionicons
              name="cube-outline"
              size={18}
              color={camposFocados.nome ? "#2563eb" : "#94a3b8"}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={nome}
              onChangeText={setNome}
              placeholder="Ex: Monitor Dell UltraSharp 27"
              placeholderTextColor="#94a3b8"
              onFocus={() => setCamposFocados((f) => ({ ...f, nome: true }))}
              onBlur={() => setCamposFocados((f) => ({ ...f, nome: false }))}
              selectionColor="#2563eb"
            />
          </View>

          {!modoEdicao && (
            <>
              <Text style={styles.label}>QUANTIDADE DE UNIDADES A GERAR *</Text>
              <View style={styles.stepperContainer}>
                <TouchableOpacity 
                  style={styles.stepperBtn} 
                  onPress={() => alterarQuantidade(-1)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="remove" size={20} color="#2563eb" />
                </TouchableOpacity>
                <TextInput
                  style={styles.stepperInput}
                  value={quantidade}
                  onChangeText={setQuantidade}
                  keyboardType="numeric"
                  textAlign="center"
                  selectionColor="#2563eb"
                />
                <TouchableOpacity 
                  style={styles.stepperBtn} 
                  onPress={() => alterarQuantidade(1)}
                  activeOpacity={0.7}
                >
                  <Ionicons name="add" size={20} color="#2563eb" />
                </TouchableOpacity>
              </View>
              <Text style={styles.helperText}>
                O sistema gerará um código patrimonial individual (PAT-XXXXXX) para cada unidade.
              </Text>
            </>
          )}
        </View>

        {/* Seção Classificação e Local */}
        <View style={styles.card}>
          <Text style={styles.cardSectionTitle}>CLASSIFICAÇÃO & LOCALIZAÇÃO</Text>

          <Text style={styles.label}>CATEGORIA *</Text>
          <TouchableOpacity
            style={styles.selectorBtn}
            onPress={() => setModalCat(true)}
            activeOpacity={0.8}
          >
            <View style={styles.selectorLeft}>
              <Ionicons name="pricetag-outline" size={18} color="#2563eb" style={{ marginRight: 10 }} />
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
            <Ionicons name="chevron-down" size={18} color="#94a3b8" />
          </TouchableOpacity>

          <Text style={styles.label}>LOCAL DE ARMAZENAMENTO *</Text>
          <TouchableOpacity
            style={styles.selectorBtn}
            onPress={() => setModalLoc(true)}
            activeOpacity={0.8}
          >
            <View style={styles.selectorLeft}>
              <Ionicons name="location-outline" size={18} color="#2563eb" style={{ marginRight: 10 }} />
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
            <Ionicons name="chevron-down" size={18} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        {/* Botão de Salvar */}
        <TouchableOpacity
          style={[styles.saveBtn, loading && styles.saveBtnDisabled]}
          onPress={handleSalvar}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <View style={styles.saveBtnInner}>
              <Ionicons 
                name={modoEdicao ? "save-outline" : "checkmark-circle-outline"} 
                size={20} 
                color="#ffffff" 
                style={{ marginRight: 8 }} 
              />
              <Text style={styles.saveBtnText}>
                {modoEdicao ? "Atualizar Material" : "Cadastrar no Inventário"}
              </Text>
            </View>
          )}
        </TouchableOpacity>
      </ScrollView>

      {renderModal(
        modalCat,
        setModalCat,
        categorias,
        categoriaSelecionada,
        setCategoriaSelecionada,
        "Selecione a Categoria",
        "pricetag",
      )}
      {renderModal(
        modalLoc,
        setModalLoc,
        locais,
        localSelecionado,
        setLocalSelecionado,
        "Local de Armazenamento",
        "location",
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 40,
  },
  card: {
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
  cardSectionTitle: {
    fontSize: 11.5,
    fontWeight: "800",
    color: "#2563eb",
    letterSpacing: 0.8,
    marginBottom: 12,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 6,
    marginTop: 10,
    letterSpacing: 0.6,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
  },
  inputWrapperFocado: {
    borderColor: "#2563eb",
    backgroundColor: "#ffffff",
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
    fontSize: 14.5,
    color: "#0f172a",
    fontWeight: "500",
  },

  // Stepper
  stepperContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 14,
    height: 48,
    paddingHorizontal: 6,
  },
  stepperBtn: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
  },
  stepperInput: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
    fontSize: 16,
    fontWeight: "700",
    color: "#0f172a",
  },
  helperText: {
    fontSize: 11.5,
    color: "#94a3b8",
    marginTop: 6,
    lineHeight: 16,
  },

  // Imagem
  imagePickerBtn: {
    backgroundColor: "#f8fafc",
    borderWidth: 1.5,
    borderColor: "#cbd5e1",
    borderStyle: "dashed",
    borderRadius: 16,
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  cameraIconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
  imagePickerTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#1e293b",
  },
  imagePickerSub: {
    fontSize: 12,
    color: "#94a3b8",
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
    backgroundColor: "#e2e8f0",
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
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  btnRemoverFoto: {
    backgroundColor: "#ffffff",
  },
  btnAcaoImagemText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "700",
  },

  // Seletores
  selectorBtn: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#f8fafc",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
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
    color: "#0f172a",
    fontWeight: "600",
  },
  selectorPlaceholder: {
    fontSize: 14,
    color: "#94a3b8",
  },

  // Salvar
  saveBtn: {
    backgroundColor: "#2563eb",
    height: 52,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 8,
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 4,
  },
  saveBtnDisabled: {
    opacity: 0.65,
  },
  saveBtnInner: {
    flexDirection: "row",
    alignItems: "center",
  },
  saveBtnText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },

  // Modal Bottom Sheet
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(15, 23, 42, 0.55)",
  },
  modalContent: {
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
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  modalHeaderIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 10,
  },
  modalTitle: {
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
  modalCloseBtn: {
    marginTop: 14,
    paddingVertical: 12,
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    alignItems: "center",
  },
  modalCloseText: {
    color: "#475569",
    fontSize: 14,
    fontWeight: "700",
  },
});
