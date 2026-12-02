import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";
import Toast from "../components/Toast";
import LiquidBackdrop from "../components/LiquidBackdrop";
import GlassCard from "../components/GlassCard";
import GlassButton from "../components/GlassButton";
import { IFPE } from "../theme/theme";
import { validarFormularioManutencao } from "../utils/validators";
import { isErroDeConexao } from "../services/cacheService";
import { dispararHapticoSucesso, dispararHapticoErro } from "../utils/haptics";

export default function ManutencaoFormScreen({ route, navigation }) {
  const { material, patrimonio } = route.params || {};
  const [descricao, setDescricao] = useState("");
  const [foco, setFoco] = useState(false);
  const [errosCampos, setErrosCampos] = useState({});
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });

  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  const validarCampoDescricao = (texto = descricao) => {
    const res = validarFormularioManutencao({
      descricao: texto,
      patrimonioId: patrimonio?.id,
    });
    setErrosCampos(res.erros);
    return res;
  };

  const handleSolicitar = async () => {
    const res = validarCampoDescricao();
    if (!res.valido) {
      dispararHapticoErro();
      mostrarToast(res.primeiroErro || "Revise os dados informados.", "aviso");
      return;
    }

    setLoading(true);
    try {
      await api.post("/manutencao/solicitar", {
        patrimonioId: patrimonio.id,
        descricao: descricao.trim(),
      });

      dispararHapticoSucesso();
      mostrarToast("Solicitação de manutenção enviada com sucesso!", "sucesso");
      setTimeout(() => navigation.goBack(), 1500);
    } catch (error) {
      dispararHapticoErro();
      const msg = isErroDeConexao(error)
        ? "Sem conexão com o servidor. Dados validados localmente — tente novamente ao reconectar."
        : error.response?.data?.message || "Erro ao solicitar manutenção.";
      mostrarToast(msg, "erro");
    } finally {
      setLoading(false);
    }
  };

  return (
    <LiquidBackdrop variant="light">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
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
          <GlassCard variant="strong" style={styles.card}>
            <View style={styles.badgeManutencao}>
              <Ionicons
                name="build"
                size={13}
                color={IFPE.amber}
                style={{ marginRight: 5 }}
              />
              <Text style={styles.cardTag}>ORDEM DE MANUTENÇÃO</Text>
            </View>

            <Text style={styles.cardTitulo}>
              {patrimonio?.material?.nome || material?.nome || "Equipamento"}
            </Text>

            <View style={styles.patrimonioPill}>
              <Ionicons
                name="barcode-outline"
                size={12}
                color={IFPE.green}
                style={{ marginRight: 4 }}
              />
              <Text style={styles.patrimonioPillText}>
                {patrimonio?.codigoPatrimonio || "PAT-" + patrimonio?.id}
              </Text>
            </View>

            <View style={styles.linhaInfo}>
              <Ionicons
                name="location-outline"
                size={14}
                color={IFPE.inkMuted}
              />
              <Text style={styles.infoText}>
                Local atual:{" "}
                <Text style={styles.bold}>
                  {patrimonio?.local?.nome ||
                    material?.local?.nome ||
                    "Não informado"}
                </Text>
              </Text>
            </View>
          </GlassCard>

          {/* Formulário */}
          <GlassCard variant="light">
            <View style={styles.labelRow}>
              <Text style={styles.label}>
                MOTIVO / DESCRIÇÃO DO DEFEITO{" "}
                <Text style={{ color: IFPE.red }}>*</Text>
              </Text>
              <Text style={styles.charCounter}>{descricao.length}/500</Text>
            </View>

            <View
              style={[
                styles.inputWrapper,
                foco && styles.inputWrapperFocado,
                errosCampos.descricao && styles.inputWrapperErro,
              ]}
            >
              <TextInput
                style={styles.inputMultiline}
                value={descricao}
                onChangeText={(texto) => {
                  setDescricao(texto);
                  if (errosCampos.descricao) {
                    setErrosCampos((prev) => ({
                      ...prev,
                      descricao: undefined,
                    }));
                  }
                }}
                onFocus={() => setFoco(true)}
                onBlur={() => {
                  setFoco(false);
                  if (descricao.trim().length > 0) validarCampoDescricao();
                }}
                placeholder="Ex: O equipamento parou de ligar após oscilação de energia na tomada..."
                placeholderTextColor={IFPE.inkSubtle}
                multiline
                maxLength={500}
                numberOfLines={4}
                textAlignVertical="top"
                selectionColor={IFPE.green}
              />
            </View>

            {errosCampos.descricao && (
              <View style={styles.erroRow}>
                <Ionicons name="alert-circle" size={13} color={IFPE.red} />
                <Text style={styles.erroTexto}>{errosCampos.descricao}</Text>
              </View>
            )}

            <Text style={styles.helperText}>
              Descreva detalhadamente o problema (mínimo 10 caracteres). A
              equipe técnica do IFPE avaliará o chamado e definirá o
              encaminhamento.
            </Text>

            <GlassButton
              title="ENVIAR SOLICITAÇÃO"
              iconLeft="send"
              loading={loading}
              onPress={handleSolicitar}
            />
          </GlassCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </LiquidBackdrop>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 108 },
  card: {
    marginBottom: 14,
  },
  badgeManutencao: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: IFPE.amberSoft,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 9,
    alignSelf: "flex-start",
    marginBottom: 8,
    borderWidth: 1,
    borderColor: IFPE.amberBorder,
  },
  cardTag: {
    fontSize: 10.5,
    fontWeight: "900",
    color: IFPE.amber,
    letterSpacing: 0.6,
  },
  cardTitulo: {
    fontSize: 18.5,
    fontWeight: "900",
    color: IFPE.black,
    marginBottom: 6,
  },
  patrimonioPill: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: IFPE.greenSoft,
    alignSelf: "flex-start",
    paddingHorizontal: 9,
    paddingVertical: 3.5,
    borderRadius: 9,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: IFPE.greenBorder,
  },
  patrimonioPillText: {
    fontSize: 11.5,
    fontWeight: "800",
    color: IFPE.greenDark,
  },
  linhaInfo: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: IFPE.borderNeutral,
  },
  infoText: { fontSize: 13, color: IFPE.inkMuted },
  bold: { fontWeight: "800", color: IFPE.black },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: "800",
    color: IFPE.inkMuted,
    letterSpacing: 0.5,
  },
  charCounter: { fontSize: 11, color: IFPE.inkSubtle, fontWeight: "700" },
  inputWrapper: {
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderWidth: 1.5,
    borderColor: IFPE.glassBorder,
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
  },
  inputWrapperFocado: { borderColor: IFPE.green, backgroundColor: IFPE.white },
  inputWrapperErro: {
    borderColor: IFPE.red,
    backgroundColor: "rgba(205, 25, 30, 0.06)",
  },
  inputMultiline: {
    fontSize: 14.5,
    color: IFPE.black,
    minHeight: 110,
    textAlignVertical: "top",
    paddingVertical: 0,
  },
  erroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginBottom: 8,
  },
  erroTexto: { fontSize: 11.5, color: IFPE.red, fontWeight: "700", flex: 1 },
  helperText: {
    fontSize: 12,
    color: IFPE.inkMuted,
    marginBottom: 20,
    lineHeight: 17,
  },
});
