import React, { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
  Pressable,
  StyleSheet,
} from 'react-native';
import { X, Search, Smile, Sticker as StickerIcon } from 'lucide-react-native';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { EMOJI_CATEGORIES, CURATED_GIFS, CURATED_STICKERS } from '../../utils/emoji';
import { WhatsAppEmoji } from '../common/WhatsAppEmoji';

interface EmojiPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectEmoji: (emoji: string) => void;
  onSelectGif?: (gifUrl: string) => void;
  onSelectSticker?: (stickerUrl: string) => void;
  reactionMode?: boolean;
  title?: string;
}

export const EmojiPickerModal: React.FC<EmojiPickerModalProps> = ({
  isOpen,
  onClose,
  onSelectEmoji,
  onSelectGif,
  onSelectSticker,
  reactionMode = false,
  title,
}) => {
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const [activeTab, setActiveTab] = useState<'emoji' | 'gif' | 'sticker'>('emoji');
  const [selectedCat, setSelectedCat] = useState('smileys');
  const [gifCategory, setGifCategory] = useState('trending');
  const [gifSearch, setGifSearch] = useState('');

  const activeEmojis = useMemo(() => {
    return EMOJI_CATEGORIES.find((c) => c.id === selectedCat)?.emojis || [];
  }, [selectedCat]);

  const displayedGifs = useMemo(() => {
    if (gifSearch.trim()) {
      const q = gifSearch.toLowerCase();
      return Object.values(CURATED_GIFS)
        .flat()
        .filter((g) => g.title.toLowerCase().includes(q));
    }
    return CURATED_GIFS[gifCategory] || CURATED_GIFS.trending;
  }, [gifSearch, gifCategory]);

  return (
    <Modal visible={isOpen} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[
            styles.sheet,
            { backgroundColor: colors.background, borderColor: colors.borderCard },
          ]}
        >
          {/* Header */}
          <View
            style={[
              styles.header,
              { backgroundColor: colors.pinkLight, borderBottomColor: colors.borderCard },
            ]}
          >
            <Text style={[styles.title, { color: colors.textPrimary }]}>
              {title || (reactionMode ? '✨ React with Emoji' : '✨ Emojis, GIFs & Stickers')}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Body */}
          {activeTab === 'emoji' && (
            <View style={{ flex: 1 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={[styles.catBar, { borderBottomColor: colors.borderSubtle }]}
                contentContainerStyle={{ paddingHorizontal: 10, gap: 6, alignItems: 'center' }}
              >
                {EMOJI_CATEGORIES.map((cat) => {
                  const active = selectedCat === cat.id;
                  return (
                    <TouchableOpacity
                      key={cat.id}
                      onPress={() => setSelectedCat(cat.id)}
                      style={[
                        styles.catChip,
                        {
                          backgroundColor: active ? colors.pinkDark : colors.surface,
                          borderColor: colors.borderCard,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 15 }}>{cat.icon}</Text>
                      <Text
                        style={{
                          fontSize: 12,
                          fontWeight: '700',
                          fontFamily: FONTS.handwriting,
                          color: active ? '#FFFFFF' : colors.textSecondary,
                        }}
                      >
                        {cat.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <ScrollView contentContainerStyle={styles.emojiGrid}>
                {activeEmojis.map((em, idx) => (
                  <TouchableOpacity
                    key={`${em}_${idx}`}
                    onPress={() => {
                      onSelectEmoji(em);
                      if (reactionMode) onClose();
                    }}
                    style={styles.emojiCell}
                  >
                    <WhatsAppEmoji emoji={em} size={28} />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {activeTab === 'gif' && (
            <View style={{ flex: 1, padding: 12 }}>
              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: colors.surface, borderColor: colors.borderCard },
                ]}
              >
                <Search size={16} color={colors.textSecondary} />
                <TextInput
                  value={gifSearch}
                  onChangeText={setGifSearch}
                  placeholder="Search Tenor GIFs..."
                  placeholderTextColor={colors.textMuted}
                  style={[styles.searchInput, { color: colors.textPrimary }]}
                />
                {!!gifSearch && (
                  <TouchableOpacity onPress={() => setGifSearch('')}>
                    <X size={15} color={colors.textSecondary} />
                  </TouchableOpacity>
                )}
              </View>

              {!gifSearch && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  style={{ maxHeight: 40, marginBottom: 8 }}
                  contentContainerStyle={{ gap: 8, alignItems: 'center' }}
                >
                  {[
                    { id: 'trending', label: '🔥 Trending' },
                    { id: 'haha', label: '😂 Laugh' },
                    { id: 'love', label: '❤️ Love' },
                    { id: 'party', label: '🎉 Party' },
                  ].map((chip) => {
                    const active = gifCategory === chip.id;
                    return (
                      <TouchableOpacity
                        key={chip.id}
                        onPress={() => setGifCategory(chip.id)}
                        style={[
                          styles.gifChip,
                          {
                            backgroundColor: active ? colors.pinkDark : colors.surface,
                            borderColor: colors.borderCard,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: '700',
                            fontFamily: FONTS.handwriting,
                            color: active ? '#FFFFFF' : colors.textSecondary,
                          }}
                        >
                          {chip.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              )}

              <ScrollView contentContainerStyle={styles.gifGrid}>
                {displayedGifs.map((g) => (
                  <TouchableOpacity
                    key={g.id}
                    onPress={() => {
                      onSelectGif?.(g.url);
                      onClose();
                    }}
                    style={[styles.gifCard, { borderColor: colors.borderCard }]}
                  >
                    <Image source={{ uri: g.previewUrl }} style={styles.gifImg} resizeMode="cover" />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {activeTab === 'sticker' && (
            <ScrollView contentContainerStyle={styles.stickerGrid}>
              {CURATED_STICKERS.map((st) => (
                <TouchableOpacity
                  key={st.id}
                  onPress={() => {
                    onSelectSticker?.(st.url);
                    onClose();
                  }}
                  style={[
                    styles.stickerCard,
                    { backgroundColor: colors.surface, borderColor: colors.borderCard },
                  ]}
                >
                  <Image source={{ uri: st.url }} style={{ width: 52, height: 52 }} resizeMode="contain" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* Bottom Tab Switcher (hidden in reaction mode) */}
          {!reactionMode && (
            <View
              style={[
                styles.bottomTabs,
                { backgroundColor: colors.pinkLight, borderTopColor: colors.borderCard },
              ]}
            >
              <TouchableOpacity
                onPress={() => setActiveTab('emoji')}
                style={[
                  styles.bottomTabBtn,
                  activeTab === 'emoji' && { backgroundColor: colors.surface, borderColor: colors.borderCard, borderWidth: 1 },
                ]}
              >
                <Smile size={15} color={activeTab === 'emoji' ? colors.pinkDark : colors.textSecondary} />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    fontFamily: FONTS.handwriting,
                    color: activeTab === 'emoji' ? colors.pinkDark : colors.textSecondary,
                  }}
                >
                  Emoji
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveTab('gif')}
                style={[
                  styles.bottomTabBtn,
                  activeTab === 'gif' && { backgroundColor: colors.surface, borderColor: colors.borderCard, borderWidth: 1 },
                ]}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    fontFamily: FONTS.handwriting,
                    color: activeTab === 'gif' ? colors.pinkDark : colors.textSecondary,
                  }}
                >
                  GIF
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setActiveTab('sticker')}
                style={[
                  styles.bottomTabBtn,
                  activeTab === 'sticker' && { backgroundColor: colors.surface, borderColor: colors.borderCard, borderWidth: 1 },
                ]}
              >
                <StickerIcon size={15} color={activeTab === 'sticker' ? colors.pinkDark : colors.textSecondary} />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    fontFamily: FONTS.handwriting,
                    color: activeTab === 'sticker' ? colors.pinkDark : colors.textSecondary,
                  }}
                >
                  Sticker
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
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    height: '62%',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    fontFamily: FONTS.handwriting,
  },
  closeBtn: {
    padding: 4,
  },
  catBar: {
    maxHeight: 48,
    borderBottomWidth: 1,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  emojiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 12,
    justifyContent: 'space-between',
  },
  emojiCell: {
    width: '14%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: FONTS.handwriting,
  },
  gifChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  gifGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  gifCard: {
    width: '48%',
    aspectRatio: 16 / 10,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
  },
  gifImg: {
    width: '100%',
    height: '100%',
  },
  stickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 14,
    gap: 10,
  },
  stickerCard: {
    width: '22.5%',
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomTabs: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderTopWidth: 1,
  },
  bottomTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 7,
    borderRadius: 12,
  },
});
