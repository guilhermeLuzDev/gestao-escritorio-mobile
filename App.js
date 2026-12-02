import React from "react";
import { ActivityIndicator, View, Text, StyleSheet, Platform } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";

import { AuthProvider, useAuth } from "./src/context/AuthContext";
import IfpeLogo from "./src/components/IfpeLogo";
import { IFPE } from "./src/theme/theme";

import LoginScreen from "./src/screens/LoginScreen";
import CadastroScreen from "./src/screens/CadastroScreen";
import HomeScreen from "./src/screens/HomeScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import MovimentacaoFormScreen from "./src/screens/MovimentacaoFormScreen";
import MovimentacaoListScreen from "./src/screens/MovimentacaoListScreen";
import DetalhesMaterialScreen from "./src/screens/DetalhesMaterialScreen";
import CadastroMaterialScreen from "./src/screens/CadastroMaterialScreen";
import SolicitacoesPendentesScreen from "./src/screens/SolicitacoesPendentesScreen";
import QrCodeScannerScreen from "./src/screens/QrCodeScannerScreen";
import NotificacoesScreen from "./src/screens/NotificacoesScreen";
import ManutencaoFormScreen from "./src/screens/ManutencaoFormScreen";
import AuditoriaScreen from "./src/screens/AuditoriaScreen";

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function IfpeHeaderBackground() {
  return (
    <LinearGradient
      colors={["#071A0C", "#0F2F17", "#194C25"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={StyleSheet.absoluteFill}
    >
      <View style={styles.headerGlossLine} />
    </LinearGradient>
  );
}

function HomeHeaderTitle() {
  return (
    <View style={styles.homeTitleRow}>
      <View style={styles.homeLogoGlass}>
        <IfpeLogo variant="icon" moduleSize={5} />
      </View>
      <View>
        <Text style={styles.homeTitleMain}>IFPE Patrimônio</Text>
        <Text style={styles.homeTitleSub}>Instituto Federal • Pernambuco</Text>
      </View>
    </View>
  );
}

function LiquidTabBarBackground() {
  return (
    <View style={styles.tabBgWrapper}>
      <BlurView
        intensity={Platform.OS === "ios" ? 72 : 45}
        tint="light"
        style={StyleSheet.absoluteFill}
      />
      <LinearGradient
        colors={["rgba(255, 255, 255, 0.88)", "rgba(244, 250, 245, 0.82)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.tabTopSheen} />
    </View>
  );
}

const headerPadrao = {
  headerStyle: { backgroundColor: "#0B2611" },
  headerBackground: () => <IfpeHeaderBackground />,
  headerTintColor: IFPE.white,
  headerTitleAlign: "center",
  headerTitleStyle: { fontWeight: "800", fontSize: 17, color: IFPE.white },
  headerShadowVisible: false,
};

function SolicitacoesStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="SolicitacoesPendentes"
        component={SolicitacoesPendentesScreen}
        options={{ ...headerPadrao, title: "Central de Solicitações" }}
      />
    </Stack.Navigator>
  );
}

function AuditoriaStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="AuditoriaList"
        component={AuditoriaScreen}
        options={{ ...headerPadrao, title: "Auditoria do Sistema" }}
      />
    </Stack.Navigator>
  );
}

function MateriaisStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={{
          ...headerPadrao,
          headerTitle: () => <HomeHeaderTitle />,
          headerTitleAlign: "left",
          headerBackVisible: false,
        }}
      />
      <Stack.Screen
        name="Movimentacao"
        component={MovimentacaoFormScreen}
        options={{ ...headerPadrao, title: "Transferir Material" }}
      />
      <Stack.Screen
        name="HistoricoMovimentacao"
        component={MovimentacaoListScreen}
        options={{ ...headerPadrao, title: "Histórico" }}
      />
      <Stack.Screen
        name="DetalhesMaterial"
        component={DetalhesMaterialScreen}
        options={{ ...headerPadrao, title: "Detalhes do Material" }}
      />
      <Stack.Screen
        name="CadastroMaterial"
        component={CadastroMaterialScreen}
        options={{ ...headerPadrao, title: "Novo Material" }}
      />
      <Stack.Screen
        name="QrCodeScanner"
        component={QrCodeScannerScreen}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="Notificacoes"
        component={NotificacoesScreen}
        options={{ ...headerPadrao, title: "Notificações" }}
      />
      <Stack.Screen
        name="ManutencaoForm"
        component={ManutencaoFormScreen}
        options={{ ...headerPadrao, title: "Solicitar Manutenção" }}
      />
      <Stack.Screen
        name="AuditoriaRegistro"
        component={AuditoriaScreen}
        options={{ ...headerPadrao, title: "Auditoria do Item" }}
      />
    </Stack.Navigator>
  );
}

function MovimentacoesStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="MovimentacaoList"
        component={MovimentacaoListScreen}
        options={{ ...headerPadrao, title: "Movimentações" }}
        initialParams={{ materialId: 0, materialNome: "Todas" }}
      />
    </Stack.Navigator>
  );
}

function PerfilStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="PerfilScreen"
        component={ProfileScreen}
        options={{ ...headerPadrao, title: "Meu Perfil" }}
      />
    </Stack.Navigator>
  );
}

const tabScreenOptions = ({ route }) => ({
  headerShown: false,
  tabBarActiveTintColor: IFPE.green,
  tabBarInactiveTintColor: "#5E7164",
  tabBarHideOnKeyboard: true,
  tabBarBackground: () => <LiquidTabBarBackground />,
  tabBarStyle: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 12,
    height: 64,
    borderRadius: 26,
    borderTopWidth: 0,
    backgroundColor: "transparent",
    paddingBottom: 6,
    paddingTop: 6,
    shadowColor: "#061509",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 22,
    elevation: 10,
  },
  tabBarLabelStyle: {
    fontSize: 10.5,
    fontWeight: "700",
    marginTop: 1,
  },
  tabBarIcon: ({ color, focused }) => {
    const icons = {
      Materiais: focused ? "cube" : "cube-outline",
      Movimentações: focused ? "swap-horizontal" : "swap-horizontal-outline",
      Solicitações: focused ? "time" : "time-outline",
      Auditoria: focused ? "shield-checkmark" : "shield-checkmark-outline",
      Perfil: focused ? "person" : "person-outline",
    };
    return (
      <View style={[styles.tabIconPill, focused && styles.tabIconPillActive]}>
        <Ionicons
          name={icons[route.name] || "ellipse-outline"}
          size={20}
          color={color}
        />
      </View>
    );
  },
});

function ClienteTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen
        name="Materiais"
        component={MateriaisStack}
        options={{ tabBarLabel: "Bens" }}
      />
      <Tab.Screen
        name="Movimentações"
        component={MovimentacoesStack}
        options={{ tabBarLabel: "Histórico" }}
      />
      <Tab.Screen
        name="Perfil"
        component={PerfilStack}
        options={{ tabBarLabel: "Perfil" }}
      />
    </Tab.Navigator>
  );
}

function AdminTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen
        name="Materiais"
        component={MateriaisStack}
        options={{ tabBarLabel: "Bens" }}
      />
      <Tab.Screen
        name="Movimentações"
        component={MovimentacoesStack}
        options={{ tabBarLabel: "Movim." }}
      />
      <Tab.Screen
        name="Solicitações"
        component={SolicitacoesStack}
        options={{ tabBarLabel: "Pedidos" }}
      />
      <Tab.Screen
        name="Auditoria"
        component={AuditoriaStack}
        options={{ tabBarLabel: "Auditoria" }}
      />
      <Tab.Screen
        name="Perfil"
        component={PerfilStack}
        options={{ tabBarLabel: "Perfil" }}
      />
    </Tab.Navigator>
  );
}

function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="Cadastro" component={CadastroScreen} />
    </Stack.Navigator>
  );
}

function Routes() {
  const { usuario, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.loadingRoot}>
        <IfpeLogo variant="vertical" theme="dark" moduleSize={11} glassBadge />
        <ActivityIndicator
          size="large"
          color={IFPE.green}
          style={{ marginTop: 24 }}
        />
      </View>
    );
  }

  if (!usuario) return <AuthStack />;
  if (usuario.role === "ROLE_ADM") return <AdminTabs />;
  return <ClienteTabs />;
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <Routes />
      </NavigationContainer>
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loadingRoot: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: IFPE.greenObsidian,
  },
  headerGlossLine: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: "rgba(255, 255, 255, 0.16)",
  },
  homeTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  homeLogoGlass: {
    backgroundColor: "rgba(255, 255, 255, 0.96)",
    paddingHorizontal: 6,
    paddingVertical: 5,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.9)",
  },
  homeTitleMain: {
    color: IFPE.white,
    fontSize: 16.5,
    fontWeight: "900",
    letterSpacing: -0.2,
  },
  homeTitleSub: {
    color: "rgba(255, 255, 255, 0.72)",
    fontSize: 10.5,
    fontWeight: "600",
  },
  tabBgWrapper: {
    flex: 1,
    borderRadius: 26,
    overflow: "hidden",
    borderWidth: 1.5,
    borderColor: "rgba(255, 255, 255, 0.95)",
  },
  tabTopSheen: {
    position: "absolute",
    top: 0,
    left: 16,
    right: 16,
    height: 1.5,
    backgroundColor: "rgba(255, 255, 255, 0.95)",
  },
  tabIconPill: {
    width: 40,
    height: 28,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  tabIconPillActive: {
    backgroundColor: "rgba(47, 158, 65, 0.15)",
  },
});
