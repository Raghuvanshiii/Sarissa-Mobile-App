import React, { useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  StyleSheet,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, Trash2, ChevronRight, Sparkles } from 'lucide-react-native';
import { useStoryStore } from '../store/useStoryStore';
import { useAuthStore } from '../store/useAuthStore';
import { useAppStore } from '../store/useAppStore';
import { getThemeColors, FONTS } from '../constants/theme';
import { Avatar } from '../components/common/Avatar';
import { formatStoryTime } from '../utils/dateUtils';

export const StoriesScreen: React.FC = () => {
  const user = useAuthStore((s) => s.user);
  const {
    myStories,
    otherStories,
    isLoading,
    fetchStories,
    openStoryViewer,
    openCreateStory,
    deleteStory,
  } = useStoryStore();
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const { unviewedGroups, viewedGroups } = useMemo(() => {
    const unviewed: { group: (typeof otherStories)[number]; index: number }[] = [];
    const viewed: { group: (typeof otherStories)[number]; index: number }[] = [];

    otherStories.forEach((group, idx) => {
      if (group.hasUnviewed) unviewed.push({ group, index: idx });
      else viewed.push({ group, index: idx });
    });

    return { unviewedGroups: unviewed, viewedGroups: viewed };
  }, [otherStories]);

  const latestMyStory = myStories[myStories.length - 1];

  const handleDeleteLatestMyStory = () => {
    if (!latestMyStory) return;
    Alert.alert('Delete Latest Story', 'Remove your latest story update?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteStory(latestMyStory._id),
      },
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
          <Text style={[styles.headerTitle, { color: colors.berryInk }]}>Stories</Text>
          <Text style={[styles.headerSub, { color: colors.textSecondary }]}>
            Moments disappear after 24 hours
          </Text>
        </View>
        <TouchableOpacity
          onPress={openCreateStory}
          style={[styles.addBtn, { backgroundColor: colors.pinkDark }]}
        >
          <Plus size={18} color="#FFFFFF" />
          <Text style={styles.addBtnText}>Add Story</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollBody}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={fetchStories}
            tintColor={colors.pinkDark}
          />
        }
      >
        {/* My Story Card */}
        <TouchableOpacity
          activeOpacity={0.82}
          onPress={() => (myStories.length > 0 ? openStoryViewer(-1, 0) : openCreateStory())}
          style={[
            styles.myStoryCard,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          <View style={styles.avatarPlusWrap}>
            <Avatar
              uri={user?.avatar}
              name={user?.fullName || 'Me'}
              size={58}
              ringColor={myStories.length > 0 ? colors.pinkDark : colors.borderCard}
              ringWidth={myStories.length > 0 ? 3 : 1.5}
            />
            <TouchableOpacity
              onPress={openCreateStory}
              style={[styles.plusBadge, { backgroundColor: colors.pinkDark }]}
            >
              <Plus size={14} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          <View style={styles.myStoryInfo}>
            <Text style={[styles.storyAuthor, { color: colors.textPrimary }]}>My Story</Text>
            <Text style={[styles.storyMeta, { color: colors.textSecondary }]}>
              {myStories.length > 0
                ? `${myStories.length} active update${myStories.length > 1 ? 's' : ''} • ${formatStoryTime(
                    latestMyStory.createdAt
                  )}`
                : 'Tap to share photo, video, text or link'}
            </Text>
          </View>

          {myStories.length > 0 && (
            <TouchableOpacity
              onPress={handleDeleteLatestMyStory}
              style={[styles.trashBtn, { backgroundColor: colors.dangerBg }]}
            >
              <Trash2 size={16} color={colors.danger} />
            </TouchableOpacity>
          )}
        </TouchableOpacity>

        {/* Recent Unviewed */}
        {unviewedGroups.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              Recent Updates ({unviewedGroups.length})
            </Text>
            {unviewedGroups.map(({ group, index }) => {
              const latest = group.stories[group.stories.length - 1];
              return (
                <TouchableOpacity
                  key={group.user._id}
                  onPress={() => openStoryViewer(index, 0)}
                  style={[
                    styles.storyRow,
                    { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                  ]}
                >
                  <Avatar
                    uri={group.user.avatar}
                    name={group.user.fullName}
                    size={52}
                    ringColor={colors.pinkDark}
                    ringWidth={3}
                  />
                  <View style={styles.myStoryInfo}>
                    <Text style={[styles.storyAuthor, { color: colors.textPrimary }]}>
                      {group.user.fullName}
                    </Text>
                    <Text style={[styles.storyMeta, { color: colors.pinkDark }]}>
                      {group.stories.length} new • {formatStoryTime(latest?.createdAt)}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={colors.textMuted} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Viewed Updates */}
        {viewedGroups.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
              Viewed Updates ({viewedGroups.length})
            </Text>
            {viewedGroups.map(({ group, index }) => {
              const latest = group.stories[group.stories.length - 1];
              return (
                <TouchableOpacity
                  key={group.user._id}
                  onPress={() => openStoryViewer(index, 0)}
                  style={[
                    styles.storyRow,
                    { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
                  ]}
                >
                  <Avatar
                    uri={group.user.avatar}
                    name={group.user.fullName}
                    size={52}
                    ringColor={colors.borderCard}
                    ringWidth={2}
                  />
                  <View style={styles.myStoryInfo}>
                    <Text style={[styles.storyAuthor, { color: colors.textPrimary }]}>
                      {group.user.fullName}
                    </Text>
                    <Text style={[styles.storyMeta, { color: colors.textMuted }]}>
                      {group.stories.length} story • {formatStoryTime(latest?.createdAt)}
                    </Text>
                  </View>
                  <ChevronRight size={18} color={colors.textMuted} />
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {otherStories.length === 0 && myStories.length === 0 && (
          <View style={styles.emptyBox}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.pinkLight }]}>
              <Sparkles size={32} color={colors.pinkDark} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
              No stories around yet
            </Text>
            <Text style={[styles.emptySub, { color: colors.textMuted }]}>
              Be the first to share a story with your Sarissa contacts!
            </Text>
          </View>
        )}
      </ScrollView>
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
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  scrollBody: { padding: 14, gap: 14, paddingBottom: 28 },
  myStoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  avatarPlusWrap: { position: 'relative' },
  plusBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  myStoryInfo: { flex: 1, gap: 2 },
  storyAuthor: { fontSize: 17, fontFamily: FONTS.handwriting, fontWeight: '700' },
  storyMeta: { fontSize: 13, fontFamily: FONTS.handwriting },
  trashBtn: {
    padding: 8,
    borderRadius: 12,
  },
  section: { gap: 8 },
  sectionTitle: {
    fontSize: 13,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
    marginLeft: 4,
  },
  storyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 18,
    borderWidth: 1,
  },
  emptyBox: { alignItems: 'center', paddingVertical: 46, paddingHorizontal: 28, gap: 8 },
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
