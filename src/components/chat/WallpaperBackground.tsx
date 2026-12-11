import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import Svg, { Defs, Pattern, Rect, Polygon, Circle, Path, G } from 'react-native-svg';
import { LinearGradient } from 'expo-linear-gradient';
import { EffectiveWallpaper } from '../../store/useWallpaperStore';
import { useAppStore } from '../../store/useAppStore';
import { getThemeColors } from '../../constants/theme';

interface WallpaperBackgroundProps {
  wallpaper: EffectiveWallpaper;
  dim?: number;
}

const DEFAULT_CATS_IMG = require('../../../assets/images/default-cats.jpg');

export const WallpaperBackground: React.FC<WallpaperBackgroundProps> = ({
  wallpaper,
  dim = 0,
}) => {
  const theme = useAppStore((s) => s.theme);
  const colors = getThemeColors(theme);

  const renderLayer = () => {
    if (wallpaper.id === 'custom' && wallpaper.customUri) {
      return (
        <Image
          source={{ uri: wallpaper.customUri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      );
    }

    if (wallpaper.id === 'default-cats') {
      return (
        <Image
          source={DEFAULT_CATS_IMG}
          style={StyleSheet.absoluteFill}
          resizeMode="repeat"
        />
      );
    }

    if (wallpaper.id === 'sarissa-honeycomb') {
      return (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#FFFFFF' }]}>
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern
                id="honeycomb"
                patternUnits="userSpaceOnUse"
                width={108}
                height={187}
              >
                <Rect width={108} height={187} fill="#FFFFFF" />
                <G stroke="#FFFFFF" strokeWidth={2.5} strokeLinejoin="round">
                  <Polygon points="27,-7.8 54,7.8 54,39 27,54.5 0,39 0,7.8" fill="#E8869A" />
                  <Polygon points="27,179.2 54,194.8 54,226 27,241.5 0,226 0,194.8" fill="#E8869A" />
                  <Polygon points="81,-7.8 108,7.8 108,39 81,54.5 54,39 54,7.8" fill="#F3AAB9" />
                  <Polygon points="81,179.2 108,194.8 108,226 81,241.5 54,226 54,194.8" fill="#F3AAB9" />
                  <Polygon points="0,39 27,54.5 27,85.7 0,101.3 -27,85.7 -27,54.5" fill="#EE96A8" />
                  <Polygon points="108,39 135,54.5 135,85.7 108,101.3 81,85.7 81,54.5" fill="#EE96A8" />
                  <Polygon points="54,39 81,54.5 81,85.7 54,101.3 27,85.7 27,54.5" fill="#EA8D9E" />
                  <Polygon points="27,85.7 54,101.3 54,132.5 27,148 0,132.5 0,101.3" fill="#F8C0CC" />
                  <Polygon points="81,85.7 108,101.3 108,132.5 81,148 54,132.5 54,101.3" fill="#E58095" />
                  <Polygon points="0,132.5 27,148 27,179.2 0,194.8 -27,179.2 -27,148" fill="#F5B2BF" />
                  <Polygon points="108,132.5 135,148 135,179.2 108,194.8 81,179.2 81,148" fill="#F5B2BF" />
                  <Polygon points="54,132.5 81,148 81,179.2 54,194.8 27,179.2 27,148" fill="#FAD1DB" />
                  <Polygon points="54,-54.5 81,-39 81,-7.8 54,7.8 27,-7.8 27,-39" fill="#FAD1DB" />
                </G>
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#honeycomb)" />
          </Svg>
        </View>
      );
    }

    if (wallpaper.id === 'whatsapp-doodle') {
      return (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#EFE7DF' }]}>
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="doodle" patternUnits="userSpaceOnUse" width={120} height={120}>
                <Rect width={120} height={120} fill="#EFE7DF" />
                <G stroke="#D5C8BC" strokeWidth={1.5} fill="none">
                  <Circle cx={22} cy={22} r={8} />
                  <Path d="M60 16 L66 28 L54 28 Z" />
                  <Path d="M95 20 Q105 10 110 24 Q102 34 95 20 Z" />
                  <Path d="M16 70 Q28 60 32 75 Q20 88 16 70 Z" />
                  <Circle cx={70} cy={70} r={10} />
                  <Path d="M98 78 L112 78 M105 71 L105 85" />
                  <Path d="M35 102 C40 96, 48 96, 52 102" />
                </G>
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#doodle)" />
          </Svg>
        </View>
      );
    }

    if (wallpaper.id === 'constellations') {
      return (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#0B1120' }]}>
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="stars" patternUnits="userSpaceOnUse" width={140} height={140}>
                <Rect width={140} height={140} fill="#0B1120" />
                <G stroke="#38BDF8" strokeOpacity={0.28} strokeWidth={1} fill="#E0F2FE" fillOpacity={0.7}>
                  <Path d="M20 20 L55 40 L90 25 L115 65" fill="none" />
                  <Path d="M30 95 L70 110 L110 90" fill="none" />
                  <Circle cx={20} cy={20} r={2} />
                  <Circle cx={55} cy={40} r={2.5} />
                  <Circle cx={90} cy={25} r={1.8} />
                  <Circle cx={115} cy={65} r={2.2} />
                  <Circle cx={30} cy={95} r={2} />
                  <Circle cx={70} cy={110} r={2.4} />
                  <Circle cx={110} cy={90} r={1.6} />
                </G>
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#stars)" />
          </Svg>
        </View>
      );
    }

    if (wallpaper.id === 'botanical') {
      return (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#EFF5EF' }]}>
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="leaves" patternUnits="userSpaceOnUse" width={110} height={110}>
                <Rect width={110} height={110} fill="#EFF5EF" />
                <G stroke="#84A98C" strokeWidth={1.4} fill="#CAD2C5" fillOpacity={0.45}>
                  <Path d="M20 45 Q35 15 50 45 Q35 60 20 45 Z" />
                  <Path d="M68 80 Q85 50 100 80 Q85 98 68 80 Z" />
                  <Circle cx={82} cy={24} r={6} fillOpacity={0.35} />
                  <Circle cx={25} cy={88} r={5} fillOpacity={0.35} />
                </G>
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#leaves)" />
          </Svg>
        </View>
      );
    }

    if (wallpaper.id === 'minimal-dots') {
      return (
        <View style={[StyleSheet.absoluteFill, { backgroundColor: '#18181B' }]}>
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="dots" patternUnits="userSpaceOnUse" width={22} height={22}>
                <Rect width={22} height={22} fill="#18181B" />
                <Circle cx={11} cy={11} r={1.4} fill="rgba(148,163,184,0.35)" />
              </Pattern>
            </Defs>
            <Rect width="100%" height="100%" fill="url(#dots)" />
          </Svg>
        </View>
      );
    }

    if (wallpaper.gradientColors && wallpaper.gradientColors.length >= 2) {
      return (
        <LinearGradient
          colors={wallpaper.gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      );
    }

    return (
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.chatCanvasFallback },
        ]}
      />
    );
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {renderLayer()}
      {dim > 0 && (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: '#000000', opacity: dim / 100 },
          ]}
        />
      )}
    </View>
  );
};
