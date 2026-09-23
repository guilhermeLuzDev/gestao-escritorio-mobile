import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";
import Toast from "../components/Toast";

export default function ManutencaoFormScreen({ route, navigation }) {
  const { material, patrimonio } = route.params || {};
  const [descricao, setDescricao] = useState("");
  const [foco, setFoco] = useState(false);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({ visivel: false, tipo: "info", mensagem: "" });

  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  const handleSolicitar = async () => {
    if (!descricao.trim()) {
      mostrarToast("Descreva o motivo ou defeito para a manutenção.", "aviso");
      return;
    }

    if (!patrimonio?.id) {
      mostrarToast("Patrimônio não identificado.", "erro");
      return;
    }

    setLoading(true);
    try {
      await api.post("/manutencao/solicitar", {
        patrimonioId: patrimonio.id,
        descricao: descricao.trim(),
      });

      mostrarToast("Solicitação de manutenção enviada com sucesso!", "sucesso");
      setTimeout(() => navigation.goBack(), 1500);
    } catch (error) {
      const msg =
        error.response?.data?.message || "Erro ao solicitar manutenção.";
      mostrarToast(msg, "erro");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: "#f8fafc" }}
      enabled={Platform.OS === "ios"}
    >
      <Toast
        visivel={toast.visivel}
        tipo={toast.tipo}
        mensagem={toast.mensagem}
        onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
      />

      <ScrollView 
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Card do Patrimônio */}
        <View style={styles.card}>
          <View style={styles.badgeManutencao}>
            <Ionicons name="build" size={13} color="#b45309" style={{ marginRight: 5 }} />
            <Text style={styles.cardTag}>ORDEM DE MANUTENÇÃO</Text>
          </View>

          <Text style={styles.cardTitulo}>
            {patrimonio?.material?.nome || material?.nome || "Equipamento"}
          </Text>

          <View style={styles.patrimonioPill}>
            <Ionicons name="barcode-outline" size={12} color="#2563eb" style={{ marginRight: 4 }} />
            <Text style={styles.patrimonioPillText}>
              {patrimonio?.codigoPatrimonio || "PAT-" + patrimonio?.id}
            </Text>
          </View>

          <View style={styles.linhaInfo}>
            <Ionicons name="location-outline" size={14} color="#64748b" />
            <Text style={styles.infoText}>
              Local atual:{" "}
              <Text style={styles.bold}>
                {patrimonio?.local?.nome || material?.local?.nome || "Não informado"}
              </Text>
            </Text>
          </View>
        </View>

        {/* Formulário */}
        <View style={styles.formCard}>
          <Text style={styles.label}>
            MOTIVO / DESCRIÇÃO DO DEFEITO <Text style={{ color: "#ef4444" }}>*</Text>
          </Text>
          
          <View style={[styles.inputWrapper, foco && styles.inputWrapperFocado]}>
            <TextInput
              style={styles.inputMultiline}
              value={descricao}
              onChangeText={setDescricao}
              onFocus={() => setFoco(true)}
              onBlur={() => setFoco(false)}
              placeholder="Ex: O equipamento parou de ligar após oscilação de energia na tomada..."
              placeholderTextColor="#94a3b8"
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>

          <Text style={styles.helperText}>
            A equipe técnica avaliará o chamado e definirá o encaminhamento para reparo.
          </Text>

          <TouchableOpacity
            style={[styles.btnEnviar, loading && styles.btnDesabilitado]}
            onPress={handleSolicitar}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <View style={styles.btnContent}>
                <Ionicons name="send" size={17} color="#ffffff" style={{ marginRight: 8 }} />
                <Text style={styles.btnEnviarTexto}>ENVIAR SOLICITAÇÃO</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 36,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 14,
  },
  badgeManutencao: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#fffbeb",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    alignSelf: "flex-start",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: "#fde68a",
  },
  cardTag: {
    fontSize: 10.5,
    fontWeight: "800",
    color: "#b45309",
    letterSpacing: 0.5,
  },
  cardTitulo: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 6,
  },
  patrimonioPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#eff6ff",
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  patrimonioPillText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#1e40af",
  },
  linhaInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
  },
  infoText: {
    fontSize: 13,
    color: "#64748b",
  },
  bold: {
    fontWeight: "700",
    color: "#0f172a",
  },
  formCard: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  inputWrapper: {
    backgroundColor: "#f8fafc",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 14,
    padding: 12,
    marginBottom: 10,
  },
  inputWrapperFocado: {
    borderColor: "#2563eb",
    backgroundColor: "#ffffff",
  },
  inputMultiline: {
    fontSize: 14.5,
    color: "#0f172a",
    minHeight: 110,
    textAlignVertical: "top",
  },
  helperText: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 20,
    lineHeight: 16,
  },
  btnEnviar: {
    backgroundColor: "#2563eb",
    height: 50,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  btnDesabilitado: {
    opacity: 0.65,
  },
  btnContent: {
    flexDirection: "row",
    alignItems: "center",
  },
  btnEnviarTexto: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
});
