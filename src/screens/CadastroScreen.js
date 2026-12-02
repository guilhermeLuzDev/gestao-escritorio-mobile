import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";
import Toast from "../components/Toast";
import IfpeLogo from "../components/IfpeLogo";
import LiquidBackdrop from "../components/LiquidBackdrop";
import GlassCard from "../components/GlassCard";
import GlassButton from "../components/GlassButton";
import { IFPE } from "../theme/theme";
import { mascaraCPF, mascaraTelefone } from "../utils/masks";
import { validarFormularioCadastro } from "../utils/validators";
import { isErroDeConexao } from "../services/cacheService";
import { dispararHapticoSucesso, dispararHapticoErro } from "../utils/haptics";

export default function CadastroScreen({ navigation }) {
  const [nome, setNome] = useState("");
  const [cpf, setCpf] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [telefone, setTelefone] = useState("");
  const [loading, setLoading] = useState(false);
  const [camposFocados, setCamposFocados] = useState({});
  const [errosCampos, setErrosCampos] = useState({});

  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });
  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  const limparErro = (campo) => {
    if (errosCampos[campo]) {
      setErrosCampos((prev) => {
        const next = { ...prev };
        delete next[campo];
        return next;
      });
    }
  };

  const validarCampo = (campo) => {
    const res = validarFormularioCadastro({ nome, cpf, telefone, email, senha });
    setErrosCampos((prev) => {
      const next = { ...prev };
      if (res.erros[campo]) next[campo] = res.erros[campo];
      else delete next[campo];
      return next;
    });
  };

  const handleCadastro = async () => {
    const res = validarFormularioCadastro({ nome, cpf, telefone, email, senha });
    setErrosCampos(res.erros);

    if (!res.valido) {
      dispararHapticoErro();
      mostrarToast(res.primeiroErro || "Revise os campos destacados.", "aviso");
      return;
    }

    setLoading(true);
    try {
      await api.post("/usuario", {
        nome: nome.trim(),
        cpf: cpf.replace(/\D/g, ""),
        email: email.trim(),
        senha,
        telefone: telefone.replace(/\D/g, "") || null,
        tipo: "COLABORADOR",
      });

      dispararHapticoSucesso();
      mostrarToast("Conta criada com sucesso! Faça login.", "sucesso");
      setTimeout(() => navigation.navigate("Login"), 1500);
    } catch (error) {
      dispararHapticoErro();
      const msg = isErroDeConexao(error)
        ? "Sem conexão com o servidor. Dados validados localmente — tente novamente ao reconectar."
        : error.response?.data?.message ||
          "Não foi possível criar a conta. Verifique os dados.";
      mostrarToast(msg, "erro");
    } finally {
      setLoading(false);
    }
  };

  const forcaSenha = () => {
    if (!senha) return { nivel: 0, label: "", cor: "#e2e8f0", barra: "0%" };
    if (senha.length >= 6 && /[A-Z]/.test(senha) && /[0-9]/.test(senha)) {
      return { nivel: 3, label: "✓ Senha forte", cor: IFPE.green, barra: "100%" };
    }
    if (senha.length >= 6) {
      return {
        nivel: 2,
        label: "⚠ Adicione maiúscula e número",
        cor: IFPE.amber,
        barra: "60%",
      };
    }
    return {
      nivel: 1,
      label: "✗ Mínimo 6 caracteres",
      cor: IFPE.red,
      barra: "30%",
    };
  };

  const infoForca = forcaSenha();

  const renderErro = (campo) => {
    if (!errosCampos[campo]) return null;
    return (
      <View style={styles.erroRow}>
        <Ionicons name="alert-circle" size={13} color={IFPE.red} />
        <Text style={styles.erroTexto}>{errosCampos[campo]}</Text>
      </View>
    );
  };

  return (
    <LiquidBackdrop variant="dark">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        enabled={Platform.OS === "ios"}
      >
        <StatusBar barStyle="light-content" backgroundColor={IFPE.greenObsidian} />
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
          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.btnVoltar}
              onPress={() => navigation.goBack()}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="arrow-back" size={22} color={IFPE.white} />
            </TouchableOpacity>
            <View style={styles.headerInfo}>
              <Text style={styles.headerTitle}>Criar Conta</Text>
              <Text style={styles.headerSubtitle}>
                Novo colaborador • IFPE
              </Text>
            </View>
            <View style={styles.miniLogoGlass}>
              <IfpeLogo variant="icon" moduleSize={5} />
            </View>
          </View>

          <GlassCard variant="strong" style={styles.card} contentStyle={{ padding: 22 }}>
            <Text style={styles.sectionHeader}>DADOS PESSOAIS</Text>

            <Text style={styles.label}>NOME COMPLETO *</Text>
            <View
              style={[
                styles.inputWrapper,
                camposFocados.nome && styles.inputWrapperFocado,
                errosCampos.nome && styles.inputWrapperErro,
              ]}
            >
              <Ionicons
                name="person-outline"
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
                onChangeText={(v) => {
                  setNome(v);
                  limparErro("nome");
                }}
                onFocus={() => setCamposFocados((f) => ({ ...f, nome: true }))}
                onBlur={() => {
                  setCamposFocados((f) => ({ ...f, nome: false }));
                  if (nome.trim()) validarCampo("nome");
                }}
                placeholder="Ex: João da Silva"
                placeholderTextColor="#8B9B90"
                maxLength={100}
                selectionColor={IFPE.green}
              />
            </View>
            {renderErro("nome")}

            <Text style={styles.label}>CPF *</Text>
            <View
              style={[
                styles.inputWrapper,
                camposFocados.cpf && styles.inputWrapperFocado,
                errosCampos.cpf && styles.inputWrapperErro,
              ]}
            >
              <Ionicons
                name="card-outline"
                size={18}
                color={
                  errosCampos.cpf
                    ? IFPE.red
                    : camposFocados.cpf
                    ? IFPE.green
                    : IFPE.inkSubtle
                }
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={cpf}
                onChangeText={(v) => {
                  setCpf(mascaraCPF(v));
                  limparErro("cpf");
                }}
                onFocus={() => setCamposFocados((f) => ({ ...f, cpf: true }))}
                onBlur={() => {
                  setCamposFocados((f) => ({ ...f, cpf: false }));
                  if (cpf) validarCampo("cpf");
                }}
                keyboardType="numeric"
                placeholder="000.000.000-00"
                placeholderTextColor="#8B9B90"
                maxLength={14}
                selectionColor={IFPE.green}
              />
            </View>
            {renderErro("cpf")}

            <Text style={styles.label}>TELEFONE (WHATSAPP)</Text>
            <View
              style={[
                styles.inputWrapper,
                camposFocados.telefone && styles.inputWrapperFocado,
                errosCampos.telefone && styles.inputWrapperErro,
              ]}
            >
              <Ionicons
                name="call-outline"
                size={18}
                color={
                  errosCampos.telefone
                    ? IFPE.red
                    : camposFocados.telefone
                    ? IFPE.green
                    : IFPE.inkSubtle
                }
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={telefone}
                onChangeText={(v) => {
                  setTelefone(mascaraTelefone(v));
                  limparErro("telefone");
                }}
                onFocus={() =>
                  setCamposFocados((f) => ({ ...f, telefone: true }))
                }
                onBlur={() => {
                  setCamposFocados((f) => ({ ...f, telefone: false }));
                  if (telefone) validarCampo("telefone");
                }}
                keyboardType="phone-pad"
                placeholder="(81) 90000-0000"
                placeholderTextColor="#8B9B90"
                maxLength={15}
                selectionColor={IFPE.green}
              />
            </View>
            {renderErro("telefone")}

            <Text style={[styles.sectionHeader, { marginTop: 20 }]}>
              ACESSO AO SISTEMA
            </Text>

            <Text style={styles.label}>E-MAIL *</Text>
            <View
              style={[
                styles.inputWrapper,
                camposFocados.email && styles.inputWrapperFocado,
                errosCampos.email && styles.inputWrapperErro,
              ]}
            >
              <Ionicons
                name="mail-outline"
                size={18}
                color={
                  errosCampos.email
                    ? IFPE.red
                    : camposFocados.email
                    ? IFPE.green
                    : IFPE.inkSubtle
                }
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={email}
                onChangeText={(v) => {
                  setEmail(v);
                  limparErro("email");
                }}
                onFocus={() => setCamposFocados((f) => ({ ...f, email: true }))}
                onBlur={() => {
                  setCamposFocados((f) => ({ ...f, email: false }));
                  if (email.trim()) validarCampo("email");
                }}
                keyboardType="email-address"
                autoCapitalize="none"
                placeholder="exemplo@ifpe.edu.br"
                placeholderTextColor="#8B9B90"
                selectionColor={IFPE.green}
              />
            </View>
            {renderErro("email")}

            <Text style={styles.label}>SENHA *</Text>
            <View
              style={[
                styles.inputWrapper,
                camposFocados.senha && styles.inputWrapperFocado,
                errosCampos.senha && styles.inputWrapperErro,
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={
                  errosCampos.senha
                    ? IFPE.red
                    : camposFocados.senha
                    ? IFPE.green
                    : IFPE.inkSubtle
                }
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={senha}
                onChangeText={(v) => {
                  setSenha(v);
                  limparErro("senha");
                }}
                onFocus={() => setCamposFocados((f) => ({ ...f, senha: true }))}
                onBlur={() => {
                  setCamposFocados((f) => ({ ...f, senha: false }));
                  if (senha) validarCampo("senha");
                }}
                secureTextEntry={!senhaVisivel}
                placeholder="Mínimo 6 dígitos"
                placeholderTextColor="#8B9B90"
                selectionColor={IFPE.green}
              />
              <TouchableOpacity
                onPress={() => setSenhaVisivel((v) => !v)}
                style={styles.olhoBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={senhaVisivel ? "eye-outline" : "eye-off-outline"}
                  size={20}
                  color={IFPE.inkSubtle}
                />
              </TouchableOpacity>
            </View>
            {renderErro("senha")}

            {senha.length > 0 && (
              <View style={styles.forcaContainer}>
                <View style={styles.barraFundo}>
                  <View
                    style={[
                      styles.barraPreenchida,
                      { width: infoForca.barra, backgroundColor: infoForca.cor },
                    ]}
                  />
                </View>
                <Text style={[styles.forcaTexto, { color: infoForca.cor }]}>
                  {infoForca.label}
                </Text>
              </View>
            )}

            <GlassButton
              title="Finalizar Cadastro"
              onPress={handleCadastro}
              loading={loading}
              iconRight="checkmark-circle-outline"
              style={{ marginTop: 24 }}
            />

            <TouchableOpacity
              onPress={() => navigation.navigate("Login")}
              style={styles.linkContainer}
              activeOpacity={0.7}
            >
              <Text style={styles.linkText}>Já possui uma conta? </Text>
              <Text style={styles.linkDestaque}>Acessar</Text>
            </TouchableOpacity>
          </GlassCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </LiquidBackdrop>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, paddingBottom: 34 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: 48,
    paddingHorizontal: 18,
    paddingBottom: 22,
  },
  btnVoltar: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 14,
  },
  headerInfo: { flex: 1 },
  headerTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: IFPE.white,
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: "rgba(255, 255, 255, 0.72)",
    marginTop: 2,
    fontWeight: "600",
  },
  miniLogoGlass: {
    backgroundColor: "rgba(255, 255, 255, 0.95)",
    paddingHorizontal: 7,
    paddingVertical: 6,
    borderRadius: 12,
  },
  card: {
    marginHorizontal: 16,
    borderRadius: 28,
  },
  sectionHeader: {
    fontSize: 11.5,
    fontWeight: "800",
    color: IFPE.green,
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: "800",
    color: IFPE.inkMuted,
    marginBottom: 6,
    marginTop: 10,
    letterSpacing: 0.6,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: IFPE.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: "rgba(15, 23, 17, 0.12)",
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
  },
  inputWrapperFocado: {
    borderColor: IFPE.green,
    backgroundColor: IFPE.white,
  },
  inputWrapperErro: {
    borderColor: IFPE.red,
    backgroundColor: "#FEF2F2",
  },
  inputIcon: { marginRight: 10 },
  input: {
    flex: 1,
    height: "100%",
    fontSize: 14.5,
    color: IFPE.black,
    fontWeight: "500",
    paddingVertical: 0,
  },
  olhoBtn: { padding: 4 },
  erroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 5,
  },
  erroTexto: { fontSize: 11.5, color: IFPE.red, fontWeight: "600", flex: 1 },
  forcaContainer: { marginTop: 8 },
  barraFundo: {
    height: 4,
    backgroundColor: "#E5ECE7",
    borderRadius: 2,
    overflow: "hidden",
    marginBottom: 4,
  },
  barraPreenchida: { height: "100%", borderRadius: 2 },
  forcaTexto: { fontSize: 11.5, fontWeight: "700" },
  linkContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 18,
    paddingVertical: 4,
  },
  linkText: { fontSize: 14, color: IFPE.inkMuted },
  linkDestaque: { fontSize: 14, color: IFPE.green, fontWeight: "800" },
});
