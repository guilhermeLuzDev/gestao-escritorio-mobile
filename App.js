import React from "react";
import { ActivityIndicator, View, Text, TouchableOpacity } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { Ionicons } from "@expo/vector-icons";

import { AuthProvider, useAuth } from "./src/context/AuthContext";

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

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const headerPadrao = {
  headerStyle: { backgroundColor: "#1e293b" },
  headerTintColor: "#ffffff",
  headerTitleAlign: "center",
  headerTitleStyle: { fontWeight: "700", fontSize: 17 },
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

function BotaoNovoMaterial({ navigation }) {
  const { usuario } = useAuth();

  if (!usuario) return null;
  if (usuario.role !== "ROLE_ADM") return null;

  return (
    <TouchableOpacity
      onPress={() => navigation.navigate("CadastroMaterial")}
      style={{
        marginRight: 10,
        backgroundColor: "rgba(255, 255, 255, 0.15)",
        width: 34,
        height: 34,
        borderRadius: 10,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <Ionicons name="add" size={22} color="#ffffff" />
    </TouchableOpacity>
  );
}

function MateriaisStack() {
  return (
    <Stack.Navigator>
      <Stack.Screen
        name="Home"
        component={HomeScreen}
        options={({ navigation }) => ({
          ...headerPadrao,
          title: "Inventário de Bens",
          headerTitleAlign: "left",
          headerTitleStyle: { fontWeight: "800", fontSize: 19, color: "#ffffff" },
          headerBackVisible: false,
        })}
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
        options={{ ...headerPadrao, title: "Leitor de QR Code" }}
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
  tabBarActiveTintColor: "#2563eb",
  tabBarInactiveTintColor: "#64748b",
  tabBarStyle: {
    backgroundColor: "#ffffff",
    borderTopColor: "#e2e8f0",
    borderTopWidth: 1,
    height: 60,
    paddingBottom: 8,
    paddingTop: 6,
  },
  tabBarLabelStyle: {
    fontSize: 11,
    fontWeight: "600",
  },
  tabBarIcon: ({ color, size, focused }) => {
    const icons = {
      Materiais: focused ? "cube" : "cube-outline",
      Movimentações: focused ? "swap-horizontal" : "swap-horizontal-outline",
      Solicitações: focused ? "time" : "time-outline",
      Perfil: focused ? "person" : "person-outline",
    };
    return (
      <Ionicons name={icons[route.name] || "ellipse-outline"} size={size} color={color} />
    );
  },
});

function ClienteTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen name="Materiais" component={MateriaisStack} />
      <Tab.Screen name="Perfil" component={PerfilStack} />
    </Tab.Navigator>
  );
}

function AdminTabs() {
  return (
    <Tab.Navigator screenOptions={tabScreenOptions}>
      <Tab.Screen name="Materiais" component={MateriaisStack} />
      <Tab.Screen name="Movimentações" component={MovimentacoesStack} />
      <Tab.Screen name="Solicitações" component={SolicitacoesStack} />
      <Tab.Screen name="Perfil" component={PerfilStack} />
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
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator size="large" color="#1a73e8" />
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
