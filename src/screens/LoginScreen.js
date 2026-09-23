import React, { useState, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ActivityIndicator, Animated,
  KeyboardAvoidingView, Platform, ScrollView,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import Toast from '../components/Toast';

export default function LoginScreen({ navigation }) {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focado, setFocado] = useState({ email: false, senha: false });

  const [toast, setToast] = useState({ visivel: false, tipo: 'info', mensagem: '' });
  const mostrarToast = (mensagem, tipo = 'erro') => setToast({ visivel: true, tipo, mensagem });

  // Animação de shake no botão quando falha
  const shakeAnim = useRef(new Animated.Value(0)).current;
  const shake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 8,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 6,  duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -6, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0,  duration: 60, useNativeDriver: true }),
    ]).start();
  };

  const { login } = useAuth();

  const handleLogin = async () => {
    if (!email || !senha) {
      mostrarToast('Preencha todos os campos.', 'aviso');
      shake();
      return;
    }

    setLoading(true);
    try {
      await login(email, senha);
    } catch (error) {
      let mensagem = "E-mail ou senha inválidos.";
      
      if (error.response?.status === 401 || error.response?.status === 403) {
        mensagem = "E-mail ou senha incorretos. Tente novamente.";
      } else if (error.response?.data?.message) {
        mensagem = error.response.data.message;
      } else if (error.message && error.message.includes("Network Error")) {
        mensagem = "Erro de conexão com o servidor. Verifique o backend.";
      }

      mostrarToast(mensagem, 'erro');
      shake();
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#0f172a' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      enabled={Platform.OS === 'ios'}
    >
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
      <Toast
        visivel={toast.visivel}
        tipo={toast.tipo}
        mensagem={toast.mensagem}
        onFechar={() => setToast(t => ({ ...t, visivel: false }))}
      />

      <ScrollView
        contentContainerStyle={styles.container}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bounces={false}
      >
        {/* Cabeçalho Slate 900 com brilho moderno */}
        <View style={styles.header}>
          <View style={styles.iconCircleOuter}>
            <View style={styles.iconCircle}>
              <Ionicons name="cube" size={36} color="#38bdf8" />
            </View>
          </View>
          <Text style={styles.appNome}>Gestão de Bens</Text>
          <Text style={styles.appSubtitulo}>Controle de Materiais & Patrimônios</Text>
        </View>

        {/* Card do formulário */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Bem-vindo de volta</Text>
          <Text style={styles.cardSubtitle}>Entre com suas credenciais de acesso</Text>

          {/* Campo e-mail */}
          <Text style={styles.label}>E-MAIL CORPORATIVO</Text>
          <View style={[styles.inputWrapper, focado.email && styles.inputWrapperFocado]}>
            <Ionicons
              name="mail-outline"
              size={18}
              color={focado.email ? '#2563eb' : '#94a3b8'}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              onFocus={() => setFocado(f => ({ ...f, email: true }))}
              onBlur={() => setFocado(f => ({ ...f, email: false }))}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="exemplo@ifpe.edu.br"
              placeholderTextColor="#94a3b8"
              returnKeyType="next"
              selectionColor="#2563eb"
            />
          </View>

          {/* Campo senha */}
          <Text style={styles.label}>SENHA</Text>
          <View style={[styles.inputWrapper, focado.senha && styles.inputWrapperFocado]}>
            <Ionicons
              name="lock-closed-outline"
              size={18}
              color={focado.senha ? '#2563eb' : '#94a3b8'}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={senha}
              onChangeText={setSenha}
              onFocus={() => setFocado(f => ({ ...f, senha: true }))}
              onBlur={() => setFocado(f => ({ ...f, senha: false }))}
              secureTextEntry={!senhaVisivel}
              placeholder="Digite sua senha"
              placeholderTextColor="#94a3b8"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              selectionColor="#2563eb"
            />
            <TouchableOpacity
              onPress={() => setSenhaVisivel(v => !v)}
              style={styles.olhoBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons
                name={senhaVisivel ? 'eye-outline' : 'eye-off-outline'}
                size={20}
                color="#94a3b8"
              />
            </TouchableOpacity>
          </View>

          {/* Botão com shake */}
          <Animated.View style={{ transform: [{ translateX: shakeAnim }], marginTop: 24 }}>
            <TouchableOpacity
              style={[styles.button, loading && styles.buttonDisabled]}
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.85}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <View style={styles.buttonInner}>
                  <Text style={styles.buttonText}>Acessar Sistema</Text>
                  <Ionicons name="arrow-forward" size={18} color="#fff" style={{ marginLeft: 8 }} />
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>Novo por aqui?</Text>
            <View style={styles.dividerLine} />
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate('Cadastro')}
            style={styles.linkContainer}
            activeOpacity={0.7}
          >
            <Text style={styles.linkText}>Não possui conta? </Text>
            <Text style={styles.linkDestaque}>Cadastre-se</Text>
          </TouchableOpacity>

        </View>

        <Text style={styles.footerText}>IF Escritório • v2.0</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0f172a',
    paddingTop: 36,
    paddingBottom: 36,
  },

  // Cabeçalho
  header: {
    alignItems: 'center',
    paddingBottom: 24,
  },
  iconCircleOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(56, 189, 248, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(56, 189, 248, 0.25)',
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#1e293b',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  appNome: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  appSubtitulo: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 4,
    fontWeight: '500',
  },

  // Card do formulário
  card: {
    backgroundColor: '#ffffff',
    marginHorizontal: 18,
    borderRadius: 24,
    padding: 24,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0f172a',
    marginBottom: 2,
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#64748b',
    marginBottom: 20,
  },

  // Labels e inputs
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
    marginTop: 12,
    letterSpacing: 0.6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8fafc',
    borderWidth: 1.5,
    borderColor: '#e2e8f0',
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
  },
  inputWrapperFocado: {
    borderColor: '#2563eb',
    backgroundColor: '#ffffff',
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 15,
    color: '#0f172a',
    fontWeight: '500',
    paddingVertical: 0,
  },
  olhoBtn: {
    padding: 4,
  },

  // Botão
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 14,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  buttonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },

  // Divisor
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#e2e8f0',
  },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '500',
  },

  // Link
  linkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 4,
  },
  linkText: {
    fontSize: 14,
    color: '#64748b',
  },
  linkDestaque: {
    fontSize: 14,
    color: '#2563eb',
    fontWeight: '700',
  },

  footerText: {
    textAlign: 'center',
    color: '#475569',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 20,
  },
});