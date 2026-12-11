import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  RefreshCw,
  Search,
  XCircle,
  Star,
  Phone,
  Video,
  MessageSquare,
  Users,
} from 'lucide-react-native';
import { apiService } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { useChatStore } from '../store/useChatStore';
import { useAppStore } from '../store/useAppStore';
import { getThemeColors, FONTS } from '../constants/theme';
import { Avatar } from '../components/common/Avatar';
import { Conversation, User } from '../types';
import { ActiveCallSession } from '../components/calls/CallModal';

type ContactFilter = 'all' | 'online' | 'favorites';

interface ContactsScreenProps {
  onOpenChat: (conversation: Conversation) => void;
  onStartCall: (session: ActiveCallSession) => void;
}

export const ContactsScreen: React.FC<ContactsScreenProps> = ({
  onOpenChat,
  onStartCall,
}) => {
  const currentUser = useAuthStore((s) => s.user);
  const { startDirectChat, setActiveConversation, presences } = useChatStore();
  const { theme, favoriteContacts, toggleFavoriteContact } = useAppStore();
  const colors = getThemeColors(theme);

  const [users, setUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<ContactFilter>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadDirectory = async (q = searchQuery) => {
    setIsLoading(true);
    try {
      const res = await apiService.searchUsers(q.trim());
      setUsers(
        (res.users || []).filter(
          (u) => String(u._id) !== String(currentUser?._id)
        )
      );
    } catch {
      // Keep existing list on transient error
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadDirectory(searchQuery);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const enrichedUsers = useMemo(() => {
    return users.map((u) => {
      const liveStatus = presences[u._id]?.status || u.status;
      return { ...u, liveStatus };
    });
  }, [users, presences]);

  const onlineCount = useMemo(
    () => enrichedUsers.filter((u) => u.liveStatus === 'online').length,
    [enrichedUsers]
  );
  const favCount = useMemo(
    () => enrichedUsers.filter((u) => Boolean(favoriteContacts[u._id])).length,
    [enrichedUsers, favoriteContacts]
  );

  const filteredUsers = useMemo(() => {
    return enrichedUsers.filter((u) => {
      if (filter === 'online') return u.liveStatus === 'online';
      if (filter === 'favorites') return Boolean(favoriteContacts[u._id]);
      return true;
    });
  }, [enrichedUsers, filter, favoriteContacts]);

  const handleMessageUser = async (contact: User) => {
    setBusyId(contact._id);
    const conv = await startDirectChat(contact._id);
    setBusyId(null);
    if (conv) {
      setActiveConversation(conv);
      onOpenChat(conv);
    }
  };

  const handleCallUser = async (contact: User, callType: 'audio' | 'video') => {
    setBusyId(contact._id);
    const conv = await startDirectChat(contact._id);
    setBusyId(null);
    if (conv) {
      onStartCall({
        mode: 'outgoing',
        conversationId: conv._id,
        partnerId: contact._id,
        partnerName: contact.fullName || contact.username,
        partnerAvatar: contact.avatar,
        callType,
        isGroup: false,
      });
    }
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
          <Text style={[styles.headerTitle, { color: colors.berryInk }]}>Contacts</Text>
          <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
            {onlineCount} online • {enrichedUsers.length} people
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => loadDirectory(searchQuery)}
          style={[styles.refreshBtn, { backgroundColor: colors.surface }]}
        >
          <RefreshCw size={18} color={colors.pinkDark} />
        </TouchableOpacity>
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
            placeholder="Find friends by name or @username..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.textPrimary }]}
          />
          {Boolean(searchQuery) && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <XCircle size={17} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.pillsRow}>
          {[
            { id: 'all' as ContactFilter, label: `All (${enrichedUsers.length})` },
            { id: 'online' as ContactFilter, label: `Online (${onlineCount})` },
            { id: 'favorites' as ContactFilter, label: `Favorites (${favCount})` },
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

      {/* Contacts List */}
      <FlatList
        data={filteredUsers}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={() => loadDirectory(searchQuery)}
            tintColor={colors.pinkDark}
          />
        }
        renderItem={({ item }) => {
          const isFav = Boolean(favoriteContacts[item._id]);
          const isBusy = busyId === item._id;

          return (
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => handleMessageUser(item)}
              style={[
                styles.contactCard,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
            >
              <Avatar
                uri={item.avatar}
                name={item.fullName}
                size={50}
                status={item.liveStatus}
                showStatus
                ringColor={item.liveStatus === 'online' ? colors.online : colors.pinkRose}
              />

              <View style={styles.infoCol}>
                <Text style={[styles.nameText, { color: colors.textPrimary }]} numberOfLines={1}>
                  {item.fullName}
                </Text>
                <Text style={[styles.handleText, { color: colors.pinkDark }]} numberOfLines={1}>
                  @{item.username}
                </Text>
                {Boolean(item.bio) && (
                  <Text style={[styles.bioText, { color: colors.textMuted }]} numberOfLines={1}>
                    {item.bio}
                  </Text>
                )}
              </View>

              <View style={styles.actionsRow}>
                <TouchableOpacity
                  onPress={() => toggleFavoriteContact(item._id)}
                  style={styles.smallBtn}
                >
                  <Star
                    size={18}
                    color={isFav ? '#F59E0B' : colors.textMuted}
                    fill={isFav ? '#F59E0B' : 'transparent'}
                  />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleCallUser(item, 'audio')}
                  disabled={isBusy}
                  style={[styles.actionCircle, { backgroundColor: colors.surfaceMuted }]}
                >
                  <Phone size={17} color={colors.pinkDark} />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleCallUser(item, 'video')}
                  disabled={isBusy}
                  style={[styles.actionCircle, { backgroundColor: colors.surfaceMuted }]}
                >
                  <Video size={17} color={colors.pinkDark} />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => handleMessageUser(item)}
                  disabled={isBusy}
                  style={[styles.actionCircle, { backgroundColor: colors.pinkDark }]}
                >
                  {isBusy ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <MessageSquare size={16} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          !isLoading ? (
            <View style={styles.emptyBox}>
              <Users size={42} color={colors.pinkRose} />
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                No contacts found
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                Try searching with another name or handle.
              </Text>
            </View>
          ) : undefined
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
  refreshBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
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
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: FONTS.handwriting,
  },
  pillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 14,
    paddingTop: 6,
    paddingBottom: 24,
    gap: 8,
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  infoCol: {
    flex: 1,
    gap: 2,
  },
  nameText: {
    fontSize: 16,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  handleText: {
    fontSize: 13,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  bioText: {
    fontSize: 12,
    fontFamily: FONTS.handwriting,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  smallBtn: { padding: 4 },
  actionCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 56,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: FONTS.courgette,
  },
  emptySub: {
    fontSize: 14,
    fontFamily: FONTS.handwriting,
  },
});
