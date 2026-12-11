import React, { useState } from 'react';
import { Image, Text, View, StyleProp, TextStyle } from 'react-native';
import { emojiToUnified, getAppleEmojiUrl, EMOJI_REGEX, isOnlyEmojis } from '../../utils/emoji';

interface WhatsAppEmojiProps {
  emoji: string;
  size?: number;
}

export const WhatsAppEmoji: React.FC<WhatsAppEmojiProps> = ({ emoji, size = 20 }) => {
  const [fallbackStage, setFallbackStage] = useState(0);
  const unified = emojiToUnified(emoji);

  if (!unified || fallbackStage >= 2) {
    return <Text style={{ fontSize: size, lineHeight: size + 4 }}>{emoji}</Text>;
  }

  const cleanUnified = unified.replace(/-fe0f/g, '');
  const url =
    fallbackStage === 0 ? getAppleEmojiUrl(unified) : getAppleEmojiUrl(cleanUnified);

  return (
    <Image
      source={{ uri: url }}
      style={{ width: size, height: size, marginBottom: -2 }}
      resizeMode="contain"
      onError={() => setFallbackStage((p) => p + 1)}
    />
  );
};

export function renderMessageTextWithEmojis(
  text: string,
  textStyle?: StyleProp<TextStyle>
): React.ReactNode {
  if (!text) return null;

  const { isOnly, count } = isOnlyEmojis(text);
  if (isOnly) {
    const jumboSize = count === 1 ? 48 : count === 2 ? 38 : 32;
    const matches = text.trim().match(EMOJI_REGEX) || [];
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 }}>
        {matches.map((em, idx) => (
          <WhatsAppEmoji key={idx} emoji={em} size={jumboSize} />
        ))}
      </View>
    );
  }

  const parts = text.split(EMOJI_REGEX);
  return (
    <Text style={textStyle}>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.match(EMOJI_REGEX)) {
          return (
            <Text key={idx} style={{ fontSize: 18 }}>
              {part}
            </Text>
          );
        }
        return <Text key={idx}>{part}</Text>;
      })}
    </Text>
  );
}
