import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  ScrollView,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";
import OfflineBanner from "../components/OfflineBanner";
import LiquidBackdrop from "../components/LiquidBackdrop";
import GlassCard from "../components/GlassCard";
import GlassButton from "../components/GlassButton";
import IfpeLogo from "../components/IfpeLogo";
import { IFPE, GREEN_GLOW_SHADOW } from "../theme/theme";
import { mascaraTelefone, mascaraCPF } from "../utils/masks";
import { validarFormularioPerfil } from "../utils/validators";
import {
  CACHE_KEYS,
  salvarCache,
  lerCache,
  isErroDeConexao,
} from "../services/cacheService";
import { dispararHapticoSucesso, dispararHapticoErro } from "../utils/haptics";

export default function ProfileScreen() {
  const { usuario, logout, updateUsuario } = useAuth();
  const [modalSair, setModalSair] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [cpf, setCpf] = useState("");
  const [novaSenha, setNovaSenha] = useState("");
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [loading, setLoading] = useState(false);
  const [carregandoDados, setCarregandoDados] = useState(false);
  const [camposFocados, setCamposFocados] = useState({});
  const [errosCampos, setErrosCampos] = useState({});
  const [modoOffline, setModoOffline] = useState(false);
  const [cacheUpdatedAt, setCacheUpdatedAt] = useState(null);
  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });

  const isAdm = usuario?.role === "ROLE_ADM";
  const usuarioIdAtual =
    usuario?.id ||
    usuario?.usuarioId ||
    usuario?.idUsuario ||
    usuario?.userId ||
    null;

  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  const preencherFormulario = (dados) => {
    if (!dados) return;
    setNome(dados.nome || "");
    setEmail(dados.email || "");
    setTelefone(dados.telefone ? mascaraTelefone(dados.telefone) : "");
    setCpf(dados.cpf ? mascaraCPF(dados.cpf) : "");
  };

  useEffect(() => {
    preencherFormulario(usuario);
  }, [usuario?.id]);

  // Carrega dados completos do usuário (incluindo CPF e telefone reais do backend)
  const carregarPerfilCompleto = useCallback(async () => {
    if (!usuarioIdAtual) return;
    setCarregandoDados(true);
    try {
      const response = await api.get(`/usuario/${usuarioIdAtual}`);
      const dados = response.data;
      preencherFormulario(dados);
      setModoOffline(false);
      await salvarCache(CACHE_KEYS.PERFIL, dados);
      if (updateUsuario) {
        await updateUsuario({
          nome: dados.nome,
          email: dados.email,
          telefone: dados.telefone,
          cpf: dados.cpf,
        });
      }
    } catch (error) {
      if (isErroDeConexao(error)) {
        const cache = await lerCache(CACHE_KEYS.PERFIL);
        if (cache?.data) {
          preencherFormulario(cache.data);
          setModoOffline(true);
          setCacheUpdatedAt(cache.updatedAt);
        }
      }
    } finally {
      setCarregandoDados(false);
    }
  }, [usuarioIdAtual]);

  useFocusEffect(
    useCallback(() => {
      carregarPerfilCompleto();
    }, [carregarPerfilCompleto])
  );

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
    const res = validarFormularioPerfil({
      nome,
      email,
      telefone,
      cpf,
      novaSenha,
    });
    setErrosCampos((prev) => {
      const next = { ...prev };
      if (res.erros[campo]) next[campo] = res.erros[campo];
      else delete next[campo];
      return next;
    });
  };

  const handleSalvar = async () => {
    if (!usuarioIdAtual) {
      mostrarToast("Não foi possível identificar o usuário.", "erro");
      return;
    }

    const res = validarFormularioPerfil({
      nome,
      email,
      telefone,
      cpf,
      novaSenha,
    });
    setErrosCampos(res.erros);
    if (!res.valido) {
      dispararHapticoErro();
      mostrarToast(res.primeiroErro || "Revise os dados informados.", "aviso");
      return;
    }

    setLoading(true);
    try {
      const cpfLimpo = cpf.replace(/\D/g, "") || null;
      const payload = {
        nome: nome.trim(),
        email: email.trim(),
        telefone: telefone.replace(/\D/g, "") || null,
        cpf: cpfLimpo,
      };

      if (novaSenha.trim()) {
        payload.senha = novaSenha.trim();
      }

      const response = await api.put(`/usuario/${usuarioIdAtual}`, payload);
      const usuarioAtualizado = response.data || { ...usuario, ...payload };

      await salvarCache(CACHE_KEYS.PERFIL, usuarioAtualizado);
      if (updateUsuario) {
        await updateUsuario(usuarioAtualizado);
      }

      setNovaSenha("");
      dispararHapticoSucesso();
      mostrarToast("Perfil atualizado com sucesso!", "sucesso");
    } catch (error) {
      dispararHapticoErro();
      const msg = isErroDeConexao(error)
        ? "Sem conexão com o servidor. Dados validados localmente — tente novamente ao reconectar."
        : error.response?.data?.message || "Não foi possível atualizar o perfil.";
      mostrarToast(msg, "erro");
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
    <LiquidBackdrop variant="light">
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        enabled={Platform.OS === "ios"}
      >
        <Toast
          visivel={toast.visivel}
          tipo={toast.tipo}
          mensagem={toast.mensagem}
          onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
        />

        {modoOffline && (
          <OfflineBanner
            updatedAt={cacheUpdatedAt}
            onTentarNovamente={carregarPerfilCompleto}
          />
        )}

        {/* Modal de Confirmação de Saída Liquid Glass */}
        <Modal
          visible={modalSair}
          transparent
          animationType="fade"
          onRequestClose={() => setModalSair(false)}
        >
          <View style={styles.modalOverlay}>
            <GlassCard variant="strong" style={styles.modalCard}>
              <View style={styles.modalIconBox}>
                <Ionicons name="log-out-outline" size={30} color={IFPE.red} />
              </View>
              <Text style={styles.modalTitulo}>Sair da Conta</Text>
              <Text style={styles.modalMensagem}>
                Tem certeza que deseja encerrar sua sessão no IFPE Patrimônio?
                Você precisará entrar novamente.
              </Text>
              <View style={styles.modalBotoes}>
                <TouchableOpacity
                  style={styles.btnModalCancelar}
                  onPress={() => setModalSair(false)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.btnModalCancelarText}>Cancelar</Text>
                </TouchableOpacity>
                <GlassButton
                  variant="danger"
                  title="Sim, Sair"
                  onPress={logout}
                  style={{ flex: 1, height: 48 }}
                />
              </View>
            </GlassCard>
          </View>
        </Modal>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Card Hero do Usuário */}
          <GlassCard
            variant="strong"
            style={styles.heroCard}
            contentStyle={{ alignItems: "center", paddingVertical: 24 }}
          >
            <View style={styles.avatarRing}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>
                  {(nome || usuario?.nome || "U").charAt(0).toUpperCase()}
                </Text>
              </View>
            </View>

            <Text style={styles.heroNome}>
              {nome || usuario?.nome || "Usuário"}
            </Text>
            <Text style={styles.heroEmail}>
              {email || usuario?.email || "sem e-mail cadastrado"}
            </Text>

            <View
              style={[
                styles.badgeRole,
                isAdm ? styles.badgeAdm : styles.badgeColab,
              ]}
            >
              <Ionicons
                name={isAdm ? "shield-checkmark" : "person"}
                size={13}
                color={isAdm ? IFPE.green : IFPE.greenDark}
                style={{ marginRight: 5 }}
              />
              <Text
                style={[
                  styles.badgeRoleText,
                  isAdm ? styles.badgeAdmText : styles.badgeColabText,
                ]}
              >
                {isAdm ? "ADMINISTRADOR IFPE" : "COLABORADOR IFPE"}
              </Text>
            </View>
          </GlassCard>

          {/* Card Dados Cadastrais */}
          <GlassCard variant="light" style={styles.card}>
            <View style={styles.sectionHeaderBox}>
              <Ionicons
                name="create-outline"
                size={18}
                color={IFPE.green}
                style={{ marginRight: 8 }}
              />
              <Text style={styles.sectionHeaderTitle}>DADOS CADASTRAIS</Text>
              {carregandoDados && (
                <ActivityIndicator
                  size="small"
                  color={IFPE.green}
                  style={{ marginLeft: "auto" }}
                />
              )}
            </View>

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
                  validarCampo("nome");
                }}
                placeholder="Digite seu nome"
                placeholderTextColor={IFPE.inkSubtle}
                maxLength={100}
                selectionColor={IFPE.green}
              />
            </View>
            {renderErro("nome")}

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
                  validarCampo("email");
                }}
                placeholder="Digite seu e-mail"
                placeholderTextColor={IFPE.inkSubtle}
                keyboardType="email-address"
                autoCapitalize="none"
                selectionColor={IFPE.green}
              />
            </View>
            {renderErro("email")}

            <Text style={styles.label}>CPF</Text>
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
                  validarCampo("cpf");
                }}
                placeholder="000.000.000-00"
                placeholderTextColor={IFPE.inkSubtle}
                keyboardType="numeric"
                maxLength={14}
                selectionColor={IFPE.green}
              />
            </View>
            {renderErro("cpf")}

            <Text style={styles.label}>TELEFONE</Text>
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
                  validarCampo("telefone");
                }}
                placeholder="(81) 90000-0000"
                placeholderTextColor={IFPE.inkSubtle}
                keyboardType="phone-pad"
                maxLength={15}
                selectionColor={IFPE.green}
              />
            </View>
            {renderErro("telefone")}

            <Text style={styles.label}>NOVA SENHA (OPCIONAL)</Text>
            <View
              style={[
                styles.inputWrapper,
                camposFocados.novaSenha && styles.inputWrapperFocado,
                errosCampos.novaSenha && styles.inputWrapperErro,
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={
                  errosCampos.novaSenha
                    ? IFPE.red
                    : camposFocados.novaSenha
                    ? IFPE.green
                    : IFPE.inkSubtle
                }
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.input}
                value={novaSenha}
                onChangeText={(v) => {
                  setNovaSenha(v);
                  limparErro("novaSenha");
                }}
                onFocus={() =>
                  setCamposFocados((f) => ({ ...f, novaSenha: true }))
                }
                onBlur={() => {
                  setCamposFocados((f) => ({ ...f, novaSenha: false }));
                  validarCampo("novaSenha");
                }}
                placeholder="Deixe em branco para manter a atual"
                placeholderTextColor={IFPE.inkSubtle}
                secureTextEntry={!senhaVisivel}
                selectionColor={IFPE.green}
              />
              <TouchableOpacity
                onPress={() => setSenhaVisivel((v) => !v)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={senhaVisivel ? "eye-outline" : "eye-off-outline"}
                  size={19}
                  color={IFPE.inkSubtle}
                />
              </TouchableOpacity>
            </View>
            {renderErro("novaSenha")}

            <GlassButton
              title="SALVAR ALTERAÇÕES"
              iconLeft="checkmark-sharp"
              loading={loading}
              onPress={handleSalvar}
              style={{ marginTop: 22 }}
            />
          </GlassCard>

          {/* Card Encerrar Sessão */}
          <GlassCard noPadding style={styles.cardLogout}>
            <TouchableOpacity
              style={styles.btnLogout}
              onPress={() => setModalSair(true)}
              activeOpacity={0.8}
            >
              <View style={styles.btnLogoutLeft}>
                <View style={styles.btnLogoutIconBox}>
                  <Ionicons name="log-out-outline" size={20} color={IFPE.red} />
                </View>
                <View>
                  <Text style={styles.btnLogoutText}>Encerrar Sessão</Text>
                  <Text style={styles.btnLogoutSub}>
                    Desconectar deste dispositivo
                  </Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={18} color={IFPE.red} />
            </TouchableOpacity>
          </GlassCard>

          {/* Rodapé Institucional IFPE */}
          <GlassCard
            variant="light"
            style={styles.institutionalCard}
            contentStyle={styles.institutionalContent}
          >
            <IfpeLogo
              variant="horizontal"
              moduleSize={5.5}
              subtitle="Pernambuco"
            />
            <Text style={styles.footerVersion}>
              Gestão Patrimonial •{" "}
              {isAdm ? "Administrador" : "Colaborador"}
            </Text>
          </GlassCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </LiquidBackdrop>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: 16, paddingBottom: 112 },
  heroCard: {
    marginBottom: 16,
  },
  avatarRing: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: IFPE.greenSoft,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: IFPE.greenBorder,
    marginBottom: 12,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: IFPE.green,
    justifyContent: "center",
    alignItems: "center",
    ...GREEN_GLOW_SHADOW,
  },
  avatarText: { fontSize: 30, fontWeight: "900", color: IFPE.white },
  heroNome: {
    fontSize: 20,
    fontWeight: "900",
    color: IFPE.black,
    textAlign: "center",
  },
  heroEmail: {
    fontSize: 13,
    color: IFPE.inkMuted,
    marginTop: 2,
    marginBottom: 12,
  },
  badgeRole: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 13,
    paddingVertical: 5.5,
    borderRadius: 20,
    borderWidth: 1,
  },
  badgeAdm: { backgroundColor: IFPE.greenSoft, borderColor: IFPE.greenBorder },
  badgeAdmText: {
    color: IFPE.green,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  badgeColab: {
    backgroundColor: "rgba(11, 38, 17, 0.08)",
    borderColor: "rgba(33, 118, 48, 0.25)",
  },
  badgeColabText: {
    color: IFPE.greenDark,
    fontSize: 11,
    fontWeight: "900",
    letterSpacing: 0.5,
  },
  card: {
    marginBottom: 16,
  },
  sectionHeaderBox: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: IFPE.borderNeutral,
  },
  sectionHeaderTitle: {
    fontSize: 12,
    fontWeight: "900",
    color: IFPE.green,
    letterSpacing: 0.9,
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
    backgroundColor: "rgba(255, 255, 255, 0.72)",
    borderWidth: 1.5,
    borderColor: IFPE.glassBorder,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 48,
  },
  inputWrapperFocado: { borderColor: IFPE.green, backgroundColor: IFPE.white },
  inputWrapperErro: {
    borderColor: IFPE.red,
    backgroundColor: "rgba(205, 25, 30, 0.06)",
  },
  inputIcon: { marginRight: 10 },
  input: {
    flex: 1,
    height: "100%",
    paddingVertical: 0,
    fontSize: 14.5,
    color: IFPE.black,
    fontWeight: "600",
  },
  erroRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 5,
  },
  erroTexto: { fontSize: 11.5, color: IFPE.red, fontWeight: "700", flex: 1 },
  cardLogout: {
    borderColor: IFPE.redBorder,
    marginBottom: 16,
  },
  btnLogout: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  btnLogoutLeft: { flexDirection: "row", alignItems: "center" },
  btnLogoutIconBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: IFPE.redSoft,
    borderWidth: 1,
    borderColor: IFPE.redBorder,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  btnLogoutText: { fontSize: 14.5, fontWeight: "800", color: IFPE.red },
  btnLogoutSub: { fontSize: 12, color: IFPE.inkMuted, marginTop: 1 },
  institutionalCard: {
    marginBottom: 8,
  },
  institutionalContent: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 14,
  },
  footerVersion: {
    fontSize: 11.5,
    fontWeight: "700",
    color: IFPE.inkMuted,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(6, 21, 9, 0.65)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
  },
  modalIconBox: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: IFPE.redSoft,
    borderWidth: 1,
    borderColor: IFPE.redBorder,
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 14,
  },
  modalTitulo: {
    fontSize: 19,
    fontWeight: "900",
    color: IFPE.black,
    marginBottom: 8,
    textAlign: "center",
  },
  modalMensagem: {
    fontSize: 13.5,
    color: IFPE.inkMuted,
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 22,
  },
  modalBotoes: { flexDirection: "row", width: "100%", gap: 12 },
  btnModalCancelar: {
    flex: 1,
    height: 48,
    borderRadius: 16,
    backgroundColor: IFPE.canvasLight,
    borderWidth: 1,
    borderColor: IFPE.borderNeutral,
    justifyContent: "center",
    alignItems: "center",
  },
  btnModalCancelarText: {
    color: IFPE.inkMuted,
    fontSize: 14.5,
    fontWeight: "800",
  },
});
