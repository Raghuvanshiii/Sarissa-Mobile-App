import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Eye, EyeOff, X, Clock } from 'lucide-react-native';
import { useStoryStore } from '../../store/useStoryStore';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { Avatar } from '../common/Avatar';
import { formatStoryTime } from '../../utils/dateUtils';

export const StoryViewersModal: React.FC = () => {
  const {
    isViewersDrawerOpen,
    closeViewersDrawer,
    activeStoryViewers,
    isLoadingViewers,
  } = useStoryStore();
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  if (!isViewersDrawerOpen) return null;

  return (
    <Modal
      visible={isViewersDrawerOpen}
      transparent
      animationType="slide"
      onRequestClose={closeViewersDrawer}
    >
      <View style={styles.overlay}>
        <TouchableOpacity
          style={styles.backdrop}
          activeOpacity={1}
          onPress={closeViewersDrawer}
        />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          {/* Header */}
          <View style={[styles.header, { backgroundColor: colors.pinkDark }]}>
            <View style={styles.headerLeft}>
              <Eye size={18} color="#FFFFFF" />
              <Text style={styles.headerTitle}>
                Viewed by {activeStoryViewers.length}
              </Text>
            </View>
            <TouchableOpacity
              onPress={closeViewersDrawer}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <X size={20} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Body */}
          <View style={styles.body}>
            {isLoadingViewers ? (
              <View style={styles.centerBox}>
                <ActivityIndicator size="small" color={colors.pinkDark} />
                <Text
                  style={[styles.emptySub, { color: colors.textMuted, marginTop: 10 }]}
                >
                  Loading viewers...
                </Text>
              </View>
            ) : activeStoryViewers.length === 0 ? (
              <View style={styles.centerBox}>
                <View style={[styles.emptyIcon, { backgroundColor: colors.pinkLight }]}>
                  <EyeOff size={28} color={colors.pinkDark} />
                </View>
                <Text style={[styles.emptyTitle, { color: colors.textPrimary }]}>
                  No views yet
                </Text>
                <Text style={[styles.emptySub, { color: colors.textMuted }]}>
                  Your friends&apos; views will appear here once they see your story.
                </Text>
              </View>
            ) : (
              <FlatList
                data={activeStoryViewers}
                keyExtractor={(item, index) => `${item.user?._id || 'viewer'}-${index}`}
                contentContainerStyle={{ paddingVertical: 6 }}
                renderItem={({ item }) => (
                  <View
                    style={[styles.viewerRow, { borderBottomColor: colors.borderSubtle }]}
                  >
                    <Avatar
                      uri={item.user?.avatar}
                      name={item.user?.fullName || 'User'}
                      size={42}
                      ringColor={colors.pinkRose}
                    />
                    <View style={styles.viewerInfo}>
                      <Text
                        style={[styles.viewerName, { color: colors.textPrimary }]}
                        numberOfLines={1}
                      >
                        {item.user?.fullName || 'Unknown User'}
                      </Text>
                      <Text
                        style={[styles.viewerHandle, { color: colors.textMuted }]}
                        numberOfLines={1}
                      >
                        @{item.user?.username || 'user'}
                      </Text>
                    </View>
                    <View style={styles.timeRow}>
                      <Clock size={12} color={colors.textMuted} />
                      <Text style={[styles.timeText, { color: colors.textMuted }]}>
                        {formatStoryTime(item.viewedAt)}
                      </Text>
                    </View>
                  </View>
                )}
              />
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  sheet: {
    maxHeight: '65%',
    minHeight: 280,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  closeBtn: {
    padding: 4,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  body: { flex: 1, paddingHorizontal: 12 },
  centerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 42,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
    marginBottom: 4,
  },
  emptySub: { fontSize: 13, fontFamily: FONTS.handwriting, textAlign: 'center' },
  viewerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  viewerInfo: { flex: 1 },
  viewerName: { fontSize: 15, fontFamily: FONTS.handwriting, fontWeight: '700' },
  viewerHandle: { fontSize: 12, fontFamily: FONTS.handwriting },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timeText: { fontSize: 12, fontFamily: FONTS.handwriting },
});
