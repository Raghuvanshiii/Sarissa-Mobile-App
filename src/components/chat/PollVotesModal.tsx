import React, { useState, useMemo, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { X, BarChart2, Users, Check, CheckCircle2 } from 'lucide-react-native';
import { PollData } from './PollModal';
import { useAuthStore } from '../../store/useAuthStore';
import { useChatStore } from '../../store/useChatStore';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { User } from '../../types';
import { Avatar } from '../common/Avatar';

interface PollVotesModalProps {
  isOpen: boolean;
  onClose: () => void;
  poll: PollData;
  initialOptionId?: string | null;
}

export const PollVotesModal: React.FC<PollVotesModalProps> = ({
  isOpen,
  onClose,
  poll,
  initialOptionId = null,
}) => {
  const { user: currentUser } = useAuthStore();
  const { activeConversation, conversations } = useChatStore();
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(initialOptionId);

  useEffect(() => {
    if (isOpen) setSelectedOptionId(initialOptionId);
  }, [isOpen, initialOptionId]);

  const userMap = useMemo(() => {
    const map = new Map<string, User>();
    if (currentUser) map.set(currentUser._id, currentUser);
    activeConversation?.participants?.forEach((p) => map.set(p._id, p));
    conversations?.forEach((c) => {
      c.participants?.forEach((p) => {
        if (!map.has(p._id)) map.set(p._id, p);
      });
    });
    return map;
  }, [currentUser, activeConversation, conversations]);

  const resolveVoter = (voteItem: string | unknown) => {
    let uid = '';
    let embeddedName = '';
    let embeddedUsername = '';
    let embeddedAvatar = '';

    if (typeof voteItem === 'string') {
      uid = voteItem;
    } else if (typeof voteItem === 'object' && voteItem !== null) {
      const v = voteItem as Record<string, string>;
      uid = v.userId || v._id || '';
      embeddedName = v.name || '';
      embeddedUsername = v.username || '';
      embeddedAvatar = v.avatar || '';
    }

    const isCurrent = Boolean(currentUser && currentUser._id === uid);
    const matchedUser = userMap.get(uid);

    return {
      userId: uid,
      name: isCurrent
        ? 'You'
        : matchedUser?.fullName || embeddedName || matchedUser?.username || embeddedUsername || 'Member',
      username: isCurrent
        ? currentUser?.username || ''
        : matchedUser?.username || embeddedUsername || '',
      avatar: isCurrent ? currentUser?.avatar : matchedUser?.avatar || embeddedAvatar,
      isCurrentUser: isCurrent,
    };
  };

  const totalVotes = poll.options.reduce((acc, opt) => acc + (opt.votes?.length || 0), 0);
  const displayedOptions = selectedOptionId
    ? poll.options.filter((o) => o.id === selectedOptionId)
    : poll.options;

  return (
    <Modal visible={isOpen} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          onPress={(e) => e.stopPropagation()}
          style={[styles.card, { backgroundColor: colors.background, borderColor: colors.borderCard }]}
        >
          {/* Header */}
          <View
            style={[
              styles.header,
              { backgroundColor: colors.pinkLight, borderBottomColor: colors.borderCard },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View
                style={[
                  styles.iconBox,
                  { backgroundColor: colors.surface, borderColor: colors.borderCard },
                ]}
              >
                <BarChart2 size={18} color={colors.pinkDark} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.title, { color: colors.textPrimary }]}>
                  Poll Votes ({totalVotes})
                </Text>
                <Text numberOfLines={1} style={[styles.sub, { color: colors.textSecondary }]}>
                  {poll.question}
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} style={{ padding: 4 }}>
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Filter Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={[styles.tabsBar, { borderBottomColor: colors.borderCard, backgroundColor: colors.surfaceMuted }]}
            contentContainerStyle={{ paddingHorizontal: 12, gap: 8, alignItems: 'center' }}
          >
            <TouchableOpacity
              onPress={() => setSelectedOptionId(null)}
              style={[
                styles.tabPill,
                {
                  backgroundColor: selectedOptionId === null ? colors.pinkDark : colors.surface,
                  borderColor: colors.borderCard,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  fontFamily: FONTS.handwriting,
                  color: selectedOptionId === null ? '#FFFFFF' : colors.textSecondary,
                }}
              >
                All ({totalVotes})
              </Text>
            </TouchableOpacity>

            {poll.options.map((opt) => {
              const count = opt.votes?.length || 0;
              const active = selectedOptionId === opt.id;
              return (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => setSelectedOptionId(opt.id)}
                  style={[
                    styles.tabPill,
                    {
                      backgroundColor: active ? colors.pinkDark : colors.surface,
                      borderColor: colors.borderCard,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      fontFamily: FONTS.handwriting,
                      maxWidth: 110,
                      color: active ? '#FFFFFF' : colors.textSecondary,
                    }}
                  >
                    {opt.text} ({count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ padding: 14, gap: 12 }}>
            {displayedOptions.map((opt) => {
              const count = opt.votes?.length || 0;
              const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
              const voters = (opt.votes || []).map(resolveVoter);
              return (
                <View
                  key={opt.id}
                  style={[
                    styles.optCard,
                    { backgroundColor: colors.surface, borderColor: colors.borderCard },
                  ]}
                >
                  <View
                    style={[
                      styles.optHeader,
                      { backgroundColor: colors.pinkBaby, borderBottomColor: colors.borderCard },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                      <Check size={14} color={colors.pinkDark} strokeWidth={3} />
                      <Text numberOfLines={1} style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting, flex: 1 }}>
                        {opt.text}
                      </Text>
                    </View>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.pinkDark }}>
                      {pct}% ({count})
                    </Text>
                  </View>

                  <View style={{ padding: 8, gap: 6 }}>
                    {voters.length === 0 ? (
                      <Text style={{ textAlign: 'center', paddingVertical: 10, fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                        No votes for this option yet
                      </Text>
                    ) : (
                      voters.map((v, i) => (
                        <View key={v.userId || i} style={styles.voterRow}>
                          <Avatar uri={v.avatar} name={v.name} size={34} />
                          <View style={{ flex: 1 }}>
                            <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                              {v.name}
                            </Text>
                            {!!v.username && (
                              <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                                @{v.username}
                              </Text>
                            )}
                          </View>
                          <View style={[styles.votedBadge, { backgroundColor: colors.pinkLight, borderColor: colors.borderCard }]}>
                            <CheckCircle2 size={12} color={colors.pinkDark} />
                            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.pinkDark }}>
                              Voted
                            </Text>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>

          <View
            style={[
              styles.footer,
              { backgroundColor: colors.pinkLight, borderTopColor: colors.borderCard },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Users size={14} color={colors.pinkDark} />
              <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                {poll.allowMultiple ? 'Multiple votes allowed' : 'Single vote only'}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={[styles.closeBtn, { borderColor: colors.borderCard }]}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                Close
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    fontFamily: FONTS.handwriting,
  },
  sub: {
    fontSize: 12,
    fontFamily: FONTS.handwriting,
  },
  tabsBar: {
    maxHeight: 46,
    borderBottomWidth: 1,
  },
  tabPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    borderWidth: 1,
  },
  optCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
  },
  optHeader: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  voterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  votedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  footer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 10,
    borderWidth: 1,
  },
});
