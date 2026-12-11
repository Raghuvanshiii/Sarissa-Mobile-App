import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Check, Users, BarChart2 } from 'lucide-react-native';
import { PollData } from './PollModal';
import { PollVotesModal } from './PollVotesModal';
import { useAuthStore } from '../../store/useAuthStore';
import { useChatStore } from '../../store/useChatStore';
import { User } from '../../types';
import { Avatar } from '../common/Avatar';
import { FONTS } from '../../constants/theme';

interface PollCardProps {
  poll: PollData;
  isOwn: boolean;
  onVote: (optionId: string) => void;
}

export const PollCard: React.FC<PollCardProps> = ({ poll, isOwn, onVote }) => {
  const { user: currentUser } = useAuthStore();
  const { activeConversation, conversations } = useChatStore();

  const [isVotesModalOpen, setIsVotesModalOpen] = useState(false);
  const [selectedOptionForVotes, setSelectedOptionForVotes] = useState<string | null>(null);

  const currentUserId = currentUser?._id || '';
  const totalVotes = poll.options.reduce((acc, opt) => acc + (opt.votes?.length || 0), 0);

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
    let embeddedAvatar = '';
    if (typeof voteItem === 'string') {
      uid = voteItem;
    } else if (typeof voteItem === 'object' && voteItem !== null) {
      const v = voteItem as Record<string, string>;
      uid = v.userId || v._id || '';
      embeddedName = v.name || v.username || '';
      embeddedAvatar = v.avatar || '';
    }
    const isCurrent = Boolean(currentUser && currentUser._id === uid);
    const matchedUser = userMap.get(uid);
    return {
      userId: uid,
      name: isCurrent ? 'You' : matchedUser?.fullName || embeddedName || 'Member',
      avatar: isCurrent ? currentUser?.avatar : matchedUser?.avatar || embeddedAvatar,
    };
  };

  return (
    <>
      <View
        style={[
          styles.card,
          {
            backgroundColor: isOwn ? 'rgba(0,0,0,0.04)' : '#FFF5F7',
            borderColor: isOwn ? 'rgba(0,0,0,0.12)' : '#F5BAC6',
          },
        ]}
      >
        <View style={{ marginBottom: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <BarChart2 size={14} color="#8A4A00" />
            <Text style={styles.pollBadge}>POLL</Text>
          </View>
          <Text style={styles.question}>{poll.question}</Text>
          <Text style={styles.subtitle}>
            {poll.allowMultiple ? 'Select one or more' : 'Select one'}
          </Text>
        </View>

        <View style={{ gap: 8 }}>
          {poll.options.map((opt) => {
            const voteCount = opt.votes?.length || 0;
            const percentage = totalVotes > 0 ? Math.round((voteCount / totalVotes) * 100) : 0;
            const hasVoted = Boolean(
              currentUserId &&
                opt.votes?.some((v: unknown) => {
                  const id =
                    typeof v === 'object' && v !== null
                      ? (v as { userId?: string }).userId
                      : v;
                  return id === currentUserId;
                })
            );
            const voters = (opt.votes || []).map(resolveVoter);

            return (
              <TouchableOpacity
                key={opt.id}
                onPress={() => onVote(opt.id)}
                activeOpacity={0.8}
                style={[
                  styles.optBox,
                  {
                    borderColor: hasVoted ? '#C24A68' : isOwn ? 'rgba(0,0,0,0.15)' : '#F5BAC6',
                    backgroundColor: hasVoted
                      ? 'rgba(194,74,104,0.14)'
                      : isOwn
                      ? 'rgba(255,255,255,0.45)'
                      : '#FFFFFF',
                  },
                ]}
              >
                {totalVotes > 0 && (
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${percentage}%` },
                    ]}
                  />
                )}
                <View style={styles.optRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                    <View
                      style={[
                        styles.checkCircle,
                        {
                          backgroundColor: hasVoted ? '#C24A68' : '#FFFFFF',
                          borderColor: hasVoted ? '#C24A68' : '#D4A5B0',
                        },
                      ]}
                    >
                      {hasVoted && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
                    </View>
                    <Text numberOfLines={2} style={styles.optText}>
                      {opt.text}
                    </Text>
                  </View>

                  <TouchableOpacity
                    disabled={voteCount === 0}
                    onPress={() => {
                      if (voteCount > 0) {
                        setSelectedOptionForVotes(opt.id);
                        setIsVotesModalOpen(true);
                      }
                    }}
                    style={styles.statsBtn}
                  >
                    {voters.length > 0 && (
                      <View style={{ flexDirection: 'row', marginRight: 4 }}>
                        {voters.slice(0, 2).map((v, i) => (
                          <View key={v.userId || i} style={{ marginLeft: i > 0 ? -6 : 0 }}>
                            <Avatar uri={v.avatar} name={v.name} size={18} ringWidth={1} />
                          </View>
                        ))}
                      </View>
                    )}
                    <Text style={styles.pctText}>
                      {percentage}% ({voteCount})
                    </Text>
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity
          disabled={totalVotes === 0}
          onPress={() => {
            if (totalVotes > 0) {
              setSelectedOptionForVotes(null);
              setIsVotesModalOpen(true);
            }
          }}
          style={styles.footer}
        >
          <Users size={13} color="#5C404C" />
          <Text style={styles.footerText}>
            {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
          </Text>
        </TouchableOpacity>
      </View>

      <PollVotesModal
        isOpen={isVotesModalOpen}
        onClose={() => setIsVotesModalOpen(false)}
        poll={poll}
        initialOptionId={selectedOptionForVotes}
      />
    </>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 12,
    minWidth: 235,
    maxWidth: 280,
    marginVertical: 2,
  },
  pollBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: '#8A4A00',
    letterSpacing: 0.8,
  },
  question: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2D151D',
    fontFamily: FONTS.handwriting,
  },
  subtitle: {
    fontSize: 12,
    color: '#5C404C',
    fontFamily: FONTS.handwriting,
    marginTop: 2,
  },
  optBox: {
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  progressFill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(194,74,104,0.18)',
  },
  optRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 8,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2D151D',
    fontFamily: FONTS.handwriting,
    flex: 1,
  },
  statsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  pctText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2D151D',
  },
  footer: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.08)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#5C404C',
    fontFamily: FONTS.handwriting,
  },
});
