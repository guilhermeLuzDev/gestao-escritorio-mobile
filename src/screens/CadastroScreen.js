import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, ScrollView, ActivityIndicator,
  KeyboardAvoidingView, Platform, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import Toast from '../components/Toast';

export default function CadastroScreen({ navigation }) {
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [senhaVisivel, setSenhaVisivel] = useState(false);
  const [telefone, setTelefone] = useState('');
  const [loading, setLoading] = useState(false);
  const [camposFocados, setCamposFocados] = useState({});

  const [toast, setToast] = useState({ visivel: false, tipo: 'info', mensagem: '' });
  const mostrarToast = (mensagem, tipo = 'erro') => setToast({ visivel: true, tipo, mensagem });

  // Máscaras
  const mascaraCPF = (valor) => {
    return valor
      .replace(/\D/g, '')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2')
      .slice(0, 14);
  };

  const mascaraTelefone = (valor) => {
    return valor
      .replace(/\D/g, '')
      .replace(/(\d{2})(\d)/, '($1) $2')
      .replace(/(\d{5})(\d{1,4})$/, '$1-$2')
      .slice(0, 15);
  };

  const validar = () => {
    if (!nome.trim() || !cpf || !email || !senha) {
      mostrarToast('Preencha todos os campos obrigatórios (*).', 'aviso');
      return false;
    }

    if (nome.trim().length < 3) {
      mostrarToast('O nome deve ter pelo menos 3 caracteres.', 'aviso');
      return false;
    }

    const cpfLimpo = cpf.replace(/\D/g, '');
    if (cpfLimpo.length !== 11) {
      mostrarToast('CPF inválido. Digite os 11 dígitos.', 'aviso');
      return false;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      mostrarToast('Digite um e-mail corporativo válido.', 'aviso');
      return false;
    }

    if (senha.length < 6) {
      mostrarToast('A senha deve ter pelo menos 6 caracteres.', 'aviso');
      return false;
    }

    if (!/[A-Z]/.test(senha)) {
      mostrarToast('A senha deve ter pelo menos uma letra maiúscula.', 'aviso');
      return false;
    }

    if (!/[0-9]/.test(senha)) {
      mostrarToast('A senha deve ter pelo menos um número.', 'aviso');
      return false;
    }

    if (telefone) {
      const telLimpo = telefone.replace(/\D/g, '');
      if (telLimpo.length < 10 || telLimpo.length > 11) {
        mostrarToast('Telefone inválido. Digite DDD + número.', 'aviso');
        return false;
      }
    }

    return true;
  };

  const handleCadastro = async () => {
    if (!validar()) return;

    setLoading(true);
    try {
      await api.post('/usuario', {
        nome: nome.trim(),
        cpf: cpf.replace(/\D/g, ''),
        email,
        senha,
        telefone: telefone.replace(/\D/g, '') || null,
        tipo: 'COLABORADOR',
      });

      mostrarToast('Conta criada com sucesso! Faça login.', 'sucesso');
      setTimeout(() => navigation.navigate('Login'), 1500);

    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.message || 'Não foi possível criar a conta. Verifique os dados.';
      mostrarToast(msg, 'erro');
    } finally {
      setLoading(false);
    }
  };

  const forcaSenha = () => {
    if (!senha) return { nivel: 0, label: '', cor: '#e2e8f0', barra: '0%' };
    if (senha.length >= 6 && /[A-Z]/.test(senha) && /[0-9]/.test(senha)) {
      return { nivel: 3, label: '✓ Senha forte', cor: '#10b981', barra: '100%' };
    }
    if (senha.length >= 6) {
      return { nivel: 2, label: '⚠ Adicione maiúscula e número', cor: '#f59e0b', barra: '60%' };
    }
    return { nivel: 1, label: '✗ Mínimo 6 caracteres', cor: '#ef4444', barra: '30%' };
  };

  const infoForca = forcaSenha();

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
      >
        {/* Top bar com botão voltar */}
        <View style={styles.topBar}>
          <TouchableOpacity
            style={styles.btnVoltar}
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="arrow-back" size={22} color="#ffffff" />
          </TouchableOpacity>
          <View style={styles.headerInfo}>
            <Text style={styles.headerTitle}>Criar Conta</Text>
            <Text style={styles.headerSubtitle}>Cadastro de novo colaborador</Text>
          </View>
        </View>

        {/* Card do Formulário */}
        <View style={styles.card}>
          <Text style={styles.sectionHeader}>DADOS PESSOAIS</Text>

          {/* Nome */}
          <Text style={styles.label}>NOME COMPLETO *</Text>
          <View style={[styles.inputWrapper, camposFocados.nome && styles.inputWrapperFocado]}>
            <Ionicons
              name="person-outline"
              size={18}
              color={camposFocados.nome ? '#2563eb' : '#94a3b8'}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={nome}
              onChangeText={setNome}
              onFocus={() => setCamposFocados(f => ({ ...f, nome: true }))}
              onBlur={() => setCamposFocados(f => ({ ...f, nome: false }))}
              placeholder="Ex: João da Silva"
              placeholderTextColor="#94a3b8"
            />
          </View>

          {/* CPF */}
          <Text style={styles.label}>CPF *</Text>
          <View style={[styles.inputWrapper, camposFocados.cpf && styles.inputWrapperFocado]}>
            <Ionicons
              name="card-outline"
              size={18}
              color={camposFocados.cpf ? '#2563eb' : '#94a3b8'}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={cpf}
              onChangeText={(v) => setCpf(mascaraCPF(v))}
              onFocus={() => setCamposFocados(f => ({ ...f, cpf: true }))}
              onBlur={() => setCamposFocados(f => ({ ...f, cpf: false }))}
              keyboardType="numeric"
              placeholder="000.000.000-00"
              placeholderTextColor="#94a3b8"
              maxLength={14}
            />
          </View>

          {/* Telefone */}
          <Text style={styles.label}>TELEFONE (WHATSAPP)</Text>
          <View style={[styles.inputWrapper, camposFocados.telefone && styles.inputWrapperFocado]}>
            <Ionicons
              name="call-outline"
              size={18}
              color={camposFocados.telefone ? '#2563eb' : '#94a3b8'}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={telefone}
              onChangeText={(v) => setTelefone(mascaraTelefone(v))}
              onFocus={() => setCamposFocados(f => ({ ...f, telefone: true }))}
              onBlur={() => setCamposFocados(f => ({ ...f, telefone: false }))}
              keyboardType="phone-pad"
              placeholder="(81) 90000-0000"
              placeholderTextColor="#94a3b8"
              maxLength={15}
            />
          </View>

          <Text style={[styles.sectionHeader, { marginTop: 20 }]}>ACESSO AO SISTEMA</Text>

          {/* E-mail */}
          <Text style={styles.label}>E-MAIL *</Text>
          <View style={[styles.inputWrapper, camposFocados.email && styles.inputWrapperFocado]}>
            <Ionicons
              name="mail-outline"
              size={18}
              color={camposFocados.email ? '#2563eb' : '#94a3b8'}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              onFocus={() => setCamposFocados(f => ({ ...f, email: true }))}
              onBlur={() => setCamposFocados(f => ({ ...f, email: false }))}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="exemplo@ifpe.edu.br"
              placeholderTextColor="#94a3b8"
            />
          </View>

          {/* Senha */}
          <Text style={styles.label}>SENHA *</Text>
          <View style={[styles.inputWrapper, camposFocados.senha && styles.inputWrapperFocado]}>
            <Ionicons
              name="lock-closed-outline"
              size={18}
              color={camposFocados.senha ? '#2563eb' : '#94a3b8'}
              style={styles.inputIcon}
            />
            <TextInput
              style={styles.input}
              value={senha}
              onChangeText={setSenha}
              onFocus={() => setCamposFocados(f => ({ ...f, senha: true }))}
              onBlur={() => setCamposFocados(f => ({ ...f, senha: false }))}
              secureTextEntry={!senhaVisivel}
              placeholder="Mínimo 6 dígitos"
              placeholderTextColor="#94a3b8"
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

          {/* Indicador de força de senha */}
          {senha.length > 0 && (
            <View style={styles.forcaContainer}>
              <View style={styles.barraFundo}>
                <View style={[styles.barraPreenchida, { width: infoForca.barra, backgroundColor: infoForca.cor }]} />
              </View>
              <Text style={[styles.forcaTexto, { color: infoForca.cor }]}>
                {infoForca.label}
              </Text>
            </View>
          )}

          {/* Botão de Cadastro */}
          <TouchableOpacity
            style={[styles.button, loading && styles.buttonDisabled]}
            onPress={handleCadastro}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <View style={styles.buttonInner}>
                <Text style={styles.buttonText}>Finalizar Cadastro</Text>
                <Ionicons name="checkmark-circle-outline" size={19} color="#fff" style={{ marginLeft: 8 }} />
              </View>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => navigation.navigate('Login')}
            style={styles.linkContainer}
            activeOpacity={0.7}
          >
            <Text style={styles.linkText}>Já possui uma conta? </Text>
            <Text style={styles.linkDestaque}>Acessar</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: '#0f172a',
    paddingBottom: 32,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 48,
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  btnVoltar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  headerInfo: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#ffffff',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#94a3b8',
    marginTop: 2,
    fontWeight: '500',
  },
  card: {
    backgroundColor: '#ffffff',
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 22,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 18,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: '#2563eb',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
    marginTop: 10,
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
    height: 48,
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
    fontSize: 14.5,
    color: '#0f172a',
    fontWeight: '500',
    paddingVertical: 0,
  },
  olhoBtn: {
    padding: 4,
  },
  forcaContainer: {
    marginTop: 8,
  },
  barraFundo: {
    height: 4,
    backgroundColor: '#f1f5f9',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  barraPreenchida: {
    height: '100%',
    borderRadius: 2,
  },
  forcaTexto: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 14,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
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
  linkContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 18,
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
});