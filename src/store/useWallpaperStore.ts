import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CHAT_WALLPAPERS, DEFAULT_WALLPAPER_ID, WallpaperOption } from '../constants/wallpapers';

const getGlobalKey = (userId: string, key: 'id' | 'custom' | 'dim'): string =>
  `sarissa_wp_${userId}_global_${key}`;

const getConvKey = (userId: string, convId: string, key: 'id' | 'custom' | 'dim'): string =>
  `sarissa_wp_${userId}_conv_${convId}_${key}`;

export interface EffectiveWallpaper extends WallpaperOption {
  customUri?: string;
}

export interface WallpaperState {
  activeUserId: string | null;
  activeConversationId: string | null;

  currentWallpaperId: string;
  customWallpaperUrl: string | null;
  wallpaperDim: number;
  isWallpaperModalOpen: boolean;
  applyScope: 'chat' | 'all';

  // Cached map for instant synchronous lookup during render
  resolvedCache: Record<string, { wallpaperId: string; customUrl: string | null; dim: number }>;

  setApplyScope: (scope: 'chat' | 'all') => void;
  setActiveContext: (userId: string | null, conversationId?: string | null) => Promise<void>;
  setWallpaper: (id: string, customUrl?: string | null) => Promise<void>;
  setWallpaperDim: (dim: number) => Promise<void>;
  openWallpaperModal: (conversationId?: string | null) => Promise<void>;
  closeWallpaperModal: () => void;
  resetToDefault: () => Promise<void>;

  getEffectiveWallpaper: (conversationId?: string | null, userId?: string | null) => EffectiveWallpaper;
  getEffectiveDim: (conversationId?: string | null, userId?: string | null) => number;
}

async function resolveEffectiveValues(
  userId: string | null,
  convId: string | null
): Promise<{ wallpaperId: string; customUrl: string | null; dim: number }> {
  const uId = userId || 'anonymous';
  try {
    if (convId) {
      const convWp = await AsyncStorage.getItem(getConvKey(uId, convId, 'id'));
      if (convWp) {
        const convCustom = await AsyncStorage.getItem(getConvKey(uId, convId, 'custom'));
        const convDimStr = await AsyncStorage.getItem(getConvKey(uId, convId, 'dim'));
        const convDim = convDimStr !== null ? parseInt(convDimStr, 10) : 0;
        return {
          wallpaperId: convWp,
          customUrl: convCustom,
          dim: isNaN(convDim) ? 0 : Math.max(0, Math.min(70, convDim)),
        };
      }
    }

    const globalWp = await AsyncStorage.getItem(getGlobalKey(uId, 'id'));
    if (globalWp) {
      const globalCustom = await AsyncStorage.getItem(getGlobalKey(uId, 'custom'));
      const globalDimStr = await AsyncStorage.getItem(getGlobalKey(uId, 'dim'));
      const globalDim = globalDimStr !== null ? parseInt(globalDimStr, 10) : 0;
      return {
        wallpaperId: globalWp,
        customUrl: globalCustom,
        dim: isNaN(globalDim) ? 0 : Math.max(0, Math.min(70, globalDim)),
      };
    }
  } catch {}

  return { wallpaperId: DEFAULT_WALLPAPER_ID, customUrl: null, dim: 0 };
}

