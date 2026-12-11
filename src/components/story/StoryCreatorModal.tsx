import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  ActivityIndicator,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { X, Image as ImageIcon, Type, Link as LinkIcon, Trash2, Sparkles, Camera } from 'lucide-react-native';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useStoryStore } from '../../store/useStoryStore';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { apiService } from '../../services/api';
import { StoryType } from '../../types/story';

const STORY_BG_PRESETS: { id: string; colors: [string, string]; cssBg: string }[] = [
  { id: 'sunset', colors: ['#ec4899', '#f43f5e'], cssBg: 'linear-gradient(135deg, #ec4899 0%, #f43f5e 100%)' },
  { id: 'ocean', colors: ['#06b6d4', '#3b82f6'], cssBg: 'linear-gradient(135deg, #06b6d4 0%, #3b82f6 100%)' },
  { id: 'grape', colors: ['#8b5cf6', '#d946ef'], cssBg: 'linear-gradient(135deg, #8b5cf6 0%, #d946ef 100%)' },
  { id: 'forest', colors: ['#10b981', '#059669'], cssBg: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' },
  { id: 'amber', colors: ['#f59e0b', '#ef4444'], cssBg: 'linear-gradient(135deg, #f59e0b 0%, #ef4444 100%)' },
  { id: 'midnight', colors: ['#0f172a', '#312e81'], cssBg: 'linear-gradient(135deg, #0f172a 0%, #312e81 100%)' },
  { id: 'teal', colors: ['#0d9488', '#0284c7'], cssBg: 'linear-gradient(135deg, #0d9488 0%, #0284c7 100%)' },
  { id: 'berry', colors: ['#741e34', '#db2777'], cssBg: 'linear-gradient(135deg, #741e34 0%, #db2777 100%)' },
];

const STORY_FONTS = [
  { id: 'font-sans', label: 'Sans', fontFamily: FONTS.handwriting },
  { id: 'font-serif', label: 'Classic', fontFamily: FONTS.display },
  { id: 'font-mono', label: 'Script', fontFamily: FONTS.courgette },
];

export const StoryCreatorModal: React.FC = () => {
  const { isCreateStoryOpen, closeCreateStory, createStory, isCreating } = useStoryStore();
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const [activeTab, setActiveTab] = useState<StoryType>('image');
  const [selectedFile, setSelectedFile] = useState<{
    uri: string;
    name: string;
    type: string;
    isVideo: boolean;
  } | null>(null);
  const [caption, setCaption] = useState('');
  const [textContent, setTextContent] = useState('');
  const [selectedBgIdx, setSelectedBgIdx] = useState(0);
  const [selectedFontIdx, setSelectedFontIdx] = useState(0);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const videoPlayer = useVideoPlayer(
    selectedFile?.isVideo ? selectedFile.uri : null,
    (player) => {
      player.loop = true;
      player.play();
    }
  );

  if (!isCreateStoryOpen) return null;

  const resetForm = () => {
    setSelectedFile(null);
    setCaption('');
    setTextContent('');
    setLinkUrl('');
    setLinkTitle('');
    setSelectedBgIdx(0);
    setSelectedFontIdx(0);
    setIsUploading(false);
  };

  const handleClose = () => {
    resetForm();
    closeCreateStory();
  };

  const pickMedia = async (fromCamera: boolean) => {
    try {
      if (fromCamera) {
        const perm = await ImagePicker.requestCameraPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Camera permission is required to capture a story.');
          return;
        }
        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ['images', 'videos'],
          quality: 0.85,
          videoMaxDuration: 30,
        });
        if (!result.canceled && result.assets[0]) {
          const asset = result.assets[0];
          const isVid = asset.type === 'video';
          setSelectedFile({
            uri: asset.uri,
            name: asset.fileName || `story_${Date.now()}.${isVid ? 'mp4' : 'jpg'}`,
            type: asset.mimeType || (isVid ? 'video/mp4' : 'image/jpeg'),
            isVideo: isVid,
          });
          setActiveTab(isVid ? 'video' : 'image');
        }
      } else {
        const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (!perm.granted) {
          Alert.alert('Permission needed', 'Media library permission is required.');
          return;
        }
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images', 'videos'],
          quality: 0.85,
          videoMaxDuration: 30,
        });
        if (!result.canceled && result.assets[0]) {
          const asset = result.assets[0];
          const isVid = asset.type === 'video';
          setSelectedFile({
            uri: asset.uri,
            name: asset.fileName || `story_${Date.now()}.${isVid ? 'mp4' : 'jpg'}`,
            type: asset.mimeType || (isVid ? 'video/mp4' : 'image/jpeg'),
            isVideo: isVid,
          });
          setActiveTab(isVid ? 'video' : 'image');
        }
      }
    } catch (err: any) {
      Alert.alert('Media Error', err?.message || 'Could not select media');
    }
  };

  const handleSubmit = async () => {
    if (isUploading || isCreating) return;
    try {
      if (activeTab === 'image' || activeTab === 'video') {
        if (!selectedFile) {
          Alert.alert('Select Media', 'Please choose an image or video first.');
          return;
        }
        setIsUploading(true);
        const uploaded = await apiService.uploadMultiple([
          { uri: selectedFile.uri, name: selectedFile.name, type: selectedFile.type },
        ]);
        const mediaUrl = uploaded.attachments?.[0]?.url || uploaded.attachment?.url;
        if (!mediaUrl) throw new Error('Upload failed');
        await createStory({
          type: selectedFile.isVideo ? 'video' : 'image',
          mediaUrl,
          caption: caption.trim() || undefined,
          duration: selectedFile.isVideo ? 15 : 5,
        });
      } else if (activeTab === 'text') {
        if (!textContent.trim()) {
          Alert.alert('Enter Text', 'Please type something for your story.');
          return;
        }
        const preset = STORY_BG_PRESETS[selectedBgIdx];
        const font = STORY_FONTS[selectedFontIdx];
        await createStory({
          type: 'text',
          textContent: textContent.trim(),
          textStyle: {
            background: preset.cssBg,
            textColor: '#ffffff',
            fontFamily: font.id,
          },
          duration: 5,
        });
      } else if (activeTab === 'link') {
        const trimmedUrl = linkUrl.trim();
        if (!trimmedUrl) {
          Alert.alert('Enter URL', 'Please enter a valid link.');
          return;
        }
        const finalUrl = /^https?:\/\//i.test(trimmedUrl) ? trimmedUrl : `https://${trimmedUrl}`;
        const preset = STORY_BG_PRESETS[selectedBgIdx];
        await createStory({
          type: 'link',
          linkUrl: finalUrl,
          linkTitle: linkTitle.trim() || undefined,
          caption: caption.trim() || undefined,
          textStyle: {
            background: preset.cssBg,
          },
          duration: 6,
        });
      }
      resetForm();
    } catch (err: any) {
      setIsUploading(false);
      Alert.alert('Story Error', err?.message || 'Failed to publish story');
    }
  };

  const bgPreset = STORY_BG_PRESETS[selectedBgIdx];
  const fontPreset = STORY_FONTS[selectedFontIdx];

  return (
    <Modal visible={isCreateStoryOpen} animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={[styles.container, { backgroundColor: colors.background }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Header */}
        <View style={[styles.header, { backgroundColor: colors.surfaceHeader, borderBottomColor: colors.borderSubtle }]}>
          <TouchableOpacity onPress={handleClose} style={styles.headerBtn}>
            <X size={24} color={colors.berryInk} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.berryInk }]}>Create Story</Text>
          <TouchableOpacity
            onPress={handleSubmit}
            disabled={isUploading || isCreating}
            style={[styles.postBtn, { backgroundColor: colors.pinkDark }]}
          >
            {isUploading || isCreating ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.postBtnText}>Share</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={[styles.tabsRow, { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle }]}>
          {[
            { id: 'image' as StoryType, label: 'Media', Icon: ImageIcon },
            { id: 'text' as StoryType, label: 'Text', Icon: Type },
            { id: 'link' as StoryType, label: 'Link', Icon: LinkIcon },
          ].map((tab) => {
            const active =
              activeTab === tab.id || (tab.id === 'image' && activeTab === 'video');
            const TabIcon = tab.Icon;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveTab(tab.id)}
                style={[
                  styles.tabItem,
                  active && { backgroundColor: colors.pinkLight, borderColor: colors.pinkRose, borderWidth: 1 },
                ]}
              >
                <TabIcon
                  size={16}
                  color={active ? colors.pinkDark : colors.textMuted}
                />
                <Text
                  style={[
                    styles.tabText,
                    { color: active ? colors.pinkDark : colors.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <ScrollView contentContainerStyle={styles.scrollBody} keyboardShouldPersistTaps="handled">
          {(activeTab === 'image' || activeTab === 'video') && (
            <View style={styles.section}>
              {selectedFile ? (
                <View style={[styles.mediaPreviewBox, { borderColor: colors.borderCard }]}>
                  {selectedFile.isVideo ? (
                    <VideoView
                      player={videoPlayer}
                      style={styles.mediaPreview}
                      nativeControls
                      contentFit="contain"
                    />
                  ) : (
                    <Image
                      source={{ uri: selectedFile.uri }}
                      style={styles.mediaPreview}
                      resizeMode="contain"
                    />
                  )}
                  <TouchableOpacity
                    onPress={() => setSelectedFile(null)}
                    style={styles.clearMediaBtn}
                  >
                    <Trash2 size={18} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={[styles.pickerEmpty, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}>
                  <Sparkles size={40} color={colors.pinkRose} />
                  <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                    Share a moment for 24h
                  </Text>
                  <View style={styles.pickBtnRow}>
                    <TouchableOpacity
                      onPress={() => pickMedia(false)}
                      style={[styles.pickBtn, { backgroundColor: colors.pinkDark }]}
                    >
                      <ImageIcon size={18} color="#FFFFFF" />
                      <Text style={styles.pickBtnText}>Gallery</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => pickMedia(true)}
                      style={[styles.pickBtn, { backgroundColor: colors.pinkAccent }]}
                    >
                      <Camera size={18} color="#FFFFFF" />
                      <Text style={styles.pickBtnText}>Camera</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              <TextInput
                value={caption}
                onChangeText={setCaption}
                placeholder="Add a caption..."
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.captionInput,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.borderSubtle,
                    color: colors.textPrimary,
                  },
                ]}
                maxLength={220}
              />
            </View>
          )}

          {activeTab === 'text' && (
            <View style={styles.section}>
              <LinearGradient
                colors={bgPreset.colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.textCanvas}
              >
                <TextInput
                  value={textContent}
                  onChangeText={setTextContent}
                  placeholder="Type your status..."
                  placeholderTextColor="rgba(255,255,255,0.65)"
                  multiline
                  textAlign="center"
                  maxLength={350}
                  style={[
                    styles.textCanvasInput,
                    { fontFamily: fontPreset.fontFamily },
                  ]}
                />
              </LinearGradient>

              <Text style={[styles.subLabel, { color: colors.textSecondary }]}>Background</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.paletteRow}>
                {STORY_BG_PRESETS.map((preset, idx) => (
                  <TouchableOpacity
                    key={preset.id}
                    onPress={() => setSelectedBgIdx(idx)}
                    style={[
                      styles.swatchWrap,
                      selectedBgIdx === idx && { borderColor: colors.pinkDark, borderWidth: 2.5 },
                    ]}
                  >
                    <LinearGradient colors={preset.colors} style={styles.swatch} />
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Text style={[styles.subLabel, { color: colors.textSecondary }]}>Typography</Text>
              <View style={styles.fontRow}>
                {STORY_FONTS.map((f, idx) => (
                  <TouchableOpacity
                    key={f.id}
                    onPress={() => setSelectedFontIdx(idx)}
                    style={[
                      styles.fontChip,
                      {
                        backgroundColor: selectedFontIdx === idx ? colors.pinkDark : colors.surface,
                        borderColor: colors.borderCard,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color: selectedFontIdx === idx ? '#FFFFFF' : colors.textPrimary,
                        fontFamily: f.fontFamily,
                        fontSize: 15,
                      }}
                    >
                      {f.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {activeTab === 'link' && (
            <View style={styles.section}>
              <LinearGradient
                colors={bgPreset.colors}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.linkPreviewCanvas}
              >
                <View style={styles.linkPreviewCard}>
                  <LinkIcon size={22} color="#C24A68" />
                  <Text style={styles.linkPreviewTitle} numberOfLines={1}>
                    {linkTitle.trim() || 'Shared Link'}
                  </Text>
                  <Text style={styles.linkPreviewUrl} numberOfLines={1}>
                    {linkUrl.trim() || 'https://example.com'}
                  </Text>
                </View>
              </LinearGradient>

              <TextInput
                value={linkUrl}
                onChangeText={setLinkUrl}
                placeholder="https://example.com"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                keyboardType="url"
                style={[
                  styles.captionInput,
                  { backgroundColor: colors.surface, borderColor: colors.borderSubtle, color: colors.textPrimary },
                ]}
              />
              <TextInput
                value={linkTitle}
                onChangeText={setLinkTitle}
                placeholder="Link title (optional)"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.captionInput,
                  { backgroundColor: colors.surface, borderColor: colors.borderSubtle, color: colors.textPrimary },
                ]}
              />
              <TextInput
                value={caption}
                onChangeText={setCaption}
                placeholder="Say something about this link..."
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.captionInput,
                  { backgroundColor: colors.surface, borderColor: colors.borderSubtle, color: colors.textPrimary },
                ]}
              />
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'ios' ? 54 : 16,
    paddingBottom: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
  },
  headerBtn: { padding: 4 },
  headerTitle: {
    fontSize: 20,
    fontFamily: FONTS.courgette,
  },
  postBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    minWidth: 72,
    alignItems: 'center',
  },
  postBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
  },
  tabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 12,
  },
  tabText: {
    fontSize: 14,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  scrollBody: {
    padding: 16,
  },
  section: {
    gap: 14,
  },
  pickerEmpty: {
    height: 300,
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    padding: 20,
  },
  emptyTitle: {
    fontSize: 17,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  pickBtnRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
  },
  pickBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 20,
  },
  pickBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  mediaPreviewBox: {
    height: 340,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    backgroundColor: '#000000',
    position: 'relative',
  },
  mediaPreview: {
    width: '100%',
    height: '100%',
  },
  clearMediaBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(0,0,0,0.6)',
    padding: 8,
    borderRadius: 20,
  },
  captionInput: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: FONTS.handwriting,
  },
  textCanvas: {
    height: 320,
    borderRadius: 24,
    padding: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textCanvasInput: {
    color: '#FFFFFF',
    fontSize: 26,
    width: '100%',
    textAlignVertical: 'center',
  },
  subLabel: {
    fontSize: 13,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  paletteRow: {
    gap: 10,
    paddingVertical: 4,
  },
  swatchWrap: {
    padding: 2,
    borderRadius: 20,
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: 17,
  },
  fontRow: {
    flexDirection: 'row',
    gap: 10,
  },
  fontChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
  },
  linkPreviewCanvas: {
    height: 200,
    borderRadius: 22,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  linkPreviewCard: {
    backgroundColor: 'rgba(255,255,255,0.95)',
    borderRadius: 18,
    padding: 16,
    width: '100%',
    alignItems: 'center',
    gap: 6,
  },
  linkPreviewTitle: {
    fontSize: 16,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
    color: '#2D151D',
  },
  linkPreviewUrl: {
    fontSize: 13,
    fontFamily: FONTS.handwriting,
    color: '#C24A68',
  },
});
