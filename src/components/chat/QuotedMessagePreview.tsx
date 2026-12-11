import React, { useMemo } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import {
  Camera,
  Video,
  Play,
  FileText,
  Music,
  Mic,
  Film,
  Sparkles,
  BarChart2,
  User as UserIcon,
  X,
} from 'lucide-react-native';
import { Message } from '../../types';
import { getMediaUrl } from '../../utils/media';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';

interface QuotedMessagePreviewProps {
  message: Message;
  context?: 'bubble' | 'composer';
  onClose?: () => void;
  onClick?: () => void;
  allMessages?: Message[];
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function parseAnySpecialContent(content?: string): any {
  if (!content || typeof content !== 'string') return null;
  const trimmed = content.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const obj = JSON.parse(trimmed);
      if (obj && typeof obj === 'object') {
        if (
          obj._type === 'gif' ||
          obj._type === 'sticker' ||
          (obj.url && (obj.url.endsWith('.gif') || obj.url.includes('giphy') || obj.name))
        ) {
          return {
            _type: obj._type || (obj.url?.endsWith('.gif') ? 'gif' : 'sticker'),
            url: obj.url,
            name: obj.name || (obj.url?.endsWith('.gif') ? 'GIF' : 'Sticker'),
          };
        }
        if (obj._type === 'poll' || (obj.question && obj.options)) {
          return { _type: 'poll', question: obj.question, options: obj.options };
        }
        if (obj._type === 'contact' || obj.phone || obj.name) {
          return { _type: 'contact', name: obj.name, phone: obj.phone };
        }
      }
    } catch {
      return null;
    }
  }
  return null;
}

