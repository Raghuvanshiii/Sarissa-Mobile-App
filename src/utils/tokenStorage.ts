import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'chat_token';

let inMemoryToken: string | null = null;

export function getSyncToken(): string | null {
  return inMemoryToken;
}

export async function getStoredToken(): Promise<string | null> {
  if (inMemoryToken) return inMemoryToken;
  try {
    const token = await AsyncStorage.getItem(TOKEN_KEY);
    inMemoryToken = token;
    return token;
  } catch {
    return null;
  }
}

export async function setStoredToken(token: string): Promise<void> {
  inMemoryToken = token;
  try {
    await AsyncStorage.setItem(TOKEN_KEY, token);
  } catch {}
}

export async function removeStoredToken(): Promise<void> {
  inMemoryToken = null;
  try {
    await AsyncStorage.removeItem(TOKEN_KEY);
  } catch {}
}

export async function getStorageJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function setStorageJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