export const useWallpaperStore = create<WallpaperState>((set, get) => ({
  activeUserId: null,
  activeConversationId: null,
  currentWallpaperId: DEFAULT_WALLPAPER_ID,
  customWallpaperUrl: null,
  wallpaperDim: 0,
  isWallpaperModalOpen: false,
  applyScope: 'chat',
  resolvedCache: {},

  setApplyScope: (scope: 'chat' | 'all') => set({ applyScope: scope }),

  setActiveContext: async (userId: string | null, conversationId?: string | null) => {
    const convId = conversationId !== undefined ? conversationId : get().activeConversationId;
    const resolved = await resolveEffectiveValues(userId, convId);
    const cacheKey = `${userId || 'anonymous'}_${convId || 'global'}`;
    set((s) => ({
      activeUserId: userId,
      activeConversationId: convId,
      currentWallpaperId: resolved.wallpaperId,
      customWallpaperUrl: resolved.customUrl,
      wallpaperDim: resolved.dim,
      applyScope: convId ? 'chat' : 'all',
      resolvedCache: {
        ...s.resolvedCache,
        [cacheKey]: resolved,
      },
    }));
  },

  setWallpaper: async (id: string, customUrl: string | null = null) => {
    const { activeUserId, activeConversationId, applyScope, customWallpaperUrl, wallpaperDim } = get();
    const uId = activeUserId || 'anonymous';
    const cId = activeConversationId;
    const finalCustomUrl = customUrl !== undefined ? customUrl : customWallpaperUrl;

    try {
      if (applyScope === 'chat' && cId) {
        await AsyncStorage.setItem(getConvKey(uId, cId, 'id'), id);
        if (id === 'custom' && finalCustomUrl) {
          await AsyncStorage.setItem(getConvKey(uId, cId, 'custom'), finalCustomUrl);
        } else if (id !== 'custom') {
          await AsyncStorage.removeItem(getConvKey(uId, cId, 'custom'));
        }
      } else {
        await AsyncStorage.setItem(getGlobalKey(uId, 'id'), id);
        if (id === 'custom' && finalCustomUrl) {
          await AsyncStorage.setItem(getGlobalKey(uId, 'custom'), finalCustomUrl);
        } else if (id !== 'custom') {
          await AsyncStorage.removeItem(getGlobalKey(uId, 'custom'));
        }
      }
    } catch {}

    const cacheKey = `${uId}_${applyScope === 'chat' && cId ? cId : 'global'}`;
    const activeKey = `${uId}_${cId || 'global'}`;
    set((s) => ({
      currentWallpaperId: id,
      customWallpaperUrl: finalCustomUrl,
      resolvedCache: {
        ...s.resolvedCache,
        [cacheKey]: { wallpaperId: id, customUrl: finalCustomUrl, dim: wallpaperDim },
        [activeKey]: { wallpaperId: id, customUrl: finalCustomUrl, dim: wallpaperDim },
      },
    }));
  },

  setWallpaperDim: async (dim: number) => {
    const safeDim = Math.max(0, Math.min(70, dim));
    const { activeUserId, activeConversationId, applyScope, currentWallpaperId, customWallpaperUrl } =
      get();
    const uId = activeUserId || 'anonymous';
    const cId = activeConversationId;

    try {
      if (applyScope === 'chat' && cId) {
        await AsyncStorage.setItem(getConvKey(uId, cId, 'dim'), String(safeDim));
      } else {
        await AsyncStorage.setItem(getGlobalKey(uId, 'dim'), String(safeDim));
      }
    } catch {}

    const activeKey = `${uId}_${cId || 'global'}`;
    set((s) => ({
      wallpaperDim: safeDim,
      resolvedCache: {
        ...s.resolvedCache,
        [activeKey]: {
          wallpaperId: currentWallpaperId,
          customUrl: customWallpaperUrl,
          dim: safeDim,
        },
      },
    }));
  },

  openWallpaperModal: async (conversationId?: string | null) => {
    const targetConvId =
      conversationId !== undefined ? conversationId : get().activeConversationId;
    const { activeUserId } = get();
    const resolved = await resolveEffectiveValues(activeUserId, targetConvId);
    set({
      activeConversationId: targetConvId,
      currentWallpaperId: resolved.wallpaperId,
      customWallpaperUrl: resolved.customUrl,
      wallpaperDim: resolved.dim,
      applyScope: targetConvId ? 'chat' : 'all',
      isWallpaperModalOpen: true,
    });
  },

  closeWallpaperModal: () => set({ isWallpaperModalOpen: false }),

  resetToDefault: async () => {
    const { activeUserId, activeConversationId, applyScope } = get();
    const uId = activeUserId || 'anonymous';
    const cId = activeConversationId;

    try {
      if (applyScope === 'chat' && cId) {
        await AsyncStorage.removeItem(getConvKey(uId, cId, 'id'));
        await AsyncStorage.removeItem(getConvKey(uId, cId, 'custom'));
        await AsyncStorage.removeItem(getConvKey(uId, cId, 'dim'));
      } else {
        await AsyncStorage.setItem(getGlobalKey(uId, 'id'), DEFAULT_WALLPAPER_ID);
        await AsyncStorage.removeItem(getGlobalKey(uId, 'custom'));
        await AsyncStorage.setItem(getGlobalKey(uId, 'dim'), '0');
      }
    } catch {}

    const reResolved = await resolveEffectiveValues(activeUserId, applyScope === 'chat' ? null : cId);
    const activeKey = `${uId}_${cId || 'global'}`;
    set((s) => ({
      currentWallpaperId: reResolved.wallpaperId,
      customWallpaperUrl: reResolved.customUrl,
      wallpaperDim: reResolved.dim,
      resolvedCache: {
        ...s.resolvedCache,
        [activeKey]: reResolved,
      },
    }));
  },

  getEffectiveWallpaper: (conversationId?: string | null, userId?: string | null) => {
    const targetUserId = userId !== undefined ? userId : get().activeUserId;
    const targetConvId =
      conversationId !== undefined ? conversationId : get().activeConversationId;
    const cacheKey = `${targetUserId || 'anonymous'}_${targetConvId || 'global'}`;
    const cached = get().resolvedCache[cacheKey];

    const wallpaperId = cached ? cached.wallpaperId : get().currentWallpaperId;
    const customUrl = cached ? cached.customUrl : get().customWallpaperUrl;

    if (wallpaperId === 'custom' && customUrl) {
      return {
        id: 'custom',
        name: 'Custom Wallpaper',
        category: 'illustration',
        type: 'image',
        description: 'Uploaded from your device',
        customUri: customUrl,
      };
    }

    const found = CHAT_WALLPAPERS.find((w) => w.id === wallpaperId);
    return found || CHAT_WALLPAPERS[0];
  },

  getEffectiveDim: (conversationId?: string | null, userId?: string | null) => {
    const targetUserId = userId !== undefined ? userId : get().activeUserId;
    const targetConvId =
      conversationId !== undefined ? conversationId : get().activeConversationId;
    const cacheKey = `${targetUserId || 'anonymous'}_${targetConvId || 'global'}`;
    const cached = get().resolvedCache[cacheKey];
    return cached ? cached.dim : get().wallpaperDim;
  },
}));
