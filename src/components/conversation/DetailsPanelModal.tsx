import React, { useState, useEffect, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  Switch,
  Linking,
  Alert,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ChevronLeft,
  Phone,
  Video,
  Search,
  Bell,
  Clock,
  Image as ImageIcon,
  User as UserIcon,
  Trash2,
  ChevronRight,
  FileText,
  ExternalLink,
  Play,
  X,
} from 'lucide-react-native';
import { useAppStore } from '../../store/useAppStore';
import { useChatStore } from '../../store/useChatStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useWallpaperStore } from '../../store/useWallpaperStore';
import { apiService } from '../../services/api';
import { socketService } from '../../services/socket';
import { User, Attachment } from '../../types';
import { getThemeColors, FONTS } from '../../constants/theme';
import { getMediaUrl, formatFileSize } from '../../utils/media';
import { formatLastSeen } from '../../utils/dateUtils';
import { Avatar } from '../common/Avatar';
import { DisappearingModal } from '../chat/DisappearingModal';
import { MediaLightboxModal } from '../chat/MediaLightboxModal';

const COVER_IMG = require('../../../assets/images/sarissa-cover.jpg');

export const DetailsPanelModal: React.FC = () => {
  const {
    isDetailsPanelOpen,
    closeDetailsPanel,
    setSearchInChatOpen,
    requestCall,
    mutedConversations,
    setConversationMuted,
    theme,
  } = useAppStore();

  const {
    activeConversation,
    messages,
    openGroupInfoDrawer,
    getParticipantPresence,
    clearLocalMessages,
    setDisappearingTimer,
  } = useChatStore();

  const { user } = useAuthStore();
  const colors = getThemeColors(theme);

  const [fetchedUser, setFetchedUser] = useState<User | null>(null);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [activeMediaTab, setActiveMediaTab] = useState<'media' | 'docs' | 'links'>('media');
  const [isDisappearingOpen, setIsDisappearingOpen] = useState(false);
  const [previewMedia, setPreviewMedia] = useState<{ url: string; title: string; type: 'image' | 'video' } | null>(null);

  const isDirect = activeConversation?.type === 'direct';

  const { recipientId, recipientUser } = useMemo(() => {
    if (!activeConversation || !user || !activeConversation.participants) {
      return { recipientId: null, recipientUser: null };
    }
    const uid = String(user._id);
    const found = activeConversation.participants.find((p) => {
      const pid = typeof p === 'object' && p !== null ? String(p._id) : String(p);
      return pid !== uid;
    });
    if (!found) return { recipientId: null, recipientUser: null };
    if (typeof found === 'object' && found !== null) {
      return { recipientId: String(found._id), recipientUser: found as User };
    }
    return { recipientId: String(found), recipientUser: null };
  }, [activeConversation, user]);

  useEffect(() => {
    if (!recipientId || !isDetailsPanelOpen) {
      setFetchedUser(null);
      return;
    }
    let mounted = true;
    apiService
      .getUserById(recipientId)
      .then((res) => {
        if (mounted && res.success && res.user) setFetchedUser(res.user);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [recipientId, isDetailsPanelOpen]);

  const activeUser = fetchedUser || recipientUser;
  const presence = activeUser?._id
    ? getParticipantPresence(activeUser._id, activeUser.status || 'offline')
    : { status: 'offline' as const, lastSeen: undefined };

  const activeMessages = useMemo(
    () => (activeConversation ? messages[activeConversation._id] || [] : []),
    [activeConversation, messages]
  );

  const sharedImages = useMemo(() => {
    const list: string[] = [];
    const seen = new Set<string>();
    for (let i = activeMessages.length - 1; i >= 0; i--) {
      const m = activeMessages[i];
      if (!m.attachments || m.deletedForEveryone) continue;
      for (const att of m.attachments) {
        if (
          att.resourceType === 'image' ||
          att.resourceType === 'video' ||
          att.url?.match(/\.(jpeg|jpg|png|webp|gif|mp4|mov|webm)$/i)
        ) {
          if (!seen.has(att.url)) {
            seen.add(att.url);
            list.push(att.url);
          }
        }
      }
    }
    return list;
  }, [activeMessages]);

  const sharedDocuments = useMemo(() => {
    const list: Attachment[] = [];
    const seen = new Set<string>();
    for (let i = activeMessages.length - 1; i >= 0; i--) {
      const m = activeMessages[i];
      if (!m.attachments || m.deletedForEveryone) continue;
      for (const att of m.attachments) {
        const isMedia =
          att.resourceType === 'image' ||
          att.resourceType === 'video' ||
          att.url?.match(/\.(jpeg|jpg|png|webp|gif|mp4|mov|webm)$/i);
        if (!isMedia && !seen.has(att.url)) {
          seen.add(att.url);
          list.push(att);
        }
      }
    }
    return list;
  }, [activeMessages]);

  const sharedLinks = useMemo(() => {
    const regex = /(https?:\/\/[^\s]+)/gi;
    const list: { url: string; domain: string }[] = [];
    const seen = new Set<string>();
    for (let i = activeMessages.length - 1; i >= 0; i--) {
      const m = activeMessages[i];
      if (!m.content || m.deletedForEveryone) continue;
      const matches = m.content.match(regex);
      matches?.forEach((u) => {
        if (!seen.has(u)) {
          seen.add(u);
          try {
            const parsed = new URL(u);
            list.push({ url: u, domain: parsed.hostname });
          } catch {
            list.push({ url: u, domain: u.slice(0, 28) });
          }
        }
      });
    }
    return list;
  }, [activeMessages]);

  if (!isDetailsPanelOpen || !activeConversation) return null;

  const displayName =
    isDirect && activeUser ? activeUser.fullName : activeConversation.name || 'Group Conversation';
  const avatarUrl =
    isDirect && activeUser ? activeUser.avatar : activeConversation.avatar;
  const aboutBio = isDirect
    ? activeUser?.bio?.trim()
    : activeConversation.description?.trim();
  const isMuted = Boolean(mutedConversations[activeConversation._id]);
  const timer = activeConversation.disappearingTimer || 'off';
  const timerLabel =
    timer === '24h' ? '24 hours' : timer === '7d' ? '7 days' : timer === '90d' ? '90 days' : 'Off';

  const handleClearChat = () => {
    Alert.alert('Clear chat history?', 'All messages in this chat will be cleared from your view.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          try {
            await socketService.clearConversation(activeConversation._id);
          } catch {}
          clearLocalMessages(activeConversation._id);
        },
      },
    ]);
  };

  return (
    <Modal visible={isDetailsPanelOpen} animationType="slide" onRequestClose={closeDetailsPanel}>
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={[styles.topBar, { backgroundColor: colors.surfaceHeader, borderBottomColor: colors.borderSubtle }]}>
          <TouchableOpacity onPress={closeDetailsPanel} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <ChevronLeft size={22} color={colors.berryInk} />
            <Text style={[styles.topTitle, { color: colors.textPrimary }]}>
              {isDirect ? 'Contact info' : 'Conversation info'}
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView>
          <Image source={COVER_IMG} style={styles.cover} resizeMode="cover" />

          <View style={[styles.hero, { borderBottomColor: colors.borderSubtle }]}>
            <TouchableOpacity
              onPress={() => {
                if (avatarUrl) {
                  setPreviewMedia({ url: getMediaUrl(avatarUrl), title: displayName, type: 'image' });
                }
              }}
              style={{ marginTop: -46 }}
            >
              <Avatar uri={avatarUrl} name={displayName} size={88} ringColor="#FFFFFF" ringWidth={4} />
            </TouchableOpacity>

            <Text style={[styles.name, { color: colors.textPrimary }]}>{displayName}</Text>

            <Text style={{ fontSize: 13, color: presence.status === 'online' ? colors.online : colors.textSecondary, fontFamily: FONTS.handwriting }}>
              {isDirect
                ? presence.status === 'online'
                  ? '● Online'
                  : formatLastSeen(presence.lastSeen)
                : `${activeConversation.participants?.length || 0} participants`}
            </Text>

            {!!aboutBio && (
              <Text style={[styles.bio, { color: colors.textSecondary }]}>{aboutBio}</Text>
            )}

            <View style={{ flexDirection: 'row', gap: 26, marginTop: 18 }}>
              <TouchableOpacity
                onPress={() => {
                  closeDetailsPanel();
                  requestCall('audio');
                }}
                style={{ alignItems: 'center', gap: 4 }}
              >
                <View style={[styles.circleBtn, { backgroundColor: colors.pinkLight }]}>
                  <Phone size={18} color={colors.berryInk} />
                </View>
                <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>Call</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  closeDetailsPanel();
                  requestCall('video');
                }}
                style={{ alignItems: 'center', gap: 4 }}
              >
                <View style={[styles.circleBtn, { backgroundColor: colors.pinkLight }]}>
                  <Video size={18} color={colors.berryInk} />
                </View>
                <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>Video</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  closeDetailsPanel();
                  setSearchInChatOpen(true);
                }}
                style={{ alignItems: 'center', gap: 4 }}
              >
                <View style={[styles.circleBtn, { backgroundColor: colors.pinkLight }]}>
                  <Search size={18} color={colors.berryInk} />
                </View>
                <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>Search</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Media Strip */}
          <View style={[styles.section, { borderBottomColor: colors.borderSubtle }]}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                📁 Media, Links & Files
              </Text>
              <TouchableOpacity onPress={() => setIsGalleryOpen(true)}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.pinkAccent, fontFamily: FONTS.handwriting }}>
                  See all ›
                </Text>
              </TouchableOpacity>
            </View>

            {sharedImages.length > 0 ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {sharedImages.slice(0, 4).map((url, idx) => {
                  const isVid = Boolean(url.match(/\.(mp4|mov|webm)$/i));
                  return (
                    <TouchableOpacity
                      key={idx}
                      onPress={() =>
                        setPreviewMedia({
                          url: getMediaUrl(url),
                          title: 'Shared Media',
                          type: isVid ? 'video' : 'image',
                        })
                      }
                      style={[styles.mediaThumb, { borderColor: colors.borderSubtle }]}
                    >
                      <Image source={{ uri: getMediaUrl(url) }} style={{ width: '100%', height: '100%' }} />
                      {isVid && (
                        <View style={styles.playOverlay}>
                          <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            ) : (
              <Text style={{ fontSize: 13, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                No media shared yet
              </Text>
            )}
          </View>

          {/* Settings Rows */}
          <View style={[styles.rowItem, { borderBottomColor: colors.borderSubtle }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Bell size={18} color={colors.berryInk} />
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                Mute Notifications
              </Text>
            </View>
            <Switch
              value={isMuted}
              onValueChange={(val) => setConversationMuted(activeConversation._id, val ? 'always' : 'unmute')}
              trackColor={{ false: colors.pinkLight, true: colors.pinkAccent }}
              thumbColor="#FFFFFF"
            />
          </View>

          <TouchableOpacity
            onPress={() => setIsDisappearingOpen(true)}
            style={[styles.rowItem, { borderBottomColor: colors.borderSubtle }]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Clock size={18} color={colors.berryInk} />
              <View>
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                  Disappearing Messages
                </Text>
                <Text style={{ fontSize: 12, color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                  {timerLabel}
                </Text>
              </View>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => useWallpaperStore.getState().openWallpaperModal(activeConversation._id)}
            style={[styles.rowItem, { borderBottomColor: colors.borderSubtle }]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <ImageIcon size={18} color={colors.berryInk} />
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                Chat Wallpaper
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>

          {!isDirect && (
            <TouchableOpacity
              onPress={() => {
                closeDetailsPanel();
                openGroupInfoDrawer();
              }}
              style={[styles.rowItem, { borderBottomColor: colors.borderSubtle }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <UserIcon size={18} color={colors.berryInk} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                  Manage Members
                </Text>
              </View>
              <ChevronRight size={18} color={colors.textSecondary} />
            </TouchableOpacity>
          )}

          <View style={{ padding: 16 }}>
            <TouchableOpacity onPress={handleClearChat} style={styles.clearBtn}>
              <Trash2 size={16} color="#BE123C" />
              <Text style={{ color: '#BE123C', fontWeight: '700', fontFamily: FONTS.handwriting }}>
                Clear chat history
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        <DisappearingModal
          isOpen={isDisappearingOpen}
          onClose={() => setIsDisappearingOpen(false)}
          disappearingTimer={timer}
          onSetDisappearingTimer={(t) => setDisappearingTimer(activeConversation._id, t)}
        />

        {/* Media, Docs & Links Gallery Modal */}
        <Modal visible={isGalleryOpen} animationType="slide" onRequestClose={() => setIsGalleryOpen(false)}>
          <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={[styles.topBar, { backgroundColor: colors.surfaceHeader, borderBottomColor: colors.borderSubtle, justifyContent: 'space-between' }]}>
              <Text style={[styles.topTitle, { color: colors.textPrimary }]}>Media, Links & Docs</Text>
              <TouchableOpacity onPress={() => setIsGalleryOpen(false)} style={{ padding: 6 }}>
                <X size={20} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>

            <View style={[styles.tabRow, { backgroundColor: colors.pinkLight }]}>
              {(['media', 'docs', 'links'] as const).map((tab) => (
                <TouchableOpacity
                  key={tab}
                  onPress={() => setActiveMediaTab(tab)}
                  style={[styles.tabBtn, activeMediaTab === tab && { backgroundColor: colors.surface }]}
                >
                  <Text style={{ fontSize: 13, fontWeight: '700', color: activeMediaTab === tab ? colors.pinkDark : colors.textSecondary, fontFamily: FONTS.handwriting }}>
                    {tab === 'media'
                      ? `Media (${sharedImages.length})`
                      : tab === 'docs'
                      ? `Docs (${sharedDocuments.length})`
                      : `Links (${sharedLinks.length})`}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }}>
              {activeMediaTab === 'media' && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                  {sharedImages.map((u, i) => (
                    <TouchableOpacity
                      key={i}
                      onPress={() =>
                        setPreviewMedia({
                          url: getMediaUrl(u),
                          title: `Media ${i + 1}`,
                          type: u.match(/\.(mp4|mov|webm)$/i) ? 'video' : 'image',
                        })
                      }
                      style={[styles.gridThumb, { borderColor: colors.borderCard }]}
                    >
                      <Image source={{ uri: getMediaUrl(u) }} style={{ width: '100%', height: '100%' }} />
                    </TouchableOpacity>
                  ))}
                  {sharedImages.length === 0 && (
                    <Text style={{ color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
                      No photos or videos shared yet.
                    </Text>
                  )}
                </View>
              )}

              {activeMediaTab === 'docs' &&
                sharedDocuments.map((doc, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => Linking.openURL(getMediaUrl(doc.url)).catch(() => {})}
                    style={[styles.docRow, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}
                  >
                    <FileText size={20} color={colors.pinkDark} />
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                        {doc.originalName || 'Document'}
                      </Text>
                      <Text style={{ fontSize: 11, color: colors.textSecondary }}>
                        {formatFileSize(doc.size)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}

              {activeMediaTab === 'links' &&
                sharedLinks.map((item, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => Linking.openURL(item.url).catch(() => {})}
                    style={[styles.docRow, { backgroundColor: colors.surface, borderColor: colors.borderCard }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text numberOfLines={1} style={{ fontWeight: '700', color: colors.textPrimary, fontFamily: FONTS.handwriting }}>
                        {item.domain}
                      </Text>
                      <Text numberOfLines={1} style={{ fontSize: 12, color: colors.textSecondary }}>
                        {item.url}
                      </Text>
                    </View>
                    <ExternalLink size={16} color={colors.pinkDark} />
                  </TouchableOpacity>
                ))}
            </ScrollView>
          </SafeAreaView>
        </Modal>

        <MediaLightboxModal media={previewMedia} onClose={() => setPreviewMedia(null)} />
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  topBar: { height: 54, paddingHorizontal: 14, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center' },
  topTitle: { fontSize: 16, fontWeight: '700', fontFamily: FONTS.handwriting },
  cover: { width: '100%', height: 130 },
  hero: { alignItems: 'center', paddingHorizontal: 16, paddingBottom: 18, borderBottomWidth: 1 },
  name: { fontSize: 20, fontWeight: '700', fontFamily: FONTS.handwriting, marginTop: 10 },
  bio: { fontSize: 13, fontFamily: FONTS.handwriting, textAlign: 'center', marginTop: 4 },
  circleBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  section: { padding: 16, borderBottomWidth: 1 },
  mediaThumb: { width: 76, height: 76, borderRadius: 12, overflow: 'hidden', borderWidth: 1 },
  playOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.3)', alignItems: 'center', justifyContent: 'center' },
  rowItem: { paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  clearBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: 14, backgroundColor: '#FFF1F2' },
  tabRow: { flexDirection: 'row', margin: 12, padding: 4, borderRadius: 12, gap: 4 },
  tabBtn: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  gridThumb: { width: '31.5%', aspectRatio: 1, borderRadius: 12, overflow: 'hidden', borderWidth: 1 },
  docRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, borderWidth: 1 },
});
