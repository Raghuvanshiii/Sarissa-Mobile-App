import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  Pressable,
  Share,
  Alert,
  StyleSheet,
} from 'react-native';
import {
  User,
  Users,
  CheckSquare,
  BellOff,
  Bell,
  Clock,
  Trash2,
  Download,
  X,
  Palette,
  Star,
  Search,
  AlertTriangle,
} from 'lucide-react-native';
import { File as ExpoFile, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Conversation, User as UserType, Message } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { useWallpaperStore } from '../../store/useWallpaperStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { MuteModal } from './MuteModal';
import { DisappearingModal } from './DisappearingModal';

interface ConversationMenuProps {
  isOpen: boolean;
  onClose: () => void;
  activeConversation: Conversation;
  recipient: UserType | null;
  messages: Message[];
  onToggleSelectMode: () => void;
  onToggleSearch: () => void;
  onClearChat: () => void;
  onCloseChat: () => void;
  isMuted: boolean;
  onToggleMute: (duration: '8h' | '1w' | 'always' | 'unmute') => void;
  disappearingTimer?: string;
  onSetDisappearingTimer: (timer: 'off' | '24h' | '7d' | '90d') => void;
  onOpenGroupInfo: () => void;
  onOpenDetails: () => void;
}

export const ConversationMenu: React.FC<ConversationMenuProps> = ({
  isOpen,
  onClose,
  activeConversation,
  recipient,
  messages,
  onToggleSelectMode,
  onToggleSearch,
  onClearChat,
  onCloseChat,
  isMuted,
  onToggleMute,
  disappearingTimer = 'off',
  onSetDisappearingTimer,
  onOpenGroupInfo,
  onOpenDetails,
}) => {
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);
  const { favoriteConversations, toggleFavoriteConversation, mutedConversations } = useAppStore();
  const isFavorite = Boolean(favoriteConversations[activeConversation._id]);

  const [isMuteOpen, setIsMuteOpen] = useState(false);
  const [isDisappearingOpen, setIsDisappearingOpen] = useState(false);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);

  const handleExportChat = async () => {
    const title = recipient?.fullName || activeConversation.name || 'Chat';
    const lines: string[] = [
      '========================================',
      `Sarissa Chat History with ${title}`,
      `Exported on: ${new Date().toLocaleString()}`,
      `Total Messages: ${messages.length}`,
      '========================================\n',
    ];
    messages.forEach((msg) => {
      const time = new Date(msg.createdAt).toLocaleString();
      const sender =
        typeof msg.senderId === 'object' && msg.senderId !== null
          ? (msg.senderId as { fullName?: string }).fullName || 'User'
          : 'User';
      lines.push(
        `[${time}] ${sender}: ${msg.content || (msg.attachments?.length ? '[Attachment]' : '')}`
      );
    });

    const transcript = lines.join('\n');
    onClose();

    try {
      const safeTitle = title.replace(/[^a-z0-9_-]/gi, '_');
      const file = new ExpoFile(Paths.cache, `Sarissa_Chat_${safeTitle}.txt`);
      file.write(transcript);
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(file.uri, { mimeType: 'text/plain', dialogTitle: `Export Chat - ${title}` });
      } else {
        await Share.share({ message: transcript, title: `Chat History - ${title}` });
      }
    } catch {
      Alert.alert('Export', 'Unable to export chat right now.');
    }
  };

  return (
    <>
      <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
        <Pressable style={styles.backdrop} onPress={onClose}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[styles.menuCard, { backgroundColor: colors.background, borderColor: colors.borderCard }]}
          >
            {/* Info */}
            <TouchableOpacity
              onPress={() => {
                onClose();
                if (activeConversation.type === 'group') onOpenGroupInfo();
                else onOpenDetails();
              }}
              style={styles.menuRow}
            >
              {activeConversation.type === 'direct' ? (
                <User size={16} color={colors.pinkDark} />
              ) : (
                <Users size={16} color={colors.pinkDark} />
              )}
              <Text style={[styles.menuText, { color: colors.textPrimary }]}>
                {activeConversation.type === 'direct' ? 'Contact info' : 'Group info'}
              </Text>
            </TouchableOpacity>

            {/* Search in chat */}
            <TouchableOpacity
              onPress={() => {
                onClose();
                onToggleSearch();
              }}
              style={styles.menuRow}
            >
              <Search size={16} color={colors.textSecondary} />
              <Text style={[styles.menuText, { color: colors.textPrimary }]}>Search in chat</Text>
            </TouchableOpacity>

            <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

            {/* Mute */}
            <TouchableOpacity
              onPress={() => {
                onClose();
                setIsMuteOpen(true);
              }}
              style={styles.menuRow}
            >
              {isMuted ? (
                <Bell size={16} color={colors.pinkDark} />
              ) : (
                <BellOff size={16} color={colors.textSecondary} />
              )}
              <Text style={[styles.menuText, { color: colors.textPrimary, flex: 1 }]}>
                {isMuted ? 'Muted' : 'Mute notifications'}
              </Text>
              {isMuted && (
                <Text style={[styles.badge, { color: colors.pinkDark, backgroundColor: colors.pinkLight }]}>
                  Muted
                </Text>
              )}
            </TouchableOpacity>

            {/* Favorite */}
            <TouchableOpacity
              onPress={() => {
                toggleFavoriteConversation(activeConversation._id);
                onClose();
              }}
              style={styles.menuRow}
            >
              <Star
                size={16}
                color={isFavorite ? '#F59E0B' : colors.textSecondary}
                fill={isFavorite ? '#F59E0B' : 'none'}
              />
              <Text style={[styles.menuText, { color: colors.textPrimary }]}>
                {isFavorite ? 'Remove from favourites' : 'Add to favourites'}
              </Text>
            </TouchableOpacity>

            {/* Disappearing */}
            <TouchableOpacity
              onPress={() => {
                onClose();
                setIsDisappearingOpen(true);
              }}
              style={styles.menuRow}
            >
              <Clock size={16} color={colors.textSecondary} />
              <Text style={[styles.menuText, { color: colors.textPrimary, flex: 1 }]}>
                Disappearing messages
              </Text>
              {disappearingTimer !== 'off' && (
                <Text style={[styles.badge, { color: colors.pinkDark, backgroundColor: colors.pinkLight }]}>
                  {disappearingTimer.toUpperCase()}
                </Text>
              )}
            </TouchableOpacity>

            {/* Wallpaper */}
            <TouchableOpacity
              onPress={() => {
                onClose();
                useWallpaperStore.getState().openWallpaperModal(activeConversation._id);
              }}
              style={styles.menuRow}
            >
              <Palette size={16} color={colors.textSecondary} />
              <Text style={[styles.menuText, { color: colors.textPrimary }]}>Chat wallpaper</Text>
            </TouchableOpacity>

            <View style={[styles.divider, { backgroundColor: colors.borderSubtle }]} />

            {/* Select Messages */}
            <TouchableOpacity
              onPress={() => {
                onClose();
                onToggleSelectMode();
              }}
              style={styles.menuRow}
            >
              <CheckSquare size={16} color={colors.textSecondary} />
              <Text style={[styles.menuText, { color: colors.textPrimary }]}>Select messages</Text>
            </TouchableOpacity>

            {/* Export Chat */}
            <TouchableOpacity onPress={handleExportChat} style={styles.menuRow}>
              <Download size={16} color={colors.textSecondary} />
              <Text style={[styles.menuText, { color: colors.textPrimary }]}>Export chat</Text>
            </TouchableOpacity>

            {/* Clear Chat */}
            <TouchableOpacity
              onPress={() => {
                onClose();
                setIsClearConfirmOpen(true);
              }}
              style={styles.menuRow}
            >
              <Trash2 size={16} color={colors.pinkDark} />
              <Text style={[styles.menuText, { color: colors.pinkDark, fontWeight: '700' }]}>
                Clear chat
              </Text>
            </TouchableOpacity>

            {/* Close Chat */}
            <TouchableOpacity
              onPress={() => {
                onClose();
                onCloseChat();
              }}
              style={styles.menuRow}
            >
              <X size={16} color={colors.textSecondary} />
              <Text style={[styles.menuText, { color: colors.textSecondary }]}>Close chat</Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>

      <MuteModal
        isOpen={isMuteOpen}
        onClose={() => setIsMuteOpen(false)}
        isMuted={isMuted}
        currentDuration={mutedConversations[activeConversation._id]}
        onSelect={onToggleMute}
      />

      <DisappearingModal
        isOpen={isDisappearingOpen}
        onClose={() => setIsDisappearingOpen(false)}
        disappearingTimer={disappearingTimer}
        onSetDisappearingTimer={onSetDisappearingTimer}
      />

      <Modal
        visible={isClearConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsClearConfirmOpen(false)}
      >
        <Pressable style={styles.centerBackdrop} onPress={() => setIsClearConfirmOpen(false)}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[styles.confirmCard, { backgroundColor: colors.background, borderColor: colors.borderCard }]}
          >
            <View style={[styles.warnIcon, { backgroundColor: colors.dangerBg }]}>
              <AlertTriangle size={24} color={colors.pinkDark} />
            </View>
            <Text style={[styles.confirmTitle, { color: colors.textPrimary }]}>Clear this chat?</Text>
            <Text style={[styles.confirmSub, { color: colors.textSecondary }]}>
              All messages in this chat will be cleared from your view.
            </Text>
            <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
              <TouchableOpacity
                onPress={() => setIsClearConfirmOpen(false)}
                style={[styles.cancelBtn, { borderColor: colors.borderCard }]}
              >
                <Text style={{ color: colors.textSecondary, fontWeight: '700', fontFamily: FONTS.handwriting }}>
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => {
                  onClearChat();
                  setIsClearConfirmOpen(false);
                }}
                style={[styles.clearBtn, { backgroundColor: colors.pinkDark }]}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontFamily: FONTS.handwriting }}>
                  Clear Chat
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'flex-end',
    paddingTop: 64,
    paddingRight: 14,
  },
  menuCard: {
    width: 245,
    borderRadius: 18,
    borderWidth: 1,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  menuText: {
    fontSize: 14,
    fontWeight: '600',
    fontFamily: FONTS.handwriting,
  },
  badge: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  divider: {
    height: 1,
    marginVertical: 4,
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    padding: 24,
  },
  confirmCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
  },
  warnIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  confirmTitle: {
    fontSize: 17,
    fontWeight: '700',
    fontFamily: FONTS.handwriting,
    marginBottom: 4,
  },
  confirmSub: {
    fontSize: 13,
    fontFamily: FONTS.handwriting,
    textAlign: 'center',
    marginBottom: 20,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  clearBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 12,
    alignItems: 'center',
  },
});
