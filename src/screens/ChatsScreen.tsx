import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  RefreshControl,
  StyleSheet,
  Platform,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Sun,
  Moon,
  Users,
  SquarePen,
  Search,
  XCircle,
  Star,
  VolumeX,
  Check,
  CheckCheck,
  ChevronDown,
  ChevronRight,
  MessageSquarePlus,
  MessagesSquare,
} from 'lucide-react-native';
import { useAuthStore } from '../store/useAuthStore';
import { useChatStore } from '../store/useChatStore';
import { useAppStore } from '../store/useAppStore';
import { getThemeColors, FONTS } from '../constants/theme';
import { Avatar } from '../components/common/Avatar';
import { parseSpecialMessage } from '../utils/media';
import { Conversation, Message } from '../types';

function formatConversationTimestamp(dateStr?: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

type FilterTab = 'all' | 'unread' | 'favorites' | 'groups';

interface ChatsScreenProps {
  onOpenChat: (conversation: Conversation) => void;
}

export const ChatsScreen: React.FC<ChatsScreenProps> = ({ onOpenChat }) => {
  const { user, openProfileModal } = useAuthStore();
  const {
    conversations,
    isLoadingConversations,
    fetchConversations,
    setActiveConversation,
    typingUsers,
    presences,
    openNewChatModal,
    openCreateGroupModal,
  } = useChatStore();
  const {
    theme,
    toggleTheme,
    favoriteConversations,
    toggleFavoriteConversation,
    mutedConversations,
    setConversationMuted,
  } = useAppStore();
  const colors = getThemeColors(theme);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');
  const [favoritesExpanded, setFavoritesExpanded] = useState(true);

  const getConversationTitle = (conv: Conversation): string => {
    if (conv.type === 'group') return conv.name || 'Unnamed Group';
    const other = conv.participants.find((p) => String(p._id) !== String(user?._id));
    return other?.fullName || other?.username || 'Direct Chat';
  };

  const getConversationAvatar = (conv: Conversation): string | undefined => {
    if (conv.type === 'group') return conv.avatar;
    const other = conv.participants.find((p) => String(p._id) !== String(user?._id));
    return other?.avatar;
  };

  const getOtherParticipant = (conv: Conversation) => {
    if (conv.type === 'group') return null;
    return conv.participants.find((p) => String(p._id) !== String(user?._id)) || null;
  };

  const formatLastMessagePreview = (msg?: Message): string => {
    if (!msg) return 'Start a conversation...';
    if (msg.deletedForEveryone || msg.deletedAt) return '🚫 Message was deleted';
    const special = parseSpecialMessage(msg.content);
    if (special?._type === 'poll') return `📊 Poll: ${special.question}`;
    if (special?._type === 'contact') return `👤 Contact: ${special.name || special.fullName || 'Contact'}`;
    if (special?._type === 'sticker') return '🩷 Sticker';
    if (special?._type === 'gif') return '🎞️ GIF';
    if (msg.content && msg.content.trim()) return msg.content;
    if (msg.attachments?.length) {
      const first = msg.attachments[0];
      if (first.resourceType === 'image') return '📷 Photo';
      if (first.resourceType === 'video') return '🎥 Video';
      if (first.resourceType === 'audio') return '🎙️ Voice note';
      return `📄 ${first.originalName || 'Document'}`;
    }
    return 'Message';
  };

  const { unreadCount, favCount, groupCount, filteredList, favoriteList, regularList } =
    useMemo(() => {
      const q = searchQuery.trim().toLowerCase();
      let unread = 0;
      let fav = 0;
      let groups = 0;

      conversations.forEach((c) => {
        if ((c.unreadCount || 0) > 0) unread += 1;
        if (favoriteConversations[c._id]) fav += 1;
        if (c.type === 'group') groups += 1;
      });

      const filtered = conversations.filter((c) => {
        if (filterTab === 'unread' && (c.unreadCount || 0) === 0) return false;
        if (filterTab === 'favorites' && !favoriteConversations[c._id]) return false;
        if (filterTab === 'groups' && c.type !== 'group') return false;
        if (!q) return true;
        const title = getConversationTitle(c).toLowerCase();
        const preview = formatLastMessagePreview(c.lastMessage).toLowerCase();
        const otherUsername = getOtherParticipant(c)?.username?.toLowerCase() || '';
        return title.includes(q) || preview.includes(q) || otherUsername.includes(q);
      });

      const favs = filtered.filter((c) => Boolean(favoriteConversations[c._id]));
      const regs =
        filterTab === 'favorites'
          ? []
          : filtered.filter((c) => !favoriteConversations[c._id]);

      return {
        unreadCount: unread,
        favCount: fav,
        groupCount: groups,
        filteredList: filtered,
        favoriteList: favs,
        regularList: regs,
      };
    }, [conversations, searchQuery, filterTab, favoriteConversations, user?._id]);

  const handleOpen = (conv: Conversation) => {
    setActiveConversation(conv);
    onOpenChat(conv);
  };

  const handleLongPress = (conv: Conversation) => {
    const title = getConversationTitle(conv);
    const isFav = Boolean(favoriteConversations[conv._id]);
    const isMuted = Boolean(mutedConversations[conv._id]);

    Alert.alert(title, 'Conversation quick actions', [
      {
        text: isFav ? 'Remove from Favorites' : 'Add to Favorites',
        onPress: () => toggleFavoriteConversation(conv._id),
      },
      {
        text: isMuted ? 'Unmute Notifications' : 'Mute for 8 Hours',
        onPress: () => setConversationMuted(conv._id, isMuted ? 'unmute' : '8h'),
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const renderConversationRow = (conv: Conversation) => {
    const title = getConversationTitle(conv);
    const avatar = getConversationAvatar(conv);
    const other = getOtherParticipant(conv);
    const livePresence = other ? presences[other._id]?.status || other.status : undefined;
    const activeTyping = (typingUsers[conv._id] || []).filter(
      (t) => String(t.userId) !== String(user?._id)
    );
    const isMuted = Boolean(mutedConversations[conv._id]);
    const isFav = Boolean(favoriteConversations[conv._id]);
    const unread = conv.unreadCount || 0;
    const lastMsg = conv.lastMessage;
    const isOwnLast =
      lastMsg?.senderId &&
      String(typeof lastMsg.senderId === 'object' ? lastMsg.senderId._id : lastMsg.senderId) ===
        String(user?._id);

    const previewText =
      activeTyping.length > 0
        ? conv.type === 'group'
          ? `${activeTyping[0].fullName || 'Someone'} is typing...`
          : 'typing...'
        : formatLastMessagePreview(lastMsg);

    const timestamp = lastMsg?.createdAt || conv.updatedAt;

    return (
      <TouchableOpacity
        key={conv._id}
        activeOpacity={0.78}
        onPress={() => handleOpen(conv)}
        onLongPress={() => handleLongPress(conv)}
        style={[
          styles.rowCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.borderSubtle,
          },
        ]}
      >
        <Avatar
          uri={avatar}
          name={title}
          size={52}
          status={livePresence}
          showStatus={conv.type === 'direct'}
          ringColor={unread > 0 ? colors.pinkDark : colors.pinkRose}
          ringWidth={unread > 0 ? 2.5 : 1.5}
        />

        <View style={styles.rowCenter}>
          <View style={styles.rowTopLine}>
            <View style={styles.titleRow}>
              {conv.type === 'group' && (
                <Users size={14} color={colors.pinkDark} />
              )}
              <Text
                style={[styles.rowTitle, { color: colors.textPrimary }]}
                numberOfLines={1}
              >
                {title}
              </Text>
              {isFav && <Star size={13} color="#F59E0B" fill="#F59E0B" />}
              {isMuted && (
                <VolumeX size={13} color={colors.textMuted} />
              )}
            </View>
            <Text
              style={[
                styles.timeText,
                { color: unread > 0 ? colors.pinkDark : colors.textMuted },
              ]}
            >
              {formatConversationTimestamp(timestamp)}
            </Text>
          </View>

          <View style={styles.rowBottomLine}>
            <View style={styles.previewWrap}>
              {isOwnLast &&
                lastMsg &&
                !lastMsg.deletedForEveryone &&
                !lastMsg.deletedAt &&
                activeTyping.length === 0 && (
                  lastMsg.status === 'read' || (lastMsg.readBy?.length || 0) > 1 ? (
                    <CheckCheck size={15} color={colors.readBlue} />
                  ) : lastMsg.status === 'delivered' ? (
                    <CheckCheck size={15} color={colors.textMuted} />
                  ) : (
                    <Check size={15} color={colors.textMuted} />
                  )
                )}
              <Text
                style={[
                  styles.previewText,
                  {
                    color:
                      activeTyping.length > 0 ? colors.pinkDark : colors.textSecondary,
                    fontWeight: unread > 0 ? '700' : '400',
                  },
                ]}
                numberOfLines={1}
              >
                {previewText}
              </Text>
            </View>

            {unread > 0 && (
              <View style={[styles.unreadBadge, { backgroundColor: colors.pinkDark }]}>
                <Text style={styles.unreadText}>
                  {unread > 99 ? '99+' : unread}
                </Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>
    );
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
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={openProfileModal}>
            <Avatar
              uri={user?.avatar}
              name={user?.fullName || 'Me'}
              size={38}
              status={user?.status}
              showStatus
              ringColor={colors.pinkRose}
            />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.berryInk }]}>Sarissa</Text>
        </View>

        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={toggleTheme}
            style={[styles.iconBtn, { backgroundColor: colors.surface }]}
          >
            {theme === 'dark' ? (
              <Sun size={19} color={colors.pinkDark} />
            ) : (
              <Moon size={19} color={colors.pinkDark} />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            onPress={openCreateGroupModal}
            style={[styles.iconBtn, { backgroundColor: colors.surface }]}
          >
            <Users size={19} color={colors.pinkDark} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={openNewChatModal}
            style={[styles.iconBtn, { backgroundColor: colors.pinkDark }]}
          >
            <SquarePen size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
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
            placeholder="Search chats, people, messages..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.textPrimary }]}
          />
          {Boolean(searchQuery) && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <XCircle size={17} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Pills */}
        <View style={styles.pillsRow}>
          {[
            { id: 'all' as FilterTab, label: 'All', count: conversations.length },
            { id: 'unread' as FilterTab, label: 'Unread', count: unreadCount },
            { id: 'favorites' as FilterTab, label: 'Favorites', count: favCount },
            { id: 'groups' as FilterTab, label: 'Groups', count: groupCount },
          ].map((pill) => {
            const active = filterTab === pill.id;
            return (
              <TouchableOpacity
                key={pill.id}
                onPress={() => setFilterTab(pill.id)}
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
                  {pill.count > 0 && pill.id !== 'all' ? ` (${pill.count})` : ''}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Conversations List */}
      <FlatList
        data={
          filterTab === 'favorites'
            ? favoriteList
            : [
                ...(favoriteList.length > 0 && filterTab === 'all' ? [{ _section: 'fav' } as any] : []),
                ...(favoritesExpanded && filterTab === 'all' ? favoriteList : []),
                ...(favoriteList.length > 0 && regularList.length > 0 && filterTab === 'all'
                  ? [{ _section: 'all' } as any]
                  : []),
                ...regularList,
              ]
        }
        keyExtractor={(item, idx) => item._section || item._id || String(idx)}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl
            refreshing={isLoadingConversations}
            onRefresh={fetchConversations}
            tintColor={colors.pinkDark}
          />
        }
        renderItem={({ item }) => {
          if (item._section === 'fav') {
            return (
              <TouchableOpacity
                onPress={() => setFavoritesExpanded((v) => !v)}
                style={styles.sectionHeader}
              >
                <Star size={13} color="#F59E0B" fill="#F59E0B" />
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  Favorites ({favoriteList.length})
                </Text>
                {favoritesExpanded ? (
                  <ChevronDown size={14} color={colors.textMuted} />
                ) : (
                  <ChevronRight size={14} color={colors.textMuted} />
                )}
              </TouchableOpacity>
            );
          }
          if (item._section === 'all') {
            return (
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
                  All Conversations
                </Text>
              </View>
            );
          }
          return renderConversationRow(item);
        }}
        ListEmptyComponent={
          !isLoadingConversations ? (
            <View style={styles.emptyBox}>
              <View style={[styles.emptyIcon, { backgroundColor: colors.pinkLight }]}>
                <MessagesSquare size={34} color={colors.pinkDark} />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                {searchQuery ? 'No matching chats' : 'No conversations yet'}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                Start a direct message or create a group with your friends.
              </Text>
              <View style={styles.emptyBtns}>
                <TouchableOpacity
                  onPress={openNewChatModal}
                  style={[styles.emptyPrimaryBtn, { backgroundColor: colors.pinkDark }]}
                >
                  <MessageSquarePlus size={16} color="#FFFFFF" />
                  <Text style={styles.emptyBtnText}>New Chat</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={openCreateGroupModal}
                  style={[
                    styles.emptySecondaryBtn,
                    { borderColor: colors.pinkRose, backgroundColor: colors.surface },
                  ]}
                >
                  <Users size={16} color={colors.pinkDark} />
                  <Text style={[styles.emptySecondaryText, { color: colors.pinkDark }]}>
                    New Group
                  </Text>
                </TouchableOpacity>
              </View>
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
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 24,
    fontFamily: FONTS.display,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontSize: 13,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  rowCenter: {
    flex: 1,
    gap: 4,
  },
  rowTopLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  rowTitle: {
    fontSize: 17,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
    flexShrink: 1,
  },
  timeText: {
    fontSize: 12,
    fontFamily: FONTS.handwriting,
  },
  rowBottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  previewWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  previewText: {
    fontSize: 14,
    fontFamily: FONTS.handwriting,
    flex: 1,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 54,
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 19,
    fontFamily: FONTS.courgette,
  },
  emptySub: {
    fontSize: 14,
    fontFamily: FONTS.handwriting,
    textAlign: 'center',
  },
  emptyBtns: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  emptyPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 18,
  },
  emptyBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  emptySecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
  },
  emptySecondaryText: {
    fontSize: 15,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
});
