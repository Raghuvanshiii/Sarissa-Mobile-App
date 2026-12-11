import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  Linking,
  StyleSheet,
} from 'react-native';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import {
  Check,
  CheckCheck,
  Clock,
  FileText,
  Download,
  Play,
  Pause,
  Music,
  Reply,
  Smile,
  CheckSquare,
  Ban,
  Plus,
} from 'lucide-react-native';
import { Message } from '../../types';
import { parseSpecialMessage, formatFileSize, getMediaUrl } from '../../utils/media';
import { QUICK_EMOJIS } from '../../utils/emoji';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { Avatar } from '../common/Avatar';
import { WhatsAppEmoji, renderMessageTextWithEmojis } from '../common/WhatsAppEmoji';
import { QuotedMessagePreview } from './QuotedMessagePreview';
import { PollCard } from './PollCard';
import { ContactCard } from './ContactCard';
import { EmojiPickerModal } from './EmojiPickerModal';

const VoiceNotePlayer: React.FC<{ url: string; name?: string }> = ({ url, name }) => {
  const player = useAudioPlayer(url);
  const status = useAudioPlayerStatus(player);

  const togglePlay = () => {
    if (status.playing) {
      player.pause();
    } else {
      if (status.duration && status.currentTime >= status.duration - 0.1) {
        player.seekTo(0);
      }
      player.play();
    }
  };

  const fmt = (sec: number) => {
    const s = Math.max(0, Math.floor(sec || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${m}:${String(rem).padStart(2, '0')}`;
  };

  const progressPct =
    status.duration && status.duration > 0
      ? Math.min(100, (status.currentTime / status.duration) * 100)
      : 0;

  return (
    <View style={styles.audioBox}>
      <TouchableOpacity onPress={togglePlay} style={styles.audioPlayBtn}>
        {status.playing ? (
          <Pause size={16} color="#FFFFFF" fill="#FFFFFF" />
        ) : (
          <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
        )}
      </TouchableOpacity>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={styles.audioTrack}>
          <View style={[styles.audioFill, { width: `${progressPct}%` }]} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Text numberOfLines={1} style={{ fontSize: 11, color: '#5C404C', maxWidth: 110 }}>
            {name || 'Voice note'}
          </Text>
          <Text style={{ fontSize: 11, color: '#5C404C', fontWeight: '600' }}>
            {fmt(status.currentTime)} / {fmt(status.duration)}
          </Text>
        </View>
      </View>
      <Music size={16} color="#741E34" />
    </View>
  );
};

interface MessageBubbleProps {
  message: Message;
  allMessages?: Message[];
  currentUserId?: string;
  isFirstInGroup: boolean;
  showSenderName: boolean;
  senderName: string;
  senderAvatar?: string;
  isSelected: boolean;
  isSelectMode: boolean;
  onToggleSelect: (messageId: string) => void;
  onReply: (message: Message) => void;
  onReact: (messageId: string, emoji: string) => void;
  onOpenReactionsModal: (messageId: string, initialEmoji?: string) => void;
  onPollVote: (messageId: string, optionId: string) => void;
  onMediaClick: (media: { url: string; title: string; type: 'image' | 'video' }) => void;
  onJumpToMessage?: (messageId: string) => void;
  searchHighlight?: boolean;
  onOpenDisappearingModal?: () => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  allMessages,
  currentUserId,
  isFirstInGroup,
  showSenderName,
  senderName,
  senderAvatar,
  isSelected,
  isSelectMode,
  onToggleSelect,
  onReply,
  onReact,
  onOpenReactionsModal,
  onPollVote,
  onMediaClick,
  onJumpToMessage,
  searchHighlight = false,
  onOpenDisappearingModal,
}) => {
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const [showQuickBar, setShowQuickBar] = useState(false);
  const [showFullEmojiPicker, setShowFullEmojiPicker] = useState(false);

  const isSelf =
    typeof message.senderId === 'object' && message.senderId !== null
      ? (message.senderId as { _id?: string })._id === currentUserId
      : message.senderId === currentUserId;

  const isSystem =
    message.messageType === 'system' ||
    Boolean(message.content?.startsWith('You turned on disappearing messages')) ||
    Boolean(message.content?.startsWith('You turned off disappearing messages'));

  const contentLower = (message.content || '').toLowerCase();
  const isDisappearingNotice =
    isSystem && (contentLower.includes('disappearing') || contentLower.includes('change timer'));

  if (isDisappearingNotice) {
    let displayText = message.content || '';
    if (!isSelf && displayText.startsWith('You turned')) {
      displayText = displayText.replace(/^You turned/, `${senderName} turned`);
    }
    const baseText = displayText.replace(/\s*Change timer\.?\s*$/i, '').trim();

    return (
      <View style={styles.systemWrap}>
        <View
          style={[
            styles.disappearingCard,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          <Clock size={14} color={colors.textSecondary} style={{ marginBottom: 4 }} />
          <Text style={[styles.systemNoticeText, { color: colors.textSecondary }]}>
            {baseText}{' '}
            <Text
              onPress={onOpenDisappearingModal}
              style={{ color: '#1D6385', fontWeight: '700', textDecorationLine: 'underline' }}
            >
              Change timer.
            </Text>
          </Text>
        </View>
      </View>
    );
  }

  if (isSystem) {
    return (
      <View style={styles.systemWrap}>
        <View
          style={[
            styles.systemPill,
            { backgroundColor: colors.surface, borderColor: colors.borderSubtle },
          ]}
        >
          <Text style={[styles.systemPillText, { color: colors.textSecondary }]}>
            {message.content}
          </Text>
        </View>
      </View>
    );
  }

  const isDeleted = Boolean(message.deletedForEveryone);
  const specialData = !isDeleted ? parseSpecialMessage(message.content) : null;
  const isPoll = specialData?._type === 'poll';
  const isContact = specialData?._type === 'contact';
  const isSticker = specialData?._type === 'sticker' || specialData?._type === 'gif';

  const timeString = new Date(message.createdAt).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const bubbleBg = isSelf ? colors.bubbleSentBg : colors.bubbleRecvBg;
  const bubbleBorder = isSelf ? colors.bubbleSentBorder : colors.bubbleRecvBorder;
  const bubbleText = isSelf ? colors.bubbleSentText : colors.bubbleRecvText;

  return (
    <TouchableOpacity
      activeOpacity={0.95}
      onPress={() => {
        if (isSelectMode) {
          onToggleSelect(message._id);
        } else {
          setShowQuickBar((p) => !p);
        }
      }}
      onLongPress={() => onToggleSelect(message._id)}
      style={[
        styles.row,
        isSelf ? styles.rowSelf : styles.rowOther,
        isSelected && { backgroundColor: 'rgba(224,83,117,0.14)', borderRadius: 16 },
      ]}
    >
      {/* Selection Circle */}
      {isSelectMode && (
        <View style={{ justifyContent: 'center', marginRight: 6 }}>
          <View
            style={[
              styles.selectCircle,
              {
                backgroundColor: isSelected ? colors.pinkAccent : '#FFFFFF',
                borderColor: isSelected ? colors.pinkAccent : '#D4A5B0',
              },
            ]}
          >
            {isSelected && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
          </View>
        </View>
      )}

      {/* Incoming Avatar */}
      {!isSelf && (
        <View style={{ width: 32, marginTop: 2 }}>
          {isFirstInGroup ? (
            <Avatar uri={senderAvatar} name={senderName} size={32} ringWidth={1} />
          ) : null}
        </View>
      )}

      <View
        style={[
          styles.bubbleCol,
          isSelf ? { alignItems: 'flex-end' } : { alignItems: 'flex-start' },
        ]}
      >
        {!isSelf && showSenderName && isFirstInGroup && (
          <Text style={[styles.senderName, { color: colors.berryInk }]}>{senderName}</Text>
        )}

        <View
          style={[
            styles.bubble,
            {
              backgroundColor: bubbleBg,
              borderColor: searchHighlight ? '#F59E0B' : bubbleBorder,
              borderWidth: searchHighlight ? 2.5 : 1.5,
              marginBottom: message.reactions && message.reactions.length > 0 ? 14 : 0,
            },
          ]}
        >
          {/* Quoted Reply */}
          {message.replyTo && typeof message.replyTo === 'object' && !isDeleted && (
            <QuotedMessagePreview
              message={message.replyTo}
              context="bubble"
              allMessages={allMessages}
              onClick={() => {
                const targetId =
                  typeof message.replyTo === 'object' ? message.replyTo?._id : message.replyTo;
                if (targetId) onJumpToMessage?.(targetId);
              }}
            />
          )}

          {isDeleted ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 2 }}>
              <Ban size={14} color="rgba(0,0,0,0.45)" />
              <Text style={{ fontStyle: 'italic', fontSize: 13, color: 'rgba(0,0,0,0.6)', fontFamily: FONTS.handwriting }}>
                {isSelf ? 'You deleted this message' : 'This message was deleted'}
              </Text>
            </View>
          ) : isPoll ? (
            <PollCard
              poll={specialData}
              isOwn={isSelf}
              onVote={(optionId) => onPollVote(message._id, optionId)}
            />
          ) : isContact ? (
            <ContactCard contact={specialData} isOwn={isSelf} />
          ) : isSticker ? (
            <TouchableOpacity
              onPress={() =>
                onMediaClick({
                  url: specialData.url,
                  title: specialData.name || (specialData._type === 'gif' ? 'GIF' : 'Sticker'),
                  type: 'image',
                })
              }
            >
              <Image
                source={{ uri: specialData.url }}
                style={
                  specialData.name === 'GIF' || specialData._type === 'gif'
                    ? { width: 210, height: 150, borderRadius: 12 }
                    : { width: 120, height: 120 }
                }
                resizeMode="contain"
              />
            </TouchableOpacity>
          ) : (
            <View>
              {message.attachments && message.attachments.length > 0 && (
                <View style={{ gap: 8, marginBottom: message.content ? 6 : 0 }}>
                  {message.attachments.map((att, idx) => {
                    const fullUrl = getMediaUrl(att.url);
                    if (att.resourceType === 'image') {
                      return (
                        <TouchableOpacity
                          key={idx}
                          onPress={() =>
                            onMediaClick({ url: fullUrl, title: att.originalName, type: 'image' })
                          }
                        >
                          <Image
                            source={{ uri: fullUrl }}
                            style={styles.attImage}
                            resizeMode="cover"
                          />
                        </TouchableOpacity>
                      );
                    }
                    if (att.resourceType === 'video') {
                      return (
                        <TouchableOpacity
                          key={idx}
                          onPress={() =>
                            onMediaClick({ url: fullUrl, title: att.originalName, type: 'video' })
                          }
                          style={styles.attVideo}
                        >
                          <Play size={34} color="#FFFFFF" fill="#FFFFFF" />
                          <Text numberOfLines={1} style={styles.attVideoLabel}>
                            {att.originalName || 'Video'}
                          </Text>
                        </TouchableOpacity>
                      );
                    }
                    if (att.resourceType === 'audio') {
                      return <VoiceNotePlayer key={idx} url={fullUrl} name={att.originalName} />;
                    }

                    const isPdf =
                      att.originalName?.toLowerCase().endsWith('.pdf') ||
                      att.mimeType?.includes('pdf');
                    return (
                      <TouchableOpacity
                        key={idx}
                        onPress={() => Linking.openURL(fullUrl).catch(() => {})}
                        style={styles.docCard}
                      >
                        {isPdf ? (
                          <View style={styles.pdfBadge}>
                            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                              PDF
                            </Text>
                          </View>
                        ) : (
                          <FileText size={22} color="#E05375" />
                        )}
                        <View style={{ flex: 1 }}>
                          <Text numberOfLines={1} style={styles.docName}>
                            {att.originalName}
                          </Text>
                          <Text style={styles.docSize}>{formatFileSize(att.size)}</Text>
                        </View>
                        <Download size={16} color="#7C5362" />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {!!message.content &&
                renderMessageTextWithEmojis(message.content, [
                  styles.msgText,
                  { color: bubbleText },
                ])}
            </View>
          )}

          {/* Timestamp & Delivery Status */}
          <View style={styles.metaRow}>
            <Text style={[styles.timeText, { color: isSelf ? '#5C4D26' : colors.textSecondary }]}>
              {timeString}
            </Text>
            {isSelf && !isDeleted && (
              <View>
                {(() => {
                  const isRead =
                    message.status === 'read' &&
                    Array.isArray(message.readBy) &&
                    message.readBy.some((r: unknown) => {
                      const id =
                        typeof r === 'object' && r !== null ? (r as { _id?: string })._id : r;
                      return id && id !== currentUserId;
                    });

                  if (isRead) return <CheckCheck size={14} color="#34B7F1" strokeWidth={2.5} />;
                  if (message.status === 'delivered')
                    return <CheckCheck size={14} color="#1C1B18" strokeWidth={2} />;
                  if (message.status === 'sent')
                    return <Check size={14} color="#1C1B18" strokeWidth={2} />;
                  return <Clock size={12} color="#1C1B18" />;
                })()}
              </View>
            )}
          </View>

          {/* Reactions Pill */}
          {message.reactions && message.reactions.length > 0 && (
            <TouchableOpacity
              onPress={() => onOpenReactionsModal(message._id)}
              style={[
                styles.reactionPill,
                { backgroundColor: colors.surface, borderColor: colors.borderCard },
              ]}
            >
              {message.reactions.slice(0, 4).map((r, i) => (
                <WhatsAppEmoji key={i} emoji={r.emoji} size={15} />
              ))}
              {message.reactions.length > 1 && (
                <Text style={{ fontSize: 11, fontWeight: '700', color: colors.textPrimary, marginLeft: 2 }}>
                  {message.reactions.length}
                </Text>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Tap Quick Actions Bar (Reply / Quick Reactions / Select) */}
        {showQuickBar && !isSelectMode && (
          <View
            style={[
              styles.quickActionsBar,
              {
                backgroundColor: colors.background,
                borderColor: colors.borderCard,
                alignSelf: isSelf ? 'flex-end' : 'flex-start',
              },
            ]}
          >
            {!isDeleted && (
              <>
                {QUICK_EMOJIS.map((em) => (
                  <TouchableOpacity
                    key={em}
                    onPress={() => {
                      onReact(message._id, em);
                      setShowQuickBar(false);
                    }}
                    style={styles.quickEmojiBtn}
                  >
                    <WhatsAppEmoji emoji={em} size={20} />
                  </TouchableOpacity>
                ))}
                <TouchableOpacity
                  onPress={() => {
                    setShowQuickBar(false);
                    setShowFullEmojiPicker(true);
                  }}
                  style={[styles.quickIconBtn, { backgroundColor: colors.pinkLight }]}
                >
                  <Plus size={14} color={colors.berryInk} />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => {
                    setShowQuickBar(false);
                    onReply(message);
                  }}
                  style={styles.quickIconBtn}
                >
                  <Reply size={15} color={colors.textPrimary} />
                </TouchableOpacity>
              </>
            )}
            <TouchableOpacity
              onPress={() => {
                setShowQuickBar(false);
                onToggleSelect(message._id);
              }}
              style={styles.quickIconBtn}
            >
              <CheckSquare size={15} color={colors.pinkAccent} />
            </TouchableOpacity>
          </View>
        )}
      </View>

      <EmojiPickerModal
        isOpen={showFullEmojiPicker}
        reactionMode
        title="React with Emoji"
        onClose={() => setShowFullEmojiPicker(false)}
        onSelectEmoji={(em) => {
          onReact(message._id, em);
          setShowFullEmojiPicker(false);
        }}
      />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 4,
    gap: 8,
  },
  rowSelf: { justifyContent: 'flex-end' },
  rowOther: { justifyContent: 'flex-start' },
  selectCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bubbleCol: { maxWidth: '80%' },
  senderName: {
    fontSize: 12,
    fontWeight: '700',
    fontFamily: FONTS.handwriting,
    marginBottom: 2,
    marginLeft: 4,
  },
  bubble: {
    borderRadius: 18,
    paddingHorizontal: 13,
    paddingVertical: 8,
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  msgText: {
    fontSize: 16,
    lineHeight: 22,
    fontFamily: FONTS.handwriting,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    marginTop: 4,
  },
  timeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  reactionPill: {
    position: 'absolute',
    bottom: -12,
    right: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    elevation: 2,
  },
  quickActionsBar: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    elevation: 4,
  },
  quickEmojiBtn: {
    padding: 3,
  },
  quickIconBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  attImage: {
    width: 215,
    height: 215,
    borderRadius: 12,
  },
  attVideo: {
    width: 215,
    height: 150,
    borderRadius: 12,
    backgroundColor: '#18181B',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 8,
  },
  attVideoLabel: {
    color: '#FFFFFF',
    fontSize: 12,
    fontFamily: FONTS.handwriting,
  },
  audioBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(0,0,0,0.06)',
    borderRadius: 14,
    padding: 8,
    minWidth: 210,
  },
  audioPlayBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#E05375',
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.12)',
    overflow: 'hidden',
  },
  audioFill: {
    height: '100%',
    backgroundColor: '#C24A68',
  },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3CAD4',
    minWidth: 205,
  },
  pdfBadge: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#E53935',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#2D151D',
    fontFamily: FONTS.handwriting,
  },
  docSize: {
    fontSize: 11,
    color: '#7C5362',
  },
  systemWrap: {
    alignItems: 'center',
    marginVertical: 8,
    paddingHorizontal: 18,
  },
  disappearingCard: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  systemNoticeText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
    fontFamily: FONTS.handwriting,
  },
  systemPill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  systemPillText: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: FONTS.handwriting,
  },
});
