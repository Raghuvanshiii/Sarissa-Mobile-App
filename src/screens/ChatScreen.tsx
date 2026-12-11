import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  Image,
  StyleSheet,
  Platform,
  KeyboardAvoidingView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import {
  useAudioRecorder,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from 'expo-audio';
import {
  X,
  CheckCheck,
  Trash2,
  ArrowLeft,
  VolumeX,
  Phone,
  Video,
  MoreVertical,
  Search,
  ChevronUp,
  ChevronDown,
  Timer,
  FileText,
  XCircle,
  Smile,
  Paperclip,
  Camera,
  Send,
  Mic,
} from 'lucide-react-native';
import { useAuthStore } from '../store/useAuthStore';
import { useChatStore } from '../store/useChatStore';
import { useAppStore } from '../store/useAppStore';
import { useWallpaperStore } from '../store/useWallpaperStore';
import { apiService, UploadableFile } from '../services/api';
import { socketService } from '../services/socket';
import { getThemeColors, FONTS } from '../constants/theme';
import { Avatar } from '../components/common/Avatar';
import { WallpaperBackground } from '../components/chat/WallpaperBackground';
import { FreshConversationGreeting } from '../components/chat/FreshConversationGreeting';
import { QuotedMessagePreview } from '../components/chat/QuotedMessagePreview';
import { MessageBubble } from '../components/chat/MessageBubble';
import { ConversationMenu } from '../components/chat/ConversationMenu';
import { AttachmentMenu } from '../components/chat/AttachmentMenu';
import { EmojiPickerModal } from '../components/chat/EmojiPickerModal';
import { PollModal, PollData } from '../components/chat/PollModal';
import { ContactModal, ContactData } from '../components/chat/ContactModal';
import { StickerModal, StickerData } from '../components/chat/StickerModal';
import { CameraModal } from '../components/chat/CameraModal';
import { MediaLightboxModal } from '../components/chat/MediaLightboxModal';
import { ReactionsModal } from '../components/chat/ReactionsModal';
import { DisappearingModal } from '../components/chat/DisappearingModal';
import { WallpaperModal } from '../components/chat/WallpaperModal';
import { DetailsPanelModal } from '../components/conversation/DetailsPanelModal';
import { GroupInfoModal } from '../components/conversation/GroupInfoModal';
import { formatLastSeen, formatMessageDateDivider } from '../utils/dateUtils';
import { getMediaUrl } from '../utils/media';
import { ActiveCallSession } from '../components/calls/CallModal';
import { Message } from '../types';

interface ChatScreenProps {
  onBack: () => void;
  onStartCall: (session: ActiveCallSession) => void;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({ onBack, onStartCall }) => {
  const user = useAuthStore((s) => s.user);
  const {
    activeConversation,
    setActiveConversation,
    messages: messagesMap,
    isLoadingMessages,
    fetchMessages,
    sendChatMessage,
    sendDirectMedia,
    typingUsers,
    presences,
    sendTypingIndicator,
    markConversationAsRead,
    replyingTo,
    setReplyingTo,
    toggleReaction,
    deleteMessages,
    pendingAttachments,
    isUploadingAttachment,
    uploadProgress,
    uploadFiles,
    removePendingAttachment,
    clearLocalMessages,
    setDisappearingTimer,
    openGroupInfoDrawer,
  } = useChatStore();

  const {
    theme,
    isSearchInChatOpen,
    setSearchInChatOpen,
    openDetailsPanel,
    mutedConversations,
    setConversationMuted,
    triggerCall,
    clearTriggerCall,
  } = useAppStore();

  const { getEffectiveWallpaper, getEffectiveDim, resolvedCache, setActiveContext } =
    useWallpaperStore();
  const colors = getThemeColors(theme);

  const convId = activeConversation?._id || '';
  const messages = useMemo(() => (convId ? messagesMap[convId] || [] : []), [convId, messagesMap]);

  const [text, setText] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Selection mode
  const [isSelectMode, setIsSelectMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // In-chat search
  const [chatSearchQuery, setChatSearchQuery] = useState('');
  const [activeMatchIdx, setActiveMatchIdx] = useState(0);

  // Sub-modals
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isAttachmentMenuOpen, setIsAttachmentMenuOpen] = useState(false);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const [isPollModalOpen, setIsPollModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isStickerModalOpen, setIsStickerModalOpen] = useState(false);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isDisappearingOpen, setIsDisappearingOpen] = useState(false);
  const [lightboxMedia, setLightboxMedia] = useState<{
    url: string;
    title: string;
    type: 'image' | 'video';
  } | null>(null);
  const [reactionsTarget, setReactionsTarget] = useState<{
    message: Message;
    initialEmoji?: string;
  } | null>(null);

  // Voice recording
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSecs, setRecordSecs] = useState(0);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flatListRef = useRef<FlatList<Message>>(null);

  const recipient = useMemo(() => {
    if (!activeConversation || activeConversation.type === 'group') return null;
    return (
      activeConversation.participants.find(
        (p) => String(p._id) !== String(user?._id)
      ) || null
    );
  }, [activeConversation, user?._id]);

  const title = useMemo(() => {
    if (!activeConversation) return '';
    if (activeConversation.type === 'group') return activeConversation.name || 'Group Chat';
    return recipient?.fullName || recipient?.username || 'Chat';
  }, [activeConversation, recipient]);

  const headerAvatar = useMemo(() => {
    if (!activeConversation) return undefined;
    return activeConversation.type === 'group' ? activeConversation.avatar : recipient?.avatar;
  }, [activeConversation, recipient]);

  const activeTyping = useMemo(() => {
    if (!convId) return [];
    return (typingUsers[convId] || []).filter(
      (t) => String(t.userId) !== String(user?._id)
    );
  }, [typingUsers, convId, user?._id]);

  const recipientPresence = recipient
    ? presences[recipient._id] || { status: recipient.status, lastSeen: recipient.lastSeen }
    : null;

  const statusLine = useMemo(() => {
    if (!activeConversation) return '';
    if (activeTyping.length > 0) {
      return activeConversation.type === 'group'
        ? `${activeTyping[0].fullName || 'Someone'} is typing...`
        : 'typing...';
    }
    if (activeConversation.type === 'group') {
      return `${activeConversation.participants.length} members`;
    }
    if (recipientPresence?.status === 'online') return 'online';
    if (recipientPresence?.lastSeen) {
      return `last seen ${formatLastSeen(recipientPresence.lastSeen)}`;
    }
    return recipientPresence?.status === 'away' ? 'away' : 'offline';
  }, [activeConversation, activeTyping, recipientPresence]);

  useEffect(() => {
    if (!convId) return;
    socketService.joinConversation(convId);
    fetchMessages(convId);
    markConversationAsRead(convId);
    setActiveContext(user?._id || null, convId);
    setIsSelectMode(false);
    setSelectedIds([]);
    setSearchInChatOpen(false);
    setChatSearchQuery('');
  }, [convId]);

  useEffect(() => {
    if (triggerCall && activeConversation) {
      onStartCall({
        mode: 'outgoing',
        conversationId: activeConversation._id,
        partnerId: recipient?._id || activeConversation._id,
        partnerName: title,
        partnerAvatar: headerAvatar,
        callType: triggerCall.type,
        isGroup: activeConversation.type === 'group',
        groupName: activeConversation.type === 'group' ? activeConversation.name : undefined,
      });
      clearTriggerCall();
    }
  }, [triggerCall, activeConversation, recipient, title, headerAvatar]);

  useEffect(() => {
    return () => {
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    };
  }, []);

  const searchMatches = useMemo(() => {
    const q = chatSearchQuery.trim().toLowerCase();
    if (!q) return [];
    const matchedIds: string[] = [];
    messages.forEach((m) => {
      if (!m.deletedForEveryone && !m.deletedAt && m.content && m.content.toLowerCase().includes(q)) {
        matchedIds.push(m._id);
      }
    });
    return matchedIds;
  }, [messages, chatSearchQuery]);

  const jumpToMessageId = (targetId: string) => {
    const idx = messages.findIndex((m) => m._id === targetId);
    if (idx >= 0 && flatListRef.current) {
      try {
        flatListRef.current.scrollToIndex({ index: idx, animated: true, viewPosition: 0.4 });
      } catch {
        // Ignore if index not rendered yet
      }
    }
  };

  const handleNavigateSearchMatch = (delta: number) => {
    if (searchMatches.length === 0) return;
    const nextIdx = (activeMatchIdx + delta + searchMatches.length) % searchMatches.length;
    setActiveMatchIdx(nextIdx);
    jumpToMessageId(searchMatches[nextIdx]);
  };

  const wallpaper = useMemo(
    () => getEffectiveWallpaper(convId, user?._id),
    [convId, user?._id, resolvedCache, getEffectiveWallpaper]
  );
  const wallpaperDim = useMemo(
    () => getEffectiveDim(convId, user?._id),
    [convId, user?._id, resolvedCache, getEffectiveDim]
  );

  if (!activeConversation) {
    return (
      <SafeAreaView style={[styles.emptyScreen, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textSecondary, fontFamily: FONTS.handwriting }}>
          No conversation selected.
        </Text>
        <TouchableOpacity onPress={onBack} style={{ marginTop: 12 }}>
          <Text style={{ color: colors.pinkDark, fontFamily: FONTS.handwriting, fontWeight: '700' }}>
            Back to Chats
          </Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const handleTextChange = (val: string) => {
    setText(val);
    if (!convId) return;
    sendTypingIndicator(convId, val.length > 0);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      sendTypingIndicator(convId, false);
    }, 1800);
  };

  const handleSend = async () => {
    const trimmed = text.trim();
    if (!trimmed && pendingAttachments.length === 0) return;
    if (isSending) return;

    setIsSending(true);
    sendTypingIndicator(convId, false);
    const replyId = replyingTo?._id;
    setText('');
    await sendChatMessage(trimmed || undefined, replyId);
    setIsSending(false);
    setTimeout(() => {
      flatListRef.current?.scrollToEnd({ animated: true });
    }, 120);
  };

  const handlePickPhotosVideos = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Photo library access is required.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      quality: 0.85,
    });
    if (!res.canceled && res.assets.length > 0) {
      const files: UploadableFile[] = res.assets.map((a, idx) => ({
        uri: a.uri,
        name: a.fileName || `media_${Date.now()}_${idx}.${a.type === 'video' ? 'mp4' : 'jpg'}`,
        type: a.mimeType || (a.type === 'video' ? 'video/mp4' : 'image/jpeg'),
      }));
      await uploadFiles(files);
    }
  };

  const handlePickDocument = async (audioOnly = false) => {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: audioOnly ? ['audio/*'] : ['*/*'],
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (!res.canceled && res.assets.length > 0) {
        const files: UploadableFile[] = res.assets.map((a) => ({
          uri: a.uri,
          name: a.name || `file_${Date.now()}`,
          type: a.mimeType || (audioOnly ? 'audio/mpeg' : 'application/octet-stream'),
        }));
        await uploadFiles(files);
      }
    } catch (err: any) {
      Alert.alert('Picker Error', err?.message || 'Unable to select file');
    }
  };

  const startRecordingVoice = async () => {
    try {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) {
        Alert.alert('Permission needed', 'Microphone permission is required for voice notes.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();
      setIsRecording(true);
      setRecordSecs(0);
      if (recordTimerRef.current) clearInterval(recordTimerRef.current);
      recordTimerRef.current = setInterval(() => {
        setRecordSecs((s) => s + 1);
      }, 1000);
    } catch (err: any) {
      Alert.alert('Recording Error', err?.message || 'Could not start voice recording');
    }
  };

  const cancelRecordingVoice = async () => {
    try {
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      await audioRecorder.stop();
    } catch {}
    setIsRecording(false);
    setRecordSecs(0);
  };

  const sendRecordingVoice = async () => {
    try {
      if (recordTimerRef.current) {
        clearInterval(recordTimerRef.current);
        recordTimerRef.current = null;
      }
      await audioRecorder.stop();
      const uri = audioRecorder.uri;
      setIsRecording(false);
      setRecordSecs(0);
      if (uri) {
        await sendDirectMedia({
          uri,
          name: `voice_${Date.now()}.m4a`,
          type: 'audio/m4a',
        });
      }
    } catch (err: any) {
      setIsRecording(false);
      Alert.alert('Voice Note Error', err?.message || 'Failed to send voice note');
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleDeleteSelected = () => {
    if (selectedIds.length === 0) return;
    const allOwn = selectedIds.every((id) => {
      const m = messages.find((msg) => msg._id === id);
      const sId = typeof m?.senderId === 'object' ? m.senderId._id : m?.senderId;
      return String(sId) === String(user?._id);
    });

    const buttons: { text: string; style?: 'default' | 'cancel' | 'destructive'; onPress?: () => void }[] = [
      {
        text: 'Delete for Me',
        onPress: async () => {
          await deleteMessages(selectedIds, 'me');
          setIsSelectMode(false);
          setSelectedIds([]);
        },
      },
    ];

    if (allOwn) {
      buttons.push({
        text: 'Delete for Everyone',
        style: 'destructive',
        onPress: async () => {
          await deleteMessages(selectedIds, 'everyone');
          setIsSelectMode(false);
          setSelectedIds([]);
        },
      });
    }

    buttons.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert(
      `Delete ${selectedIds.length} message${selectedIds.length > 1 ? 's' : ''}?`,
      'Choose how to remove the selected messages.',
      buttons
    );
  };

  const handlePollVote = async (messageId: string, optionId: string) => {
    try {
      await socketService.votePoll({ messageId, conversationId: convId, optionId });
    } catch (err: any) {
      Alert.alert('Vote Error', err?.message || 'Failed to record vote');
    }
  };

  const handleClearChat = async () => {
    try {
      await socketService.clearConversation(convId);
      clearLocalMessages(convId);
    } catch (err: any) {
      Alert.alert('Clear Error', err?.message || 'Could not clear chat');
    }
  };

  const handleHeaderCall = (callType: 'audio' | 'video') => {
    onStartCall({
      mode: 'outgoing',
      conversationId: activeConversation._id,
      partnerId: recipient?._id || activeConversation._id,
      partnerName: title,
      partnerAvatar: headerAvatar,
      callType,
      isGroup: activeConversation.type === 'group',
      groupName: activeConversation.type === 'group' ? activeConversation.name : undefined,
    });
  };

  const isMuted = Boolean(mutedConversations[convId]);
  const disappearingTimer = activeConversation.disappearingTimer || 'off';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.surfaceHeader }]} edges={['top', 'bottom']}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: colors.chatCanvasFallback }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {/* Top Header */}
        {isSelectMode ? (
          <View
            style={[
              styles.header,
              { backgroundColor: colors.surfaceHeader, borderBottomColor: colors.borderSubtle },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                setIsSelectMode(false);
                setSelectedIds([]);
              }}
              style={styles.headerIconBtn}
            >
              <X size={22} color={colors.berryInk} />
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: colors.berryInk, flex: 1 }]}>
              {selectedIds.length} selected
            </Text>
            <TouchableOpacity
              onPress={() =>
                setSelectedIds(
                  selectedIds.length === messages.length ? [] : messages.map((m) => m._id)
                )
              }
              style={styles.headerIconBtn}
            >
              <CheckCheck size={21} color={colors.pinkDark} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDeleteSelected}
              disabled={selectedIds.length === 0}
              style={styles.headerIconBtn}
            >
              <Trash2
                size={21}
                color={selectedIds.length > 0 ? colors.danger : colors.textMuted}
              />
            </TouchableOpacity>
          </View>
        ) : (
          <View
            style={[
              styles.header,
              { backgroundColor: colors.surfaceHeader, borderBottomColor: colors.borderSubtle },
            ]}
          >
            <TouchableOpacity
              onPress={() => {
                setActiveConversation(null);
                onBack();
              }}
              style={styles.headerIconBtn}
            >
              <ArrowLeft size={22} color={colors.berryInk} />
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.headerIdentity}
              activeOpacity={0.75}
              onPress={() =>
                activeConversation.type === 'group'
                  ? openGroupInfoDrawer()
                  : openDetailsPanel()
              }
            >
              <Avatar
                uri={headerAvatar}
                name={title}
                size={40}
                status={recipientPresence?.status}
                showStatus={activeConversation.type === 'direct'}
                ringColor={colors.pinkRose}
              />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                  <Text style={[styles.headerTitle, { color: colors.berryInk }]} numberOfLines={1}>
                    {title}
                  </Text>
                  {isMuted && (
                    <VolumeX size={14} color={colors.textMuted} />
                  )}
                </View>
                <Text
                  style={[
                    styles.headerSub,
                    {
                      color:
                        activeTyping.length > 0 || recipientPresence?.status === 'online'
                          ? colors.pinkDark
                          : colors.textSecondary,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {statusLine}
                </Text>
              </View>
            </TouchableOpacity>

            <View style={styles.headerActions}>
              <TouchableOpacity
                onPress={() => handleHeaderCall('audio')}
                style={styles.headerIconBtn}
              >
                <Phone size={20} color={colors.berryInk} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleHeaderCall('video')}
                style={styles.headerIconBtn}
              >
                <Video size={22} color={colors.berryInk} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setIsMenuOpen(true)}
                style={styles.headerIconBtn}
              >
                <MoreVertical size={20} color={colors.berryInk} />
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* In-Chat Search Bar */}
        {isSearchInChatOpen && (
          <View
            style={[
              styles.inChatSearchBar,
              { backgroundColor: colors.surface, borderBottomColor: colors.borderSubtle },
            ]}
          >
            <Search size={16} color={colors.textMuted} />
            <TextInput
              value={chatSearchQuery}
              onChangeText={(q) => {
                setChatSearchQuery(q);
                setActiveMatchIdx(0);
              }}
              placeholder="Search in conversation..."
              placeholderTextColor={colors.textMuted}
              autoFocus
              style={[styles.inChatSearchInput, { color: colors.textPrimary }]}
            />
            {searchMatches.length > 0 && (
              <Text style={[styles.matchCount, { color: colors.textSecondary }]}>
                {activeMatchIdx + 1}/{searchMatches.length}
              </Text>
            )}
            <TouchableOpacity onPress={() => handleNavigateSearchMatch(-1)}>
              <ChevronUp size={18} color={colors.pinkDark} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleNavigateSearchMatch(1)}>
              <ChevronDown size={18} color={colors.pinkDark} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                setSearchInChatOpen(false);
                setChatSearchQuery('');
              }}
            >
              <X size={18} color={colors.textMuted} />
            </TouchableOpacity>
          </View>
        )}

        {/* Disappearing Timer Banner */}
        {disappearingTimer !== 'off' && (
          <TouchableOpacity
            onPress={() => setIsDisappearingOpen(true)}
            style={[
              styles.disappearingBanner,
              { backgroundColor: colors.surfaceHeader, borderBottomColor: colors.borderSubtle },
            ]}
          >
            <Timer size={14} color={colors.pinkDark} />
            <Text style={[styles.disappearingText, { color: colors.berryInk }]}>
              Disappearing messages on ({disappearingTimer})
            </Text>
          </TouchableOpacity>
        )}

        {/* Messages Stage with Wallpaper */}
        <View style={styles.stageWrap}>
          <WallpaperBackground wallpaper={wallpaper} dim={wallpaperDim} />

          {isLoadingMessages && messages.length === 0 ? (
            <View style={styles.loaderCenter}>
              <ActivityIndicator size="large" color={colors.pinkDark} />
            </View>
          ) : (
            <FlatList
              ref={flatListRef}
              data={messages}
              keyExtractor={(item) => item._id}
              contentContainerStyle={styles.listContent}
              onContentSizeChange={() => {
                if (!chatSearchQuery) {
                  flatListRef.current?.scrollToEnd({ animated: false });
                }
              }}
              onScrollToIndexFailed={() => {}}
              ListEmptyComponent={
                <FreshConversationGreeting
                  onSendWave={() => sendChatMessage('👋')}
                  isSending={isSending}
                />
              }
              renderItem={({ item, index }) => {
                const prev = index > 0 ? messages[index - 1] : null;
                const currentDay = formatMessageDateDivider(item.createdAt);
                const prevDay = prev ? formatMessageDateDivider(prev.createdAt) : '';
                const showDateDivider = currentDay !== prevDay;

                const senderObj = typeof item.senderId === 'object' ? item.senderId : null;
                const senderId = senderObj?._id || String(item.senderId);
                const prevSenderId = prev
                  ? typeof prev.senderId === 'object'
                    ? prev.senderId._id
                    : String(prev.senderId)
                  : null;
                const isFirstInGroup = showDateDivider || senderId !== prevSenderId;

                const isHighlighted =
                  searchMatches.length > 0 &&
                  searchMatches[activeMatchIdx] === item._id;

                return (
                  <View>
                    {showDateDivider && (
                      <View style={styles.datePillWrap}>
                        <View
                          style={[
                            styles.datePill,
                            {
                              backgroundColor:
                                theme === 'dark'
                                  ? 'rgba(38,21,32,0.88)'
                                  : 'rgba(255,255,255,0.88)',
                              borderColor: colors.borderSubtle,
                            },
                          ]}
                        >
                          <Text style={[styles.datePillText, { color: colors.textSecondary }]}>
                            {currentDay}
                          </Text>
                        </View>
                      </View>
                    )}

                    <MessageBubble
                      message={item}
                      allMessages={messages}
                      currentUserId={user?._id}
                      isFirstInGroup={isFirstInGroup}
                      showSenderName={activeConversation.type === 'group'}
                      senderName={senderObj?.fullName || senderObj?.username || 'Member'}
                      senderAvatar={senderObj?.avatar}
                      isSelected={selectedIds.includes(item._id)}
                      isSelectMode={isSelectMode}
                      onToggleSelect={handleToggleSelect}
                      onReply={(m) => setReplyingTo(m)}
                      onReact={(mId, emoji) => toggleReaction(mId, emoji)}
                      onOpenReactionsModal={(mId, emoji) => {
                        const target = messages.find((m) => m._id === mId);
                        if (target) setReactionsTarget({ message: target, initialEmoji: emoji });
                      }}
                      onPollVote={handlePollVote}
                      onMediaClick={(media) => setLightboxMedia(media)}
                      onJumpToMessage={jumpToMessageId}
                      searchHighlight={isHighlighted}
                      onOpenDisappearingModal={() => setIsDisappearingOpen(true)}
                    />
                  </View>
                );
              }}
            />
          )}
        </View>

        {/* Upload Progress & Pending Attachments Strip */}
        {(isUploadingAttachment || pendingAttachments.length > 0) && (
          <View
            style={[
              styles.pendingStrip,
              { backgroundColor: colors.surface, borderTopColor: colors.borderSubtle },
            ]}
          >
            {isUploadingAttachment && (
              <View style={styles.uploadRow}>
                <ActivityIndicator size="small" color={colors.pinkDark} />
                <Text style={[styles.uploadText, { color: colors.pinkDark }]}>
                  Uploading media... {uploadProgress}%
                </Text>
              </View>
            )}
            <View style={styles.pendingItems}>
              {pendingAttachments.map((att, idx) => (
                <View
                  key={`${att.url}-${idx}`}
                  style={[
                    styles.pendingChip,
                    { backgroundColor: colors.surfaceMuted, borderColor: colors.borderCard },
                  ]}
                >
                  {att.resourceType === 'image' ? (
                    <Image
                      source={{ uri: getMediaUrl(att.url) }}
                      style={styles.pendingThumb}
                    />
                  ) : (
                    <FileText size={18} color={colors.pinkDark} />
                  )}
                  <Text
                    style={[styles.pendingName, { color: colors.textPrimary }]}
                    numberOfLines={1}
                  >
                    {att.originalName || 'Attachment'}
                  </Text>
                  <TouchableOpacity onPress={() => removePendingAttachment(idx)}>
                    <XCircle size={16} color={colors.danger} />
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Quoted Reply Bar */}
        {replyingTo && (
          <QuotedMessagePreview
            message={replyingTo}
            context="composer"
            onClose={() => setReplyingTo(null)}
            allMessages={messages}
          />
        )}

        {/* Composer / Voice Recorder Bar */}
        {isRecording ? (
          <View
            style={[
              styles.recordingBar,
              { backgroundColor: colors.surfaceHeader, borderTopColor: colors.borderSubtle },
            ]}
          >
            <TouchableOpacity onPress={cancelRecordingVoice} style={styles.recCancelBtn}>
              <Trash2 size={20} color={colors.danger} />
            </TouchableOpacity>
            <View style={styles.recCenter}>
              <View style={[styles.recDot, { backgroundColor: colors.danger }]} />
              <Text style={[styles.recTimer, { color: colors.textPrimary }]}>
                Recording {Math.floor(recordSecs / 60)}:
                {String(recordSecs % 60).padStart(2, '0')}
              </Text>
            </View>
            <TouchableOpacity
              onPress={sendRecordingVoice}
              style={[styles.sendCircle, { backgroundColor: colors.pinkDark }]}
            >
              <Send size={18} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        ) : (
          <View
            style={[
              styles.composerBar,
              { backgroundColor: colors.surfaceHeader, borderTopColor: colors.borderSubtle },
            ]}
          >
            <View
              style={[
                styles.inputPill,
                { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
              ]}
            >
              <TouchableOpacity
                onPress={() => setIsEmojiPickerOpen(true)}
                style={styles.composerIcon}
              >
                <Smile size={22} color={colors.pinkDark} />
              </TouchableOpacity>

              <TextInput
                value={text}
                onChangeText={handleTextChange}
                placeholder="Type a message..."
                placeholderTextColor={colors.textMuted}
                multiline
                style={[styles.composerInput, { color: colors.textPrimary }]}
              />

              <TouchableOpacity
                onPress={() => setIsAttachmentMenuOpen(true)}
                style={styles.composerIcon}
              >
                <Paperclip size={22} color={colors.pinkDark} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setIsCameraOpen(true)}
                style={styles.composerIcon}
              >
                <Camera size={21} color={colors.pinkDark} />
              </TouchableOpacity>
            </View>

            {text.trim().length > 0 || pendingAttachments.length > 0 ? (
              <TouchableOpacity
                onPress={handleSend}
                disabled={isSending}
                style={[styles.sendCircle, { backgroundColor: colors.pinkDark }]}
              >
                {isSending ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Send size={18} color="#FFFFFF" />
                )}
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={startRecordingVoice}
                style={[styles.sendCircle, { backgroundColor: colors.pinkAccent }]}
              >
                <Mic size={20} color="#FFFFFF" />
              </TouchableOpacity>
            )}
          </View>
        )}
      </KeyboardAvoidingView>

      {/* Supporting Modals */}
      <ConversationMenu
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
        activeConversation={activeConversation}
        recipient={recipient}
        messages={messages}
        onToggleSelectMode={() => {
          setIsSelectMode((v) => !v);
          setSelectedIds([]);
        }}
        onToggleSearch={() => setSearchInChatOpen(!isSearchInChatOpen)}
        onClearChat={handleClearChat}
        onCloseChat={() => {
          setActiveConversation(null);
          onBack();
        }}
        isMuted={isMuted}
        onToggleMute={(duration) => setConversationMuted(convId, duration)}
        disappearingTimer={disappearingTimer}
        onSetDisappearingTimer={(t) => setDisappearingTimer(convId, t)}
        onOpenGroupInfo={openGroupInfoDrawer}
        onOpenDetails={openDetailsPanel}
      />

      <AttachmentMenu
        isOpen={isAttachmentMenuOpen}
        onClose={() => setIsAttachmentMenuOpen(false)}
        onSelectDocument={() => handlePickDocument(false)}
        onSelectPhotosVideos={handlePickPhotosVideos}
        onSelectCamera={() => setIsCameraOpen(true)}
        onSelectAudio={() => handlePickDocument(true)}
        onSelectContact={() => setIsContactModalOpen(true)}
        onSelectPoll={() => setIsPollModalOpen(true)}
        onSelectNewSticker={() => setIsStickerModalOpen(true)}
      />

      <EmojiPickerModal
        isOpen={isEmojiPickerOpen}
        onClose={() => setIsEmojiPickerOpen(false)}
        onSelectEmoji={(emoji) => setText((prev) => `${prev}${emoji}`)}
        onSelectGif={async (gifUrl) => {
          await sendChatMessage(
            JSON.stringify({ _type: 'gif', url: gifUrl, name: 'GIF' })
          );
        }}
        onSelectSticker={async (stickerUrl) => {
          await sendChatMessage(
            JSON.stringify({ _type: 'sticker', url: stickerUrl, name: 'Sticker' })
          );
        }}
      />

      <PollModal
        isOpen={isPollModalOpen}
        onClose={() => setIsPollModalOpen(false)}
        onSendPoll={async (poll: PollData) => {
          await sendChatMessage(JSON.stringify(poll));
        }}
      />

      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        onSendContact={async (contact: ContactData) => {
          await sendChatMessage(JSON.stringify(contact));
        }}
      />

      <StickerModal
        isOpen={isStickerModalOpen}
        onClose={() => setIsStickerModalOpen(false)}
        onSendSticker={async (sticker: StickerData) => {
          await sendChatMessage(JSON.stringify(sticker));
        }}
        onUploadStickerFile={async (file) => {
          const res = await apiService.uploadSingle(file);
          return res.attachment?.url || null;
        }}
      />

      <CameraModal
        isOpen={isCameraOpen}
        onClose={() => setIsCameraOpen(false)}
        onCapture={async (file, caption, sendImmediately) => {
          setIsCameraOpen(false);
          if (sendImmediately) {
            await sendDirectMedia(file, caption);
          } else {
            await uploadFiles([file]);
            if (caption) setText((prev) => (prev ? `${prev} ${caption}` : caption));
          }
        }}
      />

      <MediaLightboxModal
        media={lightboxMedia}
        onClose={() => setLightboxMedia(null)}
      />

      <ReactionsModal
        isOpen={Boolean(reactionsTarget)}
        onClose={() => setReactionsTarget(null)}
        message={reactionsTarget?.message || null}
        activeConversation={activeConversation}
        currentUser={user}
        initialEmoji={reactionsTarget?.initialEmoji}
        onRemoveReaction={(mId, emoji) => toggleReaction(mId, emoji)}
      />

      <DisappearingModal
        isOpen={isDisappearingOpen}
        onClose={() => setIsDisappearingOpen(false)}
        disappearingTimer={disappearingTimer}
        onSetDisappearingTimer={(t) => setDisappearingTimer(convId, t)}
      />

      <WallpaperModal />
      <DetailsPanelModal />
      <GroupInfoModal />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  emptyScreen: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 4,
  },
  headerIconBtn: {
    padding: 8,
    borderRadius: 18,
  },
  headerIdentity: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
    flexShrink: 1,
  },
  headerSub: {
    fontSize: 12,
    fontFamily: FONTS.handwriting,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inChatSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  inChatSearchInput: {
    flex: 1,
    fontSize: 15,
    fontFamily: FONTS.handwriting,
  },
  matchCount: {
    fontSize: 12,
    fontFamily: FONTS.handwriting,
  },
  disappearingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  disappearingText: {
    fontSize: 12,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  stageWrap: {
    flex: 1,
    position: 'relative',
  },
  loaderCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 10,
    paddingVertical: 12,
    flexGrow: 1,
  },
  datePillWrap: {
    alignItems: 'center',
    marginVertical: 10,
  },
  datePill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  datePillText: {
    fontSize: 12,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  pendingStrip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopWidth: 1,
    gap: 6,
  },
  uploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  uploadText: {
    fontSize: 12,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  pendingItems: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  pendingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    maxWidth: 180,
  },
  pendingThumb: {
    width: 24,
    height: 24,
    borderRadius: 6,
  },
  pendingName: {
    fontSize: 12,
    fontFamily: FONTS.handwriting,
    flexShrink: 1,
  },
  recordingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  recCancelBtn: {
    padding: 10,
  },
  recCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  recDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  recTimer: {
    fontSize: 16,
    fontFamily: FONTS.handwriting,
    fontWeight: '700',
  },
  composerBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderTopWidth: 1,
  },
  inputPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: Platform.OS === 'ios' ? 6 : 2,
    minHeight: 44,
    maxHeight: 120,
  },
  composerIcon: {
    padding: 7,
  },
  composerInput: {
    flex: 1,
    fontSize: 16,
    fontFamily: FONTS.handwriting,
    paddingVertical: Platform.OS === 'ios' ? 6 : 8,
    maxHeight: 100,
  },
  sendCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
