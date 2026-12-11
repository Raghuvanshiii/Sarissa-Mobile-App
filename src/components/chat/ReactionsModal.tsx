import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { X, Smile, Trash2 } from 'lucide-react-native';
import { Message, Conversation, User, Reaction } from '../../types';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { WhatsAppEmoji } from '../common/WhatsAppEmoji';
import { Avatar } from '../common/Avatar';

interface ReactionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  message: Message | null;
  activeConversation: Conversation | null;
  currentUser: User | null;
  initialEmoji?: string | null;
  onRemoveReaction: (messageId: string, emoji: string) => void;
}

export const ReactionsModal: React.FC<ReactionsModalProps> = ({
  isOpen,
  onClose,
  message,
  activeConversation,
  currentUser,
  initialEmoji,
  onRemoveReaction,
}) => {
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);
  const [selectedTab, setSelectedTab] = useState<string>('all');

  useEffect(() => {
    if (isOpen) setSelectedTab(initialEmoji || 'all');
  }, [isOpen, initialEmoji]);

  const reactors = useMemo(() => {
    if (!message?.reactions?.length) return [];
    const currentUserId = currentUser?._id ? String(currentUser._id) : '';

    return message.reactions.map((r: Reaction, index: number) => {
      const rawUser = r.userId;
      const isUserObj = typeof rawUser === 'object' && rawUser !== null;
      const rawUid = isUserObj
        ? String((rawUser as { _id?: string })._id || '')
        : String(rawUser || '');
      const isCurrentUser = Boolean(currentUserId && rawUid === currentUserId);

      let name = '';
      let username = '';
      let avatar: string | undefined;

      if (isCurrentUser) {
        name = 'You';
        username = currentUser?.username || '';
        avatar = currentUser?.avatar;
      } else if (isUserObj) {
        const u = rawUser as { fullName?: string; username?: string; avatar?: string };
        name = u.fullName || u.username || '';
        username = u.username || '';
        avatar = u.avatar;
      }

      if ((!name || name === 'User') && activeConversation?.participants) {
        const participant = activeConversation.participants.find(
          (p) => String(p._id) === rawUid
        );
        if (participant) {
          name = participant.fullName || participant.username || 'User';
          username = participant.username || '';
          avatar = avatar || participant.avatar;
        }
      }

      return {
        id: `${rawUid || index}-${r.emoji}`,
        name: name || (isCurrentUser ? 'You' : 'User'),
        username,
        avatar,
        emoji: r.emoji,
        isCurrentUser,
      };
    });
  }, [message, activeConversation, currentUser]);

  const tabCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    reactors.forEach((r) => {
      counts[r.emoji] = (counts[r.emoji] || 0) + 1;
    });
    return counts;
  }, [reactors]);

  const filteredReactors = useMemo(() => {
    const list = selectedTab === 'all' ? reactors : reactors.filter((r) => r.emoji === selectedTab);
    return [...list].sort((a, b) => (b.isCurrentUser ? 1 : 0) - (a.isCurrentUser ? 1 : 0));
  }, [reactors, selectedTab]);

  if (!message) return null;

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
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Smile size={18} color={colors.pinkDark} />
              <Text style={[styles.title, { color: colors.textPrimary }]}>
                Reactions ({reactors.length})
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={[styles.tabsBar, { backgroundColor: colors.surfaceMuted, borderBottomColor: colors.borderCard }]}
            contentContainerStyle={{ paddingHorizontal: 10, gap: 6, alignItems: 'center' }}
          >
            <TouchableOpacity
              onPress={() => setSelectedTab('all')}
              style={[
                styles.tabPill,
                { backgroundColor: selectedTab === 'all' ? colors.pinkDark : colors.surface, borderColor: colors.borderCard },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: selectedTab === 'all' ? '#FFFFFF' : colors.textSecondary }}>
                All {reactors.length}
              </Text>
            </TouchableOpacity>
            {Object.entries(tabCounts).map(([emoji, count]) => (
              <TouchableOpacity
                key={emoji}
                onPress={() => setSelectedTab(emoji)}
                style={[
                  styles.tabPill,
                  { backgroundColor: selectedTab === emoji ? colors.pinkDark : colors.surface, borderColor: colors.borderCard },
                ]}
              >
                <WhatsAppEmoji emoji={emoji} size={15} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: selectedTab === emoji ? '#FFFFFF' : colors.textSecondary }}>
                  {count}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <ScrollView style={{ maxHeight: 320 }} contentContainerStyle={{ padding: 8, gap: 4 }}>
            {filteredReactors.map((r) => (
              <TouchableOpacity
                key={r.id}
                disabled={!r.isCurrentUser}
                onPress={() => {
                  if (r.isCurrentUser && message) {
                    onRemoveReaction(message._id, r.emoji);
                  }
                }}
                style={styles.row}
              >
                <Avatar uri={r.avatar} name={r.name} size={38} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                    {r.name}
                  </Text>
                  {r.isCurrentUser ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Text style={{ fontSize: 12, color: colors.pinkDark, fontWeight: '600', fontFamily: FONTS.handwriting }}>
                        Tap to remove
                      </Text>
                      <Trash2 size={11} color={colors.pinkDark} />
                    </View>
                  ) : (
                    !!r.username && (
                      <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                        @{r.username}
                      </Text>
                    )
                  )}
                </View>
                <WhatsAppEmoji emoji={r.emoji} size={22} />
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={[styles.footer, { backgroundColor: colors.pinkLight, borderTopColor: colors.borderCard }]}>
            <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
              Tap on your reaction to remove it
            </Text>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: 16 },
  card: { borderRadius: 24, borderWidth: 1, overflow: 'hidden' },
  header: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '700', fontFamily: FONTS.handwriting },
  tabsBar: { maxHeight: 46, borderBottomWidth: 1 },
  tabPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 9, borderRadius: 12 },
  footer: { paddingVertical: 10, borderTopWidth: 1, alignItems: 'center' },
});
