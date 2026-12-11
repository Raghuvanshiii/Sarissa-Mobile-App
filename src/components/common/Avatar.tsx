import React, { useState } from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { getMediaUrl } from '../../utils/media';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors, FONTS } from '../../constants/theme';
import { UserStatus } from '../../types';

interface AvatarProps {
  uri?: string | null;
  name?: string;
  size?: number;
  status?: UserStatus;
  showStatus?: boolean;
  ringColor?: string;
  ringWidth?: number;
}

export const Avatar: React.FC<AvatarProps> = ({
  uri,
  name = 'User',
  size = 48,
  status,
  showStatus = false,
  ringColor = '#FFFFFF',
  ringWidth = 2,
}) => {
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);
  const [imgError, setImgError] = useState(false);

  const initials = (name || 'U').trim().slice(0, 2).toUpperCase();
  const resolvedUrl = uri ? getMediaUrl(uri) : '';
  const pipSize = Math.max(10, Math.round(size * 0.25));

  const statusColor =
    status === 'online'
      ? colors.online
      : status === 'away'
      ? colors.away
      : colors.offline;

  return (
    <View style={{ width: size, height: size, position: 'relative' }}>
      <View
        style={[
          styles.container,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderWidth: ringWidth,
            borderColor: ringColor,
            backgroundColor: colors.pinkLight,
          },
        ]}
      >
        {resolvedUrl && !imgError ? (
          <Image
            source={{ uri: resolvedUrl }}
            style={{ width: size - ringWidth * 2, height: size - ringWidth * 2, borderRadius: size / 2 }}
            resizeMode="cover"
            onError={() => setImgError(true)}
          />
        ) : (
          <Text
            style={{
              color: colors.pinkDark,
              fontSize: Math.max(12, Math.round(size * 0.34)),
              fontFamily: FONTS.handwriting,
              fontWeight: '700',
            }}
          >
            {initials}
          </Text>
        )}
      </View>

      {showStatus && status === 'online' && (
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            right: 0,
            width: pipSize,
            height: pipSize,
            borderRadius: pipSize / 2,
            backgroundColor: statusColor,
            borderWidth: 2,
            borderColor: '#FFFFFF',
          }}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
