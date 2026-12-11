import Constants from 'expo-constants';
import { Platform } from 'react-native';

function resolveServerOrigin(): string {
  const envSocketUrl = process.env.EXPO_PUBLIC_SOCKET_URL?.trim();
  const envApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

  // Extract host IP from Expo dev server (works automatically on physical devices via Expo Go)
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as unknown as { manifest2?: { extra?: { expoGo?: { debuggerHost?: string } } } })
      .manifest2?.extra?.expoGo?.debuggerHost;

  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:5000`;
    }
  }

  if (envSocketUrl && !envSocketUrl.includes('localhost')) {
    return envSocketUrl.replace(/\/+$/, '');
  }

  if (envApiUrl && !envApiUrl.includes('localhost')) {
    return envApiUrl.replace(/\/api\/?$/, '').replace(/\/+$/, '');
  }

  if (Platform.OS === 'android') {
    return envSocketUrl && envSocketUrl !== 'http://localhost:5000'
      ? envSocketUrl.replace(/\/+$/, '')
      : 'http://10.0.2.2:5000';
  }

  return (envSocketUrl || 'http://localhost:5000').replace(/\/+$/, '');
}

export const SOCKET_URL = resolveServerOrigin();
export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL && !process.env.EXPO_PUBLIC_API_URL.includes('localhost')
    ? process.env.EXPO_PUBLIC_API_URL.replace(/\/+$/, '')
    : `${SOCKET_URL}/api`;
