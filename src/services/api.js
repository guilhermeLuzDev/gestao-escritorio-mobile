import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const PRODUCTION_API_URL =
  "https://gestao-materiais-escritorio-backend-production.up.railway.app/api";

const api = axios.create({
  baseURL: process.env.EXPO_PUBLIC_API_URL || PRODUCTION_API_URL,
  timeout: 20000,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("@token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
