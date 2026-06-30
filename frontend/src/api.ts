import AsyncStorage from "@react-native-async-storage/async-storage";

const BASE = process.env.EXPO_PUBLIC_BACKEND_URL;

const TOKEN_KEY = "aura_token";

export async function getToken(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY);
}
export async function setToken(t: string | null) {
  if (t) await AsyncStorage.setItem(TOKEN_KEY, t);
  else await AsyncStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest<T = any>(
  path: string,
  options: { method?: string; body?: any; auth?: boolean } = {}
): Promise<T> {
  const { method = "GET", body, auth = true } = options;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) {
    const token = await getToken();
    if (token) headers["Authorization"] = `Bearer ${token}`;
  }
  const res = await fetch(`${BASE}/api${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const text = await res.text();
    let detail = text;
    try {
      detail = JSON.parse(text).detail || text;
    } catch {}
    throw new Error(detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  register: (email: string, password: string, name: string) =>
    apiRequest<{ token: string; user: any }>("/auth/register", {
      method: "POST",
      auth: false,
      body: { email, password, name },
    }),
  login: (email: string, password: string) =>
    apiRequest<{ token: string; user: any }>("/auth/login", {
      method: "POST",
      auth: false,
      body: { email, password },
    }),
  me: () => apiRequest<any>("/auth/me"),
  getProfile: () => apiRequest<any>("/profile"),
  updateProfile: (profile: any) =>
    apiRequest<any>("/profile", { method: "PUT", body: { profile } }),
  forecast: () => apiRequest<any>("/forecast"),
  insights: () => apiRequest<any>("/insights"),
  createScenario: (params: any) =>
    apiRequest<any>("/scenarios", { method: "POST", body: { params } }),
  listScenarios: () => apiRequest<any[]>("/scenarios"),
  deleteScenario: (id: string) =>
    apiRequest<any>(`/scenarios/${id}`, { method: "DELETE" }),
  chat: (message: string, session_id?: string) =>
    apiRequest<{ session_id: string; reply: string }>("/copilot/chat", {
      method: "POST",
      body: { message, session_id },
    }),
  chatHistory: () => apiRequest<any[]>("/copilot/history"),
};
