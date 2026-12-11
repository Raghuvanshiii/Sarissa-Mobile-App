import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Slider from '@react-native-community/slider';
import * as ImagePicker from 'expo-image-picker';
import {
  X,
  Image as ImageIcon,
  RotateCcw,
  Upload,
  Check,
  SunMedium,
  ShieldCheck,
  MessageSquare,
  Globe,
} from 'lucide-react-native';
import { CHAT_WALLPAPERS, DEFAULT_WALLPAPER_ID } from '../../constants/wallpapers';
import { useWallpaperStore } from '../../store/useWallpaperStore';
import { useChatStore } from '../../store/useChatStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { WallpaperBackground } from './WallpaperBackground';
import { User } from '../../types';

export const WallpaperModal: React.FC = () => {
  const {
    currentWallpaperId,
    customWallpaperUrl,
    wallpaperDim,
    isWallpaperModalOpen,
    applyScope,
    setApplyScope,
    setWallpaper,
    setWallpaperDim,
    closeWallpaperModal,
    resetToDefault,
    getEffectiveWallpaper,
    activeConversationId,
  } = useWallpaperStore();

  const activeConversation = useChatStore((s) => s.activeConversation);
  const currentUser = useAuthStore((s) => s.user);
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  if (!isWallpaperModalOpen) return null;

  const activeWallpaper = getEffectiveWallpaper(activeConversationId, currentUser?._id);

  let chatTitle = 'This Chat';
  if (activeConversation) {
    if (activeConversation.type === 'direct') {
      const other = (activeConversation.participants || []).find((p) => {
        const id = typeof p === 'object' && p !== null ? (p as User)._id : p;
        return id !== currentUser?._id;
      });
      chatTitle = (typeof other === 'object' && other?.fullName) || 'Direct Chat';
    } else {
      chatTitle = activeConversation.name || 'Group Chat';
    }
  }

  const handleUploadCustom = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.85,
    });
    if (!res.canceled && res.assets?.[0]?.uri) {
      await setWallpaper('custom', res.assets[0].uri);
    }
  };

  return (
    <Modal visible={isWallpaperModalOpen} animationType="slide" onRequestClose={closeWallpaperModal}>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: colors.pinkLight, borderBottomColor: colors.borderCard },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
            <View style={[styles.iconBox, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
              <ImageIcon size={18} color={colors.pinkDark} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: colors.textPrimary }]}>Chat Wallpaper</Text>
              <Text numberOfLines={1} style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                {applyScope === 'chat' && activeConversation
                  ? `Setting background for ${chatTitle}`
                  : 'Setting background across all chats'}
              </Text>
            </View>
          </View>

          <TouchableOpacity onPress={resetToDefault} style={styles.resetBtn}>
            <RotateCcw size={15} color={colors.pinkDark} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: colors.pinkDark, fontFamily: FONTS.handwriting }}>
              Reset
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={closeWallpaperModal} style={{ padding: 6 }}>
            <X size={22} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={{ padding: 16, gap: 16 }}>
          {/* Privacy Notice */}
          <View style={styles.privacyBanner}>
            <ShieldCheck size={18} color="#2B613B" />
            <Text style={styles.privacyText}>
              Private to your account: Only visible on your device.
            </Text>
          </View>

          {/* Scope Selector */}
          {activeConversation && (
            <View style={[styles.scopeRow, { backgroundColor: colors.pinkLight, borderColor: colors.borderCard }]}>
              <TouchableOpacity
                onPress={() => setApplyScope('chat')}
                style={[styles.scopeBtn, applyScope === 'chat' && { backgroundColor: colors.pinkDark }]}
              >
                <MessageSquare size={14} color={applyScope === 'chat' ? '#FFFFFF' : colors.textSecondary} />
                <Text
                  numberOfLines={1}
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    fontFamily: FONTS.handwriting,
                    color: applyScope === 'chat' ? '#FFFFFF' : colors.textSecondary,
                    maxWidth: 130,
                  }}
                >
                  This Chat ({chatTitle})
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setApplyScope('all')}
                style={[styles.scopeBtn, applyScope === 'all' && { backgroundColor: colors.pinkDark }]}
              >
                <Globe size={14} color={applyScope === 'all' ? '#FFFFFF' : colors.textSecondary} />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    fontFamily: FONTS.handwriting,
                    color: applyScope === 'all' ? '#FFFFFF' : colors.textSecondary,
                  }}
                >
                  All Chats
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Live Preview */}
          <View style={[styles.previewCard, { borderColor: colors.borderCard }]}>
            <WallpaperBackground wallpaper={activeWallpaper} dim={wallpaperDim} />
            <View style={styles.previewTop}>
              <View style={styles.previewBadge}>
                <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                  Live Preview: {activeWallpaper.name}
                </Text>
              </View>
              {currentWallpaperId === DEFAULT_WALLPAPER_ID && (
                <View style={[styles.defaultBadge, { backgroundColor: colors.pinkDark }]}>
                  <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>Default</Text>
                </View>
              )}
            </View>

            <View style={{ gap: 8 }}>
              <View style={[styles.mockRecv, { backgroundColor: colors.bubbleRecvBg, borderColor: colors.bubbleRecvBorder }]}>
                <Text style={{ fontSize: 12, color: colors.bubbleRecvText, fontFamily: FONTS.handwriting }}>
                  Hey! How does the new chat background look? ✨
                </Text>
              </View>
              <View style={[styles.mockSent, { backgroundColor: colors.bubbleSentBg, borderColor: colors.bubbleSentBorder }]}>
                <Text style={{ fontSize: 12, color: colors.bubbleSentText, fontFamily: FONTS.handwriting }}>
                  Looks super clean and aesthetic! 🐾
                </Text>
              </View>
            </View>
          </View>

          {/* Dimming Slider */}
          <View style={[styles.sliderBox, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <SunMedium size={16} color={colors.pinkDark} />
                <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                  Wallpaper Dimming
                </Text>
              </View>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textSecondary }}>
                {wallpaperDim}%
              </Text>
            </View>
            <Slider
              minimumValue={0}
              maximumValue={70}
              step={1}
              value={wallpaperDim}
              onValueChange={(v) => setWallpaperDim(Math.round(v))}
              minimumTrackTintColor={colors.pinkDark}
              maximumTrackTintColor={colors.pinkLight}
              thumbTintColor={colors.pinkDark}
            />
          </View>

          {/* Grid Header */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
              Choose Wallpaper
            </Text>
            <TouchableOpacity onPress={handleUploadCustom} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Upload size={14} color={colors.pinkDark} />
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.pinkDark, fontFamily: FONTS.handwriting }}>
                Upload Custom
              </Text>
            </TouchableOpacity>
          </View>

          {/* Presets Grid */}
          <View style={styles.grid}>
            {customWallpaperUrl && (
              <TouchableOpacity
                onPress={() => setWallpaper('custom', customWallpaperUrl)}
                style={[
                  styles.wpCard,
                  {
                    borderColor: currentWallpaperId === 'custom' ? colors.pinkDark : colors.borderCard,
                    borderWidth: currentWallpaperId === 'custom' ? 2.5 : 1,
                  },
                ]}
              >
                <WallpaperBackground
                  wallpaper={{
                    id: 'custom',
                    name: 'Custom',
                    category: 'illustration',
                    type: 'image',
                    description: '',
                    customUri: customWallpaperUrl,
                  }}
                />
                <View style={styles.wpOverlay} />
                <View style={styles.wpBottom}>
                  <Text style={styles.wpName}>Custom Upload</Text>
                  {currentWallpaperId === 'custom' && (
                    <View style={[styles.checkCircle, { backgroundColor: colors.pinkDark }]}>
                      <Check size={12} color="#FFFFFF" strokeWidth={3} />
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            )}

            {CHAT_WALLPAPERS.map((wp) => {
              const isSelected = currentWallpaperId === wp.id;
              const isDefault = wp.id === DEFAULT_WALLPAPER_ID;
              return (
                <TouchableOpacity
                  key={wp.id}
                  onPress={() => setWallpaper(wp.id)}
                  style={[
                    styles.wpCard,
                    {
                      borderColor: isSelected ? colors.pinkDark : colors.borderCard,
                      borderWidth: isSelected ? 2.5 : 1,
                    },
                  ]}
                >
                  <WallpaperBackground wallpaper={wp} />
                  <View style={styles.wpOverlay} />
                  <View style={styles.wpTop}>
                    {isDefault ? (
                      <View style={[styles.defaultBadge, { backgroundColor: colors.pinkDark }]}>
                        <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '700' }}>Default</Text>
                      </View>
                    ) : (
                      <View />
                    )}
                    {isSelected && (
                      <View style={[styles.checkCircle, { backgroundColor: colors.pinkDark }]}>
                        <Check size={12} color="#FFFFFF" strokeWidth={3} />
                      </View>
                    )}
                  </View>
                  <View style={styles.wpBottom}>
                    <Text numberOfLines={1} style={styles.wpName}>
                      {wp.name}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>

        <View
          style={[
            styles.footer,
            { backgroundColor: colors.pinkLight, borderTopColor: colors.borderCard },
          ]}
        >
          <TouchableOpacity
            onPress={closeWallpaperModal}
            style={[styles.applyBtn, { backgroundColor: colors.pinkDark }]}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700', fontFamily: FONTS.handwriting }}>
              Apply & Close
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', padding: 14, borderBottomWidth: 1, gap: 6 },
  iconBox: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 17, fontWeight: '700', fontFamily: FONTS.handwriting },
  resetBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 6 },
  privacyBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 14, backgroundColor: '#E8F3EA', borderWidth: 1, borderColor: '#BFDBCA' },
  privacyText: { flex: 1, fontSize: 12, color: '#224A2D', fontFamily: FONTS.handwriting },
  scopeRow: { flexDirection: 'row', padding: 4, borderRadius: 14, borderWidth: 1, gap: 4 },
  scopeBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: 8, borderRadius: 10 },
  previewCard: { height: 150, borderRadius: 18, borderWidth: 1, overflow: 'hidden', padding: 12, justifyContent: 'space-between' },
  previewTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  previewBadge: { backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  defaultBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  mockRecv: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1, maxWidth: '75%' },
  mockSent: { alignSelf: 'flex-end', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1, maxWidth: '75%' },
  sliderBox: { borderRadius: 16, borderWidth: 1, padding: 14, gap: 6 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  wpCard: { width: '48%', height: 105, borderRadius: 16, overflow: 'hidden', padding: 10, justifyContent: 'space-between' },
  wpOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.28)' },
  wpTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wpBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  wpName: { color: '#FFFFFF', fontSize: 13, fontWeight: '700', fontFamily: FONTS.handwriting },
  checkCircle: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  footer: { padding: 14, borderTopWidth: 1 },
  applyBtn: { paddingVertical: 12, borderRadius: 14, alignItems: 'center' },
});
