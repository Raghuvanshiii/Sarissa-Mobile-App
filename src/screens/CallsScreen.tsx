import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Trash2,
  Search,
  Phone,
  Video,
  ArrowUpRight,
  ArrowDownLeft,
  PhoneMissed,
} from 'lucide-react-native';
import { useAppStore, CallHistoryEntry } from '../store/useAppStore';
import { useChatStore } from '../store/useChatStore';
import { useAuthStore } from '../store/useAuthStore';
import { getThemeColors, FONTS } from '../constants/theme';
import { Avatar } from '../components/common/Avatar';
import { formatCallDate } from '../utils/dateUtils';
import { ActiveCallSession } from '../components/calls/CallModal';

type CallFilter = 'all' | 'missed' | 'outgoing' | 'incoming' | 'video';

interface CallsScreenProps {
  onStartCall: (session: ActiveCallSession) => void;
}

export const CallsScreen: React.FC<CallsScreenProps> = ({ onStartCall }) => {
  const currentUser = useAuthStore((s) => s.user);
  const { conversations } = useChatStore();
  const { theme, callHistory, clearCallHistory } = useAppStore();
  const colors = getThemeColors(theme);

  const [filter, setFilter] = useState<CallFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const missedCount = useMemo(
    () => callHistory.filter((c) => c.direction === 'missed' || c.isMissed).length,
    [callHistory]
  );

  const filteredCalls = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return callHistory.filter((c) => {
      if (filter === 'missed' && c.direction !== 'missed' && !c.isMissed) return false;
      if (filter === 'outgoing' && c.direction !== 'outgoing') return false;
      if (filter === 'incoming' && c.direction !== 'incoming') return false;
      if (filter === 'video' && c.callType !== 'video') return false;
      if (!q) return true;
      return c.participantName.toLowerCase().includes(q);
    });
  }, [callHistory, filter, searchQuery]);

  const quickContacts = useMemo(() => {
    return conversations
      .filter((c) => c.type === 'direct')
      .slice(0, 10)
      .map((c) => {
        const other = c.participants.find((p) => String(p._id) !== String(currentUser?._id));
        return {
          conversationId: c._id,
          partnerId: other?._id || '',
          partnerName: other?.fullName || other?.username || 'Contact',
          partnerAvatar: other?.avatar,
        };
      })
      .filter((x) => Boolean(x.partnerId));
  }, [conversations, currentUser?._id]);

  const handleRedial = (entry: CallHistoryEntry, type: 'audio' | 'video') => {
    onStartCall({
      mode: 'outgoing',
      conversationId: entry.conversationId,
      partnerId: entry.participantId,
      partnerName: entry.participantName,
      partnerAvatar: entry.participantAvatar,
      callType: type,
      isGroup: entry.isGroup,
      groupName: entry.isGroup ? entry.participantName : undefined,
    });
  };

  const handleClear = () => {
    if (callHistory.length === 0) return;
    Alert.alert('Clear Call History', 'Remove all call logs from this device?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearCallHistory },
    ]);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['top']}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.surfaceHeader, borderBottomColor: colors.borderSubtle },
        ]}
      >
        <View>
          <Text style={[styles.headerTitle, { color: colors.berryInk }]}>Calls</Text>
          <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
            {callHistory.length} total • {missedCount} missed
          </Text>
        </View>
        {callHistory.length > 0 && (
          <TouchableOpacity
            onPress={handleClear}
            style={[styles.clearBtn, { backgroundColor: colors.dangerBg, borderColor: colors.dangerBorder }]}
          >
            <Trash2 size={16} color={colors.danger} />
            <Text style={[styles.clearText, { color: colors.danger }]}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Search & Filters */}
      <View style={styles.controlsWrap}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          <Search size={17} color={colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search call logs..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.textPrimary }]}
          />
        </View>

        <View style={styles.pillsRow}>
          {[
            { id: 'all' as CallFilter, label: 'All' },
            { id: 'missed' as CallFilter, label: 'Missed' },
            { id: 'outgoing' as CallFilter, label: 'Outgoing' },
            { id: 'incoming' as CallFilter, label: 'Incoming' },
            { id: 'video' as CallFilter, label: 'Video' },
          ].map((pill) => {
            const active = filter === pill.id;
            return (
              <TouchableOpacity
                key={pill.id}
                onPress={() => setFilter(pill.id)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active ? colors.pinkDark : colors.surface,
                    borderColor: active ? colors.pinkDark : colors.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? '#FFFFFF' : colors.textSecondary },
                  ]}
                >
                  {pill.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <FlatList
        data={filteredCalls}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          quickContacts.length > 0 ? (
            <View style={{ marginBottom: 10 }}>
              <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                Quick Dial
              </Text>
              <FlatList
                horizontal
                data={quickContacts}
                keyExtractor={(item) => item.conversationId}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 12, paddingVertical: 6 }}
                renderItem={({ item }) => (
                  <TouchableOpacity
                    onPress={() =>
                      onStartCall({
                        mode: 'outgoing',
                        conversationId: item.conversationId,
                        partnerId: item.partnerId,
                        partnerName: item.partnerName,
                        partnerAvatar: item.partnerAvatar,
                        callType: 'audio',
                      })
                    }
                    style={[
                      styles.quickCard,
                      { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                    ]}
                  >
                    <Avatar
                      uri={item.partnerAvatar}
                      name={item.partnerName}
                      size={44}
                      ringColor={colors.pinkRose}
                    />
                    <Text
                      style={[styles.quickName, { color: colors.textPrimary }]}
                      numberOfLines={1}
                    >
                      {item.partnerName}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          ) : undefined
        }
        renderItem={({ item }) => {
          const isMissed = item.direction === 'missed' || item.isMissed;
          return (
            <View
              style={[
                styles.callRow,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
            >
              <Avatar
                uri={item.participantAvatar}
                name={item.participantName}
                size={48}
                ringColor={isMissed ? colors.danger : colors.pinkRose}
              />

              <View style={styles.callInfo}>
                <Text
                  style={[
                    styles.callerName,
                    { color: isMissed ? colors.danger : colors.textPrimary },
                  ]}
                  numberOfLines={1}
                >
                  {item.participantName}
                </Text>
                <View style={styles.metaRow}>
                  {isMissed ? (
                    <PhoneMissed size={14} color={colors.danger} />
                  ) : item.direction === 'outgoing' ? (
                    <ArrowUpRight size={14} color={colors.online} />
                  ) : (
                    <ArrowDownLeft size={14} color={colors.online} />
                  )}
                  <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                    {item.callType === 'video' ? 'Video' : 'Voice'} •{' '}
                    {item.durationText || item.direction} • {formatCallDate(item.timestamp)}
                  </Text>
                </View>
              </View>

              <View style={styles.dialRow}>
                <TouchableOpacity
                  onPress={() => handleRedial(item, 'audio')}
                  style={[styles.dialBtn, { backgroundColor: colors.surfaceMuted }]}
                >
                  <Phone size={18} color={colors.pinkDark} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => handleRedial(item, 'video')}
                  style={[styles.dialBtn, { backgroundColor: colors.surfaceMuted }]}
                >
                  <Video size={18} color={colors.pinkDark} />
                </TouchableOpacity>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.pinkLight }]}>
              <Phone size={32} color={colors.pinkDark} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No call logs yet
            </Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              Voice and video calls with your friends will appear here.
            </Text>
          </View>
        }
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 23, fontFamily: FONTS.display },
  headerSub: { fontSize: 13, fontFamily: FONTS.handwriting },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
  },
  clearText: { fontSize: 13, fontFamily: FONTS.handwriting, fontWeight: '700' },
  controlsWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
    gap: 10,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 4,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: FONTS.handwriting },
  pillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filterPill: {
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  filterText: { fontSize: 12.5, fontFamily: FONTS.handwriting, fontWeight: '700' },
  listContent: { paddingHorizontal: 14, paddingBottom: 24, gap: 8 },
  sectionTitle: { fontSize: 13, fontFamily: FONTS.handwriting, fontWeight: '700' },
  quickCard: {
    width: 82,
    alignItems: 'center',
    padding: 10,
    borderRadius: 16,
    borderWidth: 1,
    gap: 6,
  },
  quickName: { fontSize: 12, fontFamily: FONTS.handwriting, fontWeight: '700' },
  callRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  callInfo: { flex: 1, gap: 3 },
  callerName: { fontSize: 16, fontFamily: FONTS.handwriting, fontWeight: '700' },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12.5, fontFamily: FONTS.handwriting },
  dialRow: { flexDirection: 'row', gap: 8 },
  dialBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: { alignItems: 'center', paddingVertical: 54, paddingHorizontal: 28, gap: 8 },
  emptyIcon: {
    width: 66,
    height: 66,
    borderRadius: 33,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 19, fontFamily: FONTS.courgette },
  emptySub: { fontSize: 14, fontFamily: FONTS.handwriting, textAlign: 'center' },
});
