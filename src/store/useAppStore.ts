import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SocketConnectionState, ServerHealthResponse } from '../types';
import type { CallHistoryEntry } from '../services/api';
import { getStorageJson, setStorageJson, getSyncToken } from '../utils/tokenStorage';

export type { CallHistoryEntry };

interface AppState {
  theme: 'dark' | 'light';
  initTheme: () => Promise<void>;
  toggleTheme: () => void;
  setTheme: (theme: 'dark' | 'light') => void;

  socketStatus: SocketConnectionState;
  setSocketStatus: (status: SocketConnectionState) => void;

  serverHealth: ServerHealthResponse | null;
  setServerHealth: (health: ServerHealthResponse | null) => void;

  isDetailsPanelOpen: boolean;
  toggleDetailsPanel: () => void;
  openDetailsPanel: () => void;
  closeDetailsPanel: () => void;

  isSearchInChatOpen: boolean;
  toggleSearchInChat: () => void;
  setSearchInChatOpen: (open: boolean) => void;

  triggerCall: { type: 'audio' | 'video'; timestamp: number } | null;
  requestCall: (type: 'audio' | 'video') => void;
  clearTriggerCall: () => void;

  mutedConversations: Record<string, '8h' | '1w' | 'always'>;
  setConversationMuted: (
    conversationId: string,
    duration?: '8h' | '1w' | 'always' | 'unmute'
  ) => void;

  favoriteConversations: Record<string, boolean>;
  toggleFavoriteConversation: (conversationId: string) => void;

  favoriteContacts: Record<string, boolean>;
  toggleFavoriteContact: (contactId: string) => void;

  currentNavTab: string;
  setCurrentNavTab: (tab: string) => void;

  callHistory: CallHistoryEntry[];
  addCallHistoryEntry: (entry: Omit<CallHistoryEntry, 'id'>) => void;
  clearCallHistory: () => void;

  initPreferences: () => Promise<void>;
}

export const useAppStore = create<AppState>((set, get) => ({
  theme: 'light',
  initTheme: async () => {
    try {
      const token = getSyncToken();
      if (!token) {
        set({ theme: 'light' });
        return;
      }
      const saved = await AsyncStorage.getItem('chat_theme');
      const currentTheme: 'dark' | 'light' = saved === 'dark' ? 'dark' : 'light';
      set({ theme: currentTheme });
    } catch {}
  },
  toggleTheme: () => {
    const nextTheme = get().theme === 'dark' ? 'light' : 'dark';
    AsyncStorage.setItem('chat_theme', nextTheme).catch(() => {});
    set({ theme: nextTheme });
  },
  setTheme: (theme) => {
    AsyncStorage.setItem('chat_theme', theme).catch(() => {});
    set({ theme });
  },

  initPreferences: async () => {
    const [muted, favConvs, favContacts, history] = await Promise.all([
      getStorageJson<Record<string, '8h' | '1w' | 'always'>>('chat_muted_conversations', {}),
      getStorageJson<Record<string, boolean>>('chat_favorite_conversations', {}),
      getStorageJson<Record<string, boolean>>('chat_favorite_contacts', {}),
      getStorageJson<CallHistoryEntry[]>('chat_call_history', []),
    ]);
    set({
      mutedConversations: muted,
      favoriteConversations: favConvs,
      favoriteContacts: favContacts,
      callHistory: history,
    });
  },

  socketStatus: 'disconnected',
  setSocketStatus: (socketStatus) => set({ socketStatus }),

  serverHealth: null,
  setServerHealth: (serverHealth) => set({ serverHealth }),

  isDetailsPanelOpen: false,
  toggleDetailsPanel: () => set((state) => ({ isDetailsPanelOpen: !state.isDetailsPanelOpen })),
  openDetailsPanel: () => set({ isDetailsPanelOpen: true }),
  closeDetailsPanel: () => set({ isDetailsPanelOpen: false }),

  isSearchInChatOpen: false,
  toggleSearchInChat: () => set((state) => ({ isSearchInChatOpen: !state.isSearchInChatOpen })),
  setSearchInChatOpen: (isSearchInChatOpen) => set({ isSearchInChatOpen }),

  triggerCall: null,
  requestCall: (type) => set({ triggerCall: { type, timestamp: Date.now() } }),
  clearTriggerCall: () => set({ triggerCall: null }),

  mutedConversations: {},
  setConversationMuted: (conversationId, duration) =>
    set((state) => {
      const next = { ...state.mutedConversations };
      if (!duration || duration === 'unmute') {
        delete next[conversationId];
      } else {
        next[conversationId] = duration;
      }
      setStorageJson('chat_muted_conversations', next);
      return { mutedConversations: next };
    }),

  favoriteConversations: {},
  toggleFavoriteConversation: (conversationId) =>
    set((state) => {
      const next = { ...state.favoriteConversations };
      if (next[conversationId]) {
        delete next[conversationId];
      } else {
        next[conversationId] = true;
      }
      setStorageJson('chat_favorite_conversations', next);
      return { favoriteConversations: next };
    }),

  favoriteContacts: {},
  toggleFavoriteContact: (contactId) =>
    set((state) => {
      const next = { ...state.favoriteContacts };
      if (next[contactId]) {
        delete next[contactId];
      } else {
        next[contactId] = true;
      }
      setStorageJson('chat_favorite_contacts', next);
      return { favoriteContacts: next };
    }),

  currentNavTab: 'chats',
  setCurrentNavTab: (tab: string) => set({ currentNavTab: tab }),

  callHistory: [],
  addCallHistoryEntry: (entry) =>
    set((state) => {
      const newEntry: CallHistoryEntry = {
        ...entry,
        id: Math.random().toString(36).substring(2, 9),
      };
      const updated = [newEntry, ...state.callHistory].slice(0, 50);
      setStorageJson('chat_call_history', updated);
      return { callHistory: updated };
    }),
  clearCallHistory: () => {
    AsyncStorage.removeItem('chat_call_history').catch(() => {});
    set({ callHistory: [] });
  },
}));
