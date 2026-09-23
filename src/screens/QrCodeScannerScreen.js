import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  StatusBar,
} from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Ionicons } from "@expo/vector-icons";
import api from "../services/api";
import Toast from "../components/Toast";

export default function QrCodeScannerScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [torch, setTorch] = useState(false);
  const [toast, setToast] = useState({
    visivel: false,
    tipo: "info",
    mensagem: "",
  });

  const mostrarToast = (mensagem, tipo = "erro") =>
    setToast({ visivel: true, tipo, mensagem });

  const abrirDetalhes = async (valorLido) => {
    if (scanned) return;

    const texto = String(valorLido).trim();
    const match = texto.match(/PAT-\d+/i);
    const codigo = match ? match[0].toUpperCase() : texto;

    if (!codigo) {
      mostrarToast("QR Code inválido.", "aviso");
      return;
    }

    setScanned(true);
    try {
      let response;
      try {
        response = await api.get(`/patrimonio/codigo/${codigo}`);
      } catch (errCodigo) {
        if (errCodigo.response?.status === 404) {
          response = await api.get(`/patrimonio/qrcode/${encodeURIComponent(texto)}`);
        } else {
          throw errCodigo;
        }
      }

      const materialId = response.data?.material?.id;

      if (materialId) {
        navigation.replace("DetalhesMaterial", { materialId });
      } else {
        mostrarToast("Material associado a este patrimônio não foi encontrado.", "erro");
        setScanned(false);
      }
    } catch (error) {
      const msg = error.response?.status === 404 
        ? `Patrimônio ${codigo} não cadastrado no sistema.` 
        : "Erro ao ler o código de patrimônio.";
      mostrarToast(msg, "erro");
      setScanned(false);
    }
  };

  const solicitarPermissao = async () => {
    await requestPermission();
  };

  if (!permission) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#2563eb" size="large" />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.permissionContainer}>
        <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
        <Toast
          visivel={toast.visivel}
          tipo={toast.tipo}
          mensagem={toast.mensagem}
          onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
        />
        
        <View style={styles.permissionIconCircle}>
          <Ionicons name="camera" size={44} color="#38bdf8" />
        </View>

        <Text style={styles.permissionTitle}>Acesso à Câmera</Text>
        <Text style={styles.permissionText}>
          Precisamos da sua permissão para ler o QR Code ou código de barras dos bens patrimoniais.
        </Text>

        <TouchableOpacity
          style={styles.permissionButton}
          onPress={solicitarPermissao}
          activeOpacity={0.85}
        >
          <Ionicons name="shield-checkmark-outline" size={18} color="#ffffff" style={{ marginRight: 8 }} />
          <Text style={styles.permissionButtonText}>Permitir Acesso</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
        >
          <Text style={styles.secondaryButtonText}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />
      <Toast
        visivel={toast.visivel}
        tipo={toast.tipo}
        mensagem={toast.mensagem}
        onFechar={() => setToast((t) => ({ ...t, visivel: false }))}
      />

      <CameraView
        style={styles.camera}
        facing="back"
        enableTorch={torch}
        barcodeScannerSettings={{ barcodeTypes: ["qr", "code128", "ean13"] }}
        onBarcodeScanned={
          scanned ? undefined : ({ data }) => abrirDetalhes(data)
        }
      />

      {/* Top Bar com Controles */}
      <View style={styles.topControls}>
        <TouchableOpacity
          style={styles.iconCircleBtn}
          onPress={() => navigation.goBack()}
          activeOpacity={0.8}
        >
          <Ionicons name="arrow-back" size={22} color="#ffffff" />
        </TouchableOpacity>

        <View style={styles.topCenterTitleBox}>
          <Text style={styles.topCenterTitle}>Leitor Patrimonial</Text>
        </View>

        <TouchableOpacity
          style={[styles.iconCircleBtn, torch && styles.iconCircleBtnActive]}
          onPress={() => setTorch((t) => !t)}
          activeOpacity={0.8}
        >
          <Ionicons 
            name={torch ? "flash" : "flash-off"} 
            size={20} 
            color={torch ? "#f59e0b" : "#ffffff"} 
          />
        </TouchableOpacity>
      </View>

      {/* Overlay com Visor Moderno */}
      <View style={styles.overlay}>
        <View style={styles.targetFrame}>
          {/* 4 Cantos Visuais (HUD Brackets) */}
          <View style={[styles.corner, styles.cornerTL]} />
          <View style={[styles.corner, styles.cornerTR]} />
          <View style={[styles.corner, styles.cornerBL]} />
          <View style={[styles.corner, styles.cornerBR]} />

          {/* Mira central */}
          <View style={styles.crosshairH} />
          <View style={styles.crosshairV} />
        </View>

        <View style={styles.hintContainer}>
          <Text style={styles.title}>Posicione o QR Code</Text>
          <Text style={styles.subtitle}>
            Aponte a câmera para a etiqueta patrimonial para abrir a ficha do material instantaneamente.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: "#000000" 
  },
  camera: { 
    flex: 1 
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0f172a",
  },

  // Permissão
  permissionContainer: {
    flex: 1,
    backgroundColor: "#0f172a",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  permissionIconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: "rgba(56, 189, 248, 0.12)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.25)",
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: "#ffffff",
    marginBottom: 8,
    textAlign: "center",
  },
  permissionText: {
    fontSize: 14,
    color: "#94a3b8",
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 32,
    maxWidth: 290,
  },
  permissionButton: {
    backgroundColor: "#2563eb",
    height: 50,
    width: "100%",
    maxWidth: 280,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
    shadowColor: "#2563eb",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  permissionButtonText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  secondaryButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  secondaryButtonText: {
    color: "#94a3b8",
    fontSize: 14,
    fontWeight: "600",
  },

  // Controles Superiores
  topControls: {
    position: "absolute",
    top: 48,
    left: 16,
    right: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 10,
  },
  iconCircleBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  iconCircleBtnActive: {
    backgroundColor: "rgba(245, 158, 11, 0.25)",
    borderColor: "#f59e0b",
  },
  topCenterTitleBox: {
    backgroundColor: "rgba(15, 23, 42, 0.75)",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.15)",
  },
  topCenterTitle: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
    letterSpacing: 0.4,
  },

  // Overlay e HUD do visor
  overlay: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    backgroundColor: "rgba(0, 0, 0, 0.35)",
  },
  targetFrame: {
    width: 240,
    height: 240,
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 32,
  },
  corner: {
    position: "absolute",
    width: 26,
    height: 26,
    borderColor: "#38bdf8",
  },
  cornerTL: {
    top: 0,
    left: 0,
    borderTopWidth: 3.5,
    borderLeftWidth: 3.5,
    borderTopLeftRadius: 10,
  },
  cornerTR: {
    top: 0,
    right: 0,
    borderTopWidth: 3.5,
    borderRightWidth: 3.5,
    borderTopRightRadius: 10,
  },
  cornerBL: {
    bottom: 0,
    left: 0,
    borderBottomWidth: 3.5,
    borderLeftWidth: 3.5,
    borderBottomLeftRadius: 10,
  },
  cornerBR: {
    bottom: 0,
    right: 0,
    borderBottomWidth: 3.5,
    borderRightWidth: 3.5,
    borderBottomRightRadius: 10,
  },
  crosshairH: {
    position: "absolute",
    width: 20,
    height: 1.5,
    backgroundColor: "rgba(56, 189, 248, 0.4)",
  },
  crosshairV: {
    position: "absolute",
    height: 20,
    width: 1.5,
    backgroundColor: "rgba(56, 189, 248, 0.4)",
  },
  hintContainer: {
    alignItems: "center",
    backgroundColor: "rgba(15, 23, 42, 0.8)",
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 16,
    maxWidth: 300,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)",
  },
  title: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
    textAlign: "center",
  },
  subtitle: {
    color: "#94a3b8",
    fontSize: 12.5,
    textAlign: "center",
    marginTop: 4,
    lineHeight: 18,
  },
});
