import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  Pressable,
  StyleSheet,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { X, Sticker as StickerIcon, Upload, Sparkles, Send } from 'lucide-react-native';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { SAMPLE_STICKER_PACK } from '../../utils/emoji';
import { UploadableFile } from '../../services/api';

export interface StickerData {
  _type: 'sticker';
  url: string;
  name?: string;
}

interface StickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSendSticker: (sticker: StickerData) => void;
  onUploadStickerFile: (file: UploadableFile) => Promise<string | null>;
}

export const StickerModal: React.FC<StickerModalProps> = ({
  isOpen,
  onClose,
  onSendSticker,
  onUploadStickerFile,
}) => {
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const [activeTab, setActiveTab] = useState<'upload' | 'pack'>('pack');
  const [pickedFile, setPickedFile] = useState<UploadableFile | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const pickImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });
    if (!res.canceled && res.assets?.[0]) {
      const asset = res.assets[0];
      setPickedFile({
        uri: asset.uri,
        name: asset.fileName || `sticker_${Date.now()}.png`,
        type: asset.mimeType || 'image/png',
      });
    }
  };

  const handleSendCustom = async () => {
    if (!pickedFile) return;
    setIsUploading(true);
    try {
      const url = await onUploadStickerFile(pickedFile);
      if (url) {
        onSendSticker({ _type: 'sticker', url, name: pickedFile.name });
        setPickedFile(null);
        onClose();
      }
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.card, { backgroundColor: colors.background, borderColor: colors.borderCard }]}
        >
          <View
            style={[
              styles.header,
              { backgroundColor: colors.pinkLight, borderBottomColor: colors.borderCard },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View style={[styles.iconBox, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
                <StickerIcon size={18} color={colors.pinkDark} />
              </View>
              <View>
                <Text style={[styles.title, { color: colors.textPrimary }]}>New Sticker</Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                  Upload custom sticker or pick from collection
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={[styles.tabRow, { backgroundColor: colors.surfaceMuted, borderBottomColor: colors.borderCard }]}>
            <TouchableOpacity
              onPress={() => setActiveTab('upload')}
              style={[styles.tabBtn, activeTab === 'upload' && { backgroundColor: colors.pinkDark }]}
            >
              <Upload size={14} color={activeTab === 'upload' ? '#FFFFFF' : colors.textSecondary} />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  fontFamily: FONTS.handwriting,
                  color: activeTab === 'upload' ? '#FFFFFF' : colors.textSecondary,
                }}
              >
                Upload Image
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setActiveTab('pack')}
              style={[styles.tabBtn, activeTab === 'pack' && { backgroundColor: colors.pinkDark }]}
            >
              <Sparkles size={14} color={activeTab === 'pack' ? '#FFFFFF' : colors.textSecondary} />
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: '700',
                  fontFamily: FONTS.handwriting,
                  color: activeTab === 'pack' ? '#FFFFFF' : colors.textSecondary,
                }}
              >
                Sticker Pack
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={{ maxHeight: 340 }} contentContainerStyle={{ padding: 14 }}>
            {activeTab === 'upload' ? (
              !pickedFile ? (
                <TouchableOpacity
                  onPress={pickImage}
                  style={[styles.dropZone, { borderColor: colors.borderCard, backgroundColor: colors.surface }]}
                >
                  <View style={[styles.uploadCircle, { backgroundColor: colors.pinkLight }]}>
                    <Upload size={22} color={colors.pinkDark} />
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                    Tap to choose an image
                  </Text>
                  <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting, textAlign: 'center' }}>
                    Supports PNG, WebP, GIF, JPEG
                  </Text>
                </TouchableOpacity>
              ) : (
                <View style={{ alignItems: 'center', gap: 10 }}>
                  <View style={[styles.previewBox, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
                    <Image source={{ uri: pickedFile.uri }} style={{ width: 150, height: 150 }} resizeMode="contain" />
                  </View>
                  <TouchableOpacity onPress={pickImage}>
                    <Text style={{ color: colors.pinkDark, fontWeight: '700', fontFamily: FONTS.handwriting }}>
                      Choose a different image
                    </Text>
                  </TouchableOpacity>
                </View>
              )
            ) : (
              <View style={styles.packGrid}>
                {SAMPLE_STICKER_PACK.map((st) => (
                  <TouchableOpacity
                    key={st.id}
                    onPress={() => {
                      onSendSticker({ _type: 'sticker', url: st.url, name: st.name });
                      onClose();
                    }}
                    style={[styles.packCard, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}
                  >
                    <Image source={{ uri: st.url }} style={{ width: 56, height: 56 }} resizeMode="contain" />
                    <Text numberOfLines={1} style={{ fontSize: 11, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                      {st.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </ScrollView>

          {activeTab === 'upload' && pickedFile && (
            <View
              style={[
                styles.footer,
                { backgroundColor: colors.pinkLight, borderTopColor: colors.borderCard },
              ]}
            >
              <TouchableOpacity
                onPress={() => setPickedFile(null)}
                style={[styles.cancelBtn, { borderColor: colors.borderCard }]}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '700', fontFamily: FONTS.handwriting }}>
                  Clear
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                disabled={isUploading}
                onPress={handleSendCustom}
                style={[styles.submitBtn, { backgroundColor: colors.pinkDark }]}
              >
                {isUploading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Send size={14} color="#FFFFFF" />
                )}
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontFamily: FONTS.handwriting }}>
                  Send Sticker
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 16 },
  card: { borderRadius: 22, borderWidth: 1, overflow: 'hidden' },
  header: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconBox: { width: 36, height: 36, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 16, fontWeight: '700', fontFamily: FONTS.handwriting },
  tabRow: { flexDirection: 'row', gap: 8, padding: 8, borderBottomWidth: 1 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  dropZone: { borderWidth: 2, borderStyle: 'dashed', borderRadius: 16, padding: 28, alignItems: 'center', gap: 8 },
  uploadCircle: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  previewBox: { width: '100%', padding: 20, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  packGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  packCard: { width: '31%', borderRadius: 14, borderWidth: 1, padding: 8, alignItems: 'center', gap: 4 },
  footer: { paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'flex-end', gap: 10 },
  cancelBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, borderWidth: 1 },
  submitBtn: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 6 },
});
