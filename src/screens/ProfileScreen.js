import React, { useEffect, useState } from "react";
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
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import Toast from "../components/Toast";

export default function ProfileScreen() {
  const { usuario, logout, updateUsuario } = useAuth();
  const [modalSair, setModalSair] = useState(false);
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [loading, setLoading] = useState(false);
  const [camposFocados, setCamposFocados] = useState({});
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

  useEffect(() => {
    setNome(usuario?.nome || "");
    setEmail(usuario?.email || "");
    setTelefone(usuario?.telefone || "");
  }, [usuario]);

  const mascaraTelefone = (valor) => {
    return valor
      .replace(/\D/g, "")
      .replace(/(\d{2})(\d)/, "($1) $2")
      .replace(/(\d{5})(\d{1,4})$/, "$1-$2")
      .slice(0, 15);
  };

  const validar = () => {
    if (!nome.trim() || !email.trim()) {
      mostrarToast("Preencha nome e e-mail.", "aviso");
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      mostrarToast("Digite um e-mail válido.", "aviso");
      return false;
    }

    const telefoneLimpo = telefone.replace(/\D/g, "");
    if (
      telefoneLimpo &&
      (telefoneLimpo.length < 10 || telefoneLimpo.length > 11)
    ) {
      mostrarToast("Digite um telefone válido com DDD.", "aviso");
      return false;
    }

    return true;
  };

  const handleSalvar = async () => {
    const idUsuario =
      usuario?.id ||
      usuario?.usuarioId ||
      usuario?.idUsuario ||
      usuario?.userId ||
      null;

    if (!idUsuario) {
      mostrarToast("Não foi possível identificar o usuário.", "erro");
      return;
    }

    if (!validar()) return;

    setLoading(true);
    try {
      const payload = {
        nome: nome.trim(),
        email: email.trim(),
        telefone: telefone.replace(/\D/g, "") || null,
      };

      const response = await api.put(`/usuario/${idUsuario}`, payload);
      const usuarioAtualizado = response.data || { ...usuario, ...payload };

      if (updateUsuario) {
        await updateUsuario(usuarioAtualizado);
      }

      mostrarToast("Perfil atualizado com sucesso!", "sucesso");
    } catch (error) {
      const msg =
        error.response?.data?.message || "Não foi possível atualizar o perfil.";
      mostrarToast(msg, "erro");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: "#f8fafc" }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Toast
        visivel={toast.visivel}
        tipo={toast.tipo}
        mensagem={toast.mensagem}
        onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
      />

      {/* Modal Moderno de Confirmação de Saída */}
      <Modal visible={modalSair} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalIconBox}>
              <Ionicons name="log-out-outline" size={32} color="#ef4444" />
            </View>
            <Text style={styles.modalTitulo}>Sair da Conta</Text>
            <Text style={styles.modalMensagem}>
              Tem certeza que deseja encerrar sua sessão? Você precisará entrar novamente.
            </Text>
            <View style={styles.modalBotoes}>
              <TouchableOpacity
                style={styles.btnModalCancelar}
                onPress={() => setModalSair(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.btnModalCancelarText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.btnModalConfirmar} 
                onPress={logout}
                activeOpacity={0.85}
              >
                <Text style={styles.btnModalConfirmarText}>Sim, Sair</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Card Hero do Usuário */}
        <View style={styles.heroCard}>
          <View style={styles.avatarRing}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>
                {usuario?.nome?.charAt(0).toUpperCase() ?? "U"}
              </Text>
            </View>
          </View>

          <Text style={styles.heroNome}>{usuario?.nome || "Usuário"}</Text>
          <Text style={styles.heroEmail}>{usuario?.email || "sem e-mail cadastrado"}</Text>

          <View
            style={[
              styles.badgeRole,
              isAdm ? styles.badgeAdm : styles.badgeColab,
            ]}
          >
            <Ionicons 
              name={isAdm ? "shield-checkmark" : "person"} 
              size={13} 
              color={isAdm ? "#1d4ed8" : "#047857"} 
              style={{ marginRight: 5 }}
            />
            <Text
              style={[
                styles.badgeRoleText,
                isAdm ? styles.badgeAdmText : styles.badgeColabText,
              ]}
            >
              {isAdm ? "ADMINISTRADOR" : "COLABORADOR"}
            </Text>
          </View>
        </View>

        {/* Card Formulário de Edição */}
        <View style={styles.card}>
          <View style={styles.sectionHeaderBox}>
            <Ionicons name="create-outline" size={18} color="#2563eb" style={{ marginRight: 8 }} />
            <Text style={styles.sectionHeaderTitle}>DADOS CADASTRAIS</Text>
          </View>

          <Text style={styles.label}>NOME COMPLETO</Text>
          <View style={[styles.inputWrapper, camposFocados.nome && styles.inputWrapperFocado]}>
            <Ionicons
              name="person-outline"
              size={18}
              color={camposFocados.nome ? "#2563eb" : "#94a3b8"}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={nome}
              onChangeText={setNome}
              onFocus={() => setCamposFocados((f) => ({ ...f, nome: true }))}
              onBlur={() => setCamposFocados((f) => ({ ...f, nome: false }))}
              placeholder="Digite seu nome"
              placeholderTextColor="#94a3b8"
            />
          </View>

          <Text style={styles.label}>E-MAIL</Text>
          <View style={[styles.inputWrapper, camposFocados.email && styles.inputWrapperFocado]}>
            <Ionicons
              name="mail-outline"
              size={18}
              color={camposFocados.email ? "#2563eb" : "#94a3b8"}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              onFocus={() => setCamposFocados((f) => ({ ...f, email: true }))}
              onBlur={() => setCamposFocados((f) => ({ ...f, email: false }))}
              placeholder="Digite seu e-mail"
              placeholderTextColor="#94a3b8"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>

          <Text style={styles.label}>TELEFONE</Text>
          <View style={[styles.inputWrapper, camposFocados.telefone && styles.inputWrapperFocado]}>
            <Ionicons
              name="call-outline"
              size={18}
              color={camposFocados.telefone ? "#2563eb" : "#94a3b8"}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={telefone}
              onChangeText={(v) => setTelefone(mascaraTelefone(v))}
              onFocus={() => setCamposFocados((f) => ({ ...f, telefone: true }))}
              onBlur={() => setCamposFocados((f) => ({ ...f, telefone: false }))}
              placeholder="(81) 90000-0000"
              placeholderTextColor="#94a3b8"
              keyboardType="phone-pad"
            />
          </View>

          <TouchableOpacity
            style={[styles.btnSalvar, loading && styles.btnSalvarDisabled]}
            onPress={handleSalvar}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <View style={styles.btnSalvarInner}>
                <Ionicons name="checkmark-sharp" size={18} color="#fff" style={{ marginRight: 6 }} />
                <Text style={styles.btnSalvarText}>SALVAR ALTERAÇÕES</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Card Opções de Conta & Logout */}
        <View style={styles.cardLogout}>
          <TouchableOpacity
            style={styles.btnLogout}
            onPress={() => setModalSair(true)}
            activeOpacity={0.8}
          >
            <View style={styles.btnLogoutLeft}>
              <View style={styles.btnLogoutIconBox}>
                <Ionicons name="log-out-outline" size={20} color="#ef4444" />
              </View>
              <View>
                <Text style={styles.btnLogoutText}>Encerrar Sessão</Text>
                <Text style={styles.btnLogoutSub}>Desconectar deste dispositivo</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        <Text style={styles.footerVersion}>IF Escritório • Conectado como {isAdm ? "Administrador" : "Colaborador"}</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    padding: 16,
    paddingBottom: 36,
  },

  // Hero Card
  heroCard: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    alignItems: "center",
    paddingVertical: 26,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: 16,
  },
  avatarRing: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: "#eff6ff",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 2,
    borderColor: "#bfdbfe",
    marginBottom: 12,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#2563eb",
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    fontSize: 30,
    fontWeight: "800",
    color: "#ffffff",
  },
  heroNome: {
    fontSize: 20,
    fontWeight: "800",
    color: "#0f172a",
    textAlign: "center",
  },
  heroEmail: {
    fontSize: 13,
    color: "#64748b",
    marginTop: 2,
    marginBottom: 12,
  },
  badgeRole: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  badgeAdm: {
    backgroundColor: "#dbeafe",
  },
  badgeAdmText: {
    color: "#1d4ed8",
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
  badgeColab: {
    backgroundColor: "#d1fae5",
  },
  badgeColabText: {
    color: "#047857",
    fontSize: 11.5,
    fontWeight: "700",
    letterSpacing: 0.4,
  },

  // Card Formulário
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowColor: "#0f172a",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: 16,
  },
  sectionHeaderBox: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  sectionHeaderTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: "#2563eb",
    letterSpacing: 0.8,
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
  btnSalvar: {
    backgroundColor: "#2563eb",
    borderRadius: 14,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    marginTop: 22,
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  btnSalvarDisabled: {
    opacity: 0.65,
  },
  btnSalvarInner: {
    flexDirection: "row",
    alignItems: "center",
  },
  btnSalvarText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: 0.4,
  },

  // Card Logout
  cardLogout: {
    backgroundColor: "#ffffff",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#fee2e2",
    overflow: "hidden",
    shadowColor: "#ef4444",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
    marginBottom: 20,
  },
  btnLogout: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 16,
  },
  btnLogoutLeft: {
    flexDirection: "row",
    alignItems: "center",
  },
  btnLogoutIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#fef2f2",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  btnLogoutText: {
    fontSize: 14.5,
    fontWeight: "700",
    color: "#ef4444",
  },
  btnLogoutSub: {
    fontSize: 12,
    color: "#94a3b8",
    marginTop: 1,
  },

  // Modal Sair
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.6)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 24,
    width: "100%",
    maxWidth: 360,
    alignItems: "center",
    elevation: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
  },
  modalIconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#fef2f2",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 14,
  },
  modalTitulo: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0f172a",
    marginBottom: 8,
  },
  modalMensagem: {
    fontSize: 13.5,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 22,
  },
  modalBotoes: {
    flexDirection: "row",
    width: "100%",
    gap: 12,
  },
  btnModalCancelar: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  btnModalCancelarText: {
    color: "#475569",
    fontWeight: "700",
    fontSize: 14,
  },
  btnModalConfirmar: {
    flex: 1,
    backgroundColor: "#ef4444",
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
    shadowColor: "#ef4444",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  btnModalConfirmarText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 14,
  },

  footerVersion: {
    textAlign: "center",
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "500",
  },
});
