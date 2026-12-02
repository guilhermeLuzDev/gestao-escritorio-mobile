import React, { useState, useRef } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";
import IfpeLogo from "../components/IfpeLogo";
import LiquidBackdrop from "../components/LiquidBackdrop";
import GlassCard from "../components/GlassCard";
import GlassButton from "../components/GlassButton";
import { IFPE } from "../theme/theme";
import { validarFormularioLogin } from "../utils/validators";
import { isErroDeConexao } from "../services/cacheService";
import { dispararHapticoErro } from "../utils/haptics";

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focado, setFocado] = useState({ email: false, senha: false });
  const [errosCampos, setErrosCampos] = useState({});

  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });
  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  const shakeAnim = useRef(new Animated.Value(0)).current;
  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const { login } = useAuth();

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
    const res = validarFormularioLogin({ email, senha });
    setErrosCampos((prev) => {
      const next = { ...prev };
      if (res.erros[campo]) next[campo] = res.erros[campo];
      else delete next[campo];
      return next;
    });
  };

  const handleLogin = async () => {
    const res = validarFormularioLogin({ email, senha });
    setErrosCampos(res.erros);

    if (!res.valido) {
      dispararHapticoErro();
      mostrarToast(res.primeiroErro || "Preencha todos os campos.", "aviso");
      shake();
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), senha);
    } catch (error) {
      let mensagem = "E-mail ou senha inválidos.";

      if (error.response?.status === 401 || error.response?.status === 403) {
        mensagem = "E-mail ou senha incorretos. Tente novamente.";
      } else if (error.response?.data?.message) {
        mensagem = error.response.data.message;
      } else if (isErroDeConexao(error)) {
        mensagem = "Sem conexão com o servidor. Verifique sua rede ou o backend.";
      }

      dispararHapticoErro();
      mostrarToast(mensagem, "erro");
      shake();
    } finally {
      setLoading(false);
    }
  };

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
          {/* Marca Oficial IFPE em destaque Liquid Glass */}
          <View style={styles.header}>
            <IfpeLogo
              variant="vertical"
              theme="dark"
              moduleSize={11}
              subtitle="Pernambuco"
              glassBadge
            />
            <View style={styles.systemBadge}>
              <View style={styles.systemBadgeDot} />
              <Text style={styles.systemBadgeText}>
                GESTÃO DE MATERIAIS & PATRIMÔNIO
              </Text>
            </View>
          </View>

          {/* Card Liquid Glass do formulário */}
          <GlassCard variant="strong" style={styles.card} contentStyle={{ padding: 24 }}>
            <Text style={styles.cardTitle}>Bem-vindo de volta</Text>
            <Text style={styles.cardSubtitle}>
              Acesse com suas credenciais institucionais
            </Text>

            <Text style={styles.label}>E-MAIL CORPORATIVO</Text>
            <View
              style={[
                styles.inputWrapper,
                focado.email && styles.inputWrapperFocado,
                errosCampos.email && styles.inputWrapperErro,
              ]}
            >
              <Ionicons
                name="mail-outline"
                size={18}
                color={
                  errosCampos.email
                    ? IFPE.red
                    : focado.email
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
                onFocus={() => setFocado((f) => ({ ...f, email: true }))}
                onBlur={() => {
                  setFocado((f) => ({ ...f, email: false }));
                  if (email.trim()) validarCampo("email");
                }}
                autoCapitalize="none"
                keyboardType="email-address"
                placeholder="exemplo@ifpe.edu.br"
                placeholderTextColor="#8B9B90"
                returnKeyType="next"
                selectionColor={IFPE.green}
              />
            </View>
            {renderErro("email")}

            <Text style={styles.label}>SENHA</Text>
            <View
              style={[
                styles.inputWrapper,
                focado.senha && styles.inputWrapperFocado,
                errosCampos.senha && styles.inputWrapperErro,
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={
                  errosCampos.senha
                    ? IFPE.red
                    : focado.senha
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
                onFocus={() => setFocado((f) => ({ ...f, senha: true }))}
                onBlur={() => {
                  setFocado((f) => ({ ...f, senha: false }));
                  if (senha) validarCampo("senha");
                }}
                secureTextEntry={!senhaVisivel}
                placeholder="Digite sua senha"
                placeholderTextColor="#8B9B90"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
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

            <Animated.View
              style={{ transform: [{ translateX: shakeAnim }], marginTop: 24 }}
            >
              <GlassButton
                title="Acessar Sistema"
                onPress={handleLogin}
                loading={loading}
                iconRight="arrow-forward"
              />
            </Animated.View>

            <View style={styles.divider}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>Novo por aqui?</Text>
              <View style={styles.dividerLine} />
            </View>

            <TouchableOpacity
              onPress={() => navigation.navigate("Cadastro")}
              style={styles.linkContainer}
              activeOpacity={0.7}
            >
              <Text style={styles.linkText}>Não possui conta? </Text>
              <Text style={styles.linkDestaque}>Cadastre-se</Text>
            </TouchableOpacity>
          </GlassCard>

          <Text style={styles.footerText}>
            IFPE • Instituto Federal de Pernambuco • v2.2
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </LiquidBackdrop>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    paddingTop: 48,
    paddingBottom: 36,
  },
  header: {
    alignItems: "center",
    paddingBottom: 24,
  },
  systemBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.11)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.2)",
  },
  systemBadgeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: IFPE.greenLight,
  },
  systemBadgeText: {
    color: "rgba(255, 255, 255, 0.92)",
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 0.7,
  },
  card: {
    marginHorizontal: 18,
    borderRadius: 28,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: "900",
    color: IFPE.black,
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 13,
    color: IFPE.inkMuted,
    marginBottom: 20,
  },
  label: {
    fontSize: 11,
    fontWeight: "800",
    color: IFPE.inkMuted,
    marginBottom: 6,
    marginTop: 12,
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
    height: 50,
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
    fontSize: 15,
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
  divider: { flexDirection: "row", alignItems: "center", marginVertical: 20 },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: "rgba(15, 23, 17, 0.1)",
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    color: IFPE.inkSubtle,
    fontWeight: "600",
  },
  linkContainer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 4,
  },
  linkText: { fontSize: 14, color: IFPE.inkMuted },
  linkDestaque: { fontSize: 14, color: IFPE.green, fontWeight: "800" },
  footerText: {
    textAlign: "center",
    color: "rgba(255, 255, 255, 0.55)",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 22,
  },
});