export const QuotedMessagePreview: React.FC<QuotedMessagePreviewProps> = ({
  message,
  context = 'bubble',
  onClose,
  onClick,
  allMessages,
}) => {
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const resolvedMsg: Message = useMemo(() => {
    if (allMessages && message._id) {
      const full = allMessages.find((m) => m._id === message._id);
      if (full) {
        return { ...full, senderId: message.senderId || full.senderId };
      }
    }
    return message;
  }, [message, allMessages]);

  const senderName =
    typeof resolvedMsg.senderId === 'object' && resolvedMsg.senderId !== null
      ? (resolvedMsg.senderId as { fullName?: string; username?: string }).fullName ||
        (resolvedMsg.senderId as { username?: string }).username ||
        'User'
      : 'User';

  const specialData = parseAnySpecialContent(resolvedMsg.content);
  const attachments = resolvedMsg.attachments || [];

  const isGifOrSticker = Boolean(
    specialData?._type === 'gif' || specialData?._type === 'sticker'
  );
  const imageAttachment =
    attachments.find((a) => a.resourceType === 'image') ||
    (resolvedMsg.messageType === 'image' && attachments.length > 0 ? attachments[0] : null);
  const videoAttachment =
    attachments.find((a) => a.resourceType === 'video') ||
    (resolvedMsg.messageType === 'video' && attachments.length > 0 ? attachments[0] : null);
  const docAttachment =
    attachments.find((a) => a.resourceType === 'document' || a.resourceType === 'raw') ||
    (resolvedMsg.messageType === 'document' && attachments.length > 0 ? attachments[0] : null);
  const audioAttachment =
    attachments.find((a) => a.resourceType === 'audio') ||
    (resolvedMsg.messageType === 'audio' && attachments.length > 0 ? attachments[0] : null);
  const isPoll = Boolean(specialData?._type === 'poll');
  const isContact = Boolean(specialData?._type === 'contact');

  const caption =
    resolvedMsg.content && !specialData && !resolvedMsg.content.trim().startsWith('{')
      ? resolvedMsg.content.trim()
      : '';

  const renderThumbnail = () => {
    if (isGifOrSticker && specialData?.url) {
      return (
        <Image
          source={{ uri: specialData.url }}
          style={styles.thumb}
          resizeMode="cover"
        />
      );
    }
    if (imageAttachment?.url) {
      return (
        <Image
          source={{ uri: getMediaUrl(imageAttachment.url) }}
          style={styles.thumb}
          resizeMode="cover"
        />
      );
    }
    if (videoAttachment?.url) {
      return (
        <View style={[styles.thumb, { backgroundColor: '#111', alignItems: 'center', justifyContent: 'center' }]}>
          <Play size={16} color="#FFFFFF" fill="#FFFFFF" />
        </View>
      );
    }
    if (docAttachment) {
      return (
        <View style={[styles.thumb, { backgroundColor: '#FFEBF0', alignItems: 'center', justifyContent: 'center' }]}>
          <FileText size={16} color="#C24A68" />
        </View>
      );
    }
    if (audioAttachment) {
      return (
        <View style={[styles.thumb, { backgroundColor: '#FFEBF0', alignItems: 'center', justifyContent: 'center' }]}>
          <Music size={16} color="#C24A68" />
        </View>
      );
    }
    if (isPoll) {
      return (
        <View style={[styles.thumb, { backgroundColor: '#FFF2E2', alignItems: 'center', justifyContent: 'center' }]}>
          <BarChart2 size={16} color="#E07A5F" />
        </View>
      );
    }
    if (isContact) {
      return (
        <View style={[styles.thumb, { backgroundColor: '#EBF5FB', alignItems: 'center', justifyContent: 'center' }]}>
          <UserIcon size={16} color="#2980B9" />
        </View>
      );
    }
    return null;
  };

  const renderInfo = () => {
    const infoColor = context === 'bubble' ? '#2D2319' : colors.textPrimary;
    if (isGifOrSticker) {
      const isGif = specialData?._type === 'gif' || specialData?.name === 'GIF';
      return (
        <View style={styles.infoRow}>
          {isGif ? <Film size={13} color="#C24A68" /> : <Sparkles size={13} color="#C24A68" />}
          <Text numberOfLines={1} style={[styles.infoText, { color: infoColor }]}>
            {isGif ? 'GIF' : specialData?.name || 'Sticker'}
          </Text>
        </View>
      );
    }
    if (imageAttachment) {
      return (
        <View style={styles.infoRow}>
          <Camera size={13} color="#C24A68" />
          <Text numberOfLines={1} style={[styles.infoText, { color: infoColor }]}>
            {caption || 'Photo'}
          </Text>
        </View>
      );
    }
    if (videoAttachment) {
      return (
        <View style={styles.infoRow}>
          <Video size={13} color="#C24A68" />
          <Text numberOfLines={1} style={[styles.infoText, { color: infoColor }]}>
            {caption || 'Video'}
          </Text>
        </View>
      );
    }
    if (docAttachment) {
      return (
        <View style={styles.infoRow}>
          <FileText size={13} color="#C24A68" />
          <Text numberOfLines={1} style={[styles.infoText, { color: infoColor }]}>
            {docAttachment.originalName || 'Document'}
          </Text>
        </View>
      );
    }
    if (audioAttachment) {
      return (
        <View style={styles.infoRow}>
          <Mic size={13} color="#C24A68" />
          <Text numberOfLines={1} style={[styles.infoText, { color: infoColor }]}>
            Voice message
          </Text>
        </View>
      );
    }
    if (isPoll) {
      return (
        <View style={styles.infoRow}>
          <BarChart2 size={13} color="#E07A5F" />
          <Text numberOfLines={1} style={[styles.infoText, { color: infoColor, fontWeight: '600' }]}>
            {specialData?.question || 'Poll'}
          </Text>
        </View>
      );
    }
    if (isContact) {
      return (
        <View style={styles.infoRow}>
          <UserIcon size={13} color="#2980B9" />
          <Text numberOfLines={1} style={[styles.infoText, { color: infoColor }]}>
            {specialData?.name || 'Contact'}
          </Text>
        </View>
      );
    }

    return (
      <Text numberOfLines={1} style={[styles.infoText, { color: infoColor, opacity: 0.8 }]}>
        {resolvedMsg.content || ''}
      </Text>
    );
  };

  if (context === 'bubble') {
    return (
      <TouchableOpacity
        activeOpacity={onClick ? 0.75 : 1}
        onPress={onClick}
        style={styles.bubbleBox}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text numberOfLines={1} style={styles.bubbleSender}>
            {senderName}
          </Text>
          {renderInfo()}
        </View>
        {renderThumbnail()}
      </TouchableOpacity>
    );
  }

  return (
    <View
      style={[
        styles.composerBox,
        {
          backgroundColor: colors.surface,
          borderColor: colors.borderSubtle,
          borderLeftColor: colors.pinkDark,
        },
      ]}
    >
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={[styles.composerSender, { color: colors.berryInk }]}>
          Replying to {senderName}
        </Text>
        {renderInfo()}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {renderThumbnail()}
        {onClose && (
          <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
            <X size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  bubbleBox: {
    marginBottom: 8,
    padding: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderLeftWidth: 4,
    borderLeftColor: '#F59E0B',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  bubbleSender: {
    fontSize: 13,
    fontWeight: '700',
    color: '#C24A68',
    fontFamily: FONTS.handwriting,
    marginBottom: 2,
  },
  composerBox: {
    marginBottom: 8,
    padding: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderLeftWidth: 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  composerSender: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: FONTS.handwriting,
    marginBottom: 2,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  infoText: {
    fontSize: 13,
    fontFamily: FONTS.handwriting,
    flexShrink: 1,
  },
  thumb: {
    width: 40,
    height: 40,
    borderRadius: 8,
    overflow: 'hidden',
  },
  closeBtn: {
    padding: 4,
    borderRadius: 999,
  },
});
