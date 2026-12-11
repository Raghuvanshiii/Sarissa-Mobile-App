import React from 'react';
import Svg, { Defs, LinearGradient, Stop, Rect, Path, Circle } from 'react-native-svg';

export const SarissaLogoMark: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <Svg width={size} height={size} viewBox="0 0 36 36" fill="none">
    <Defs>
      <LinearGradient id="sarissaGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <Stop offset="0%" stopColor="#1E1E26" />
        <Stop offset="100%" stopColor="#12131A" />
      </LinearGradient>
      <LinearGradient id="sarissaGem" x1="0%" y1="0%" x2="100%" y2="100%">
        <Stop offset="0%" stopColor="#FF4D6D" />
        <Stop offset="100%" stopColor="#C9184A" />
      </LinearGradient>
    </Defs>
    <Rect width={36} height={36} rx={10} fill="url(#sarissaGrad)" />
    <Path
      d="M23.5 12C23.5 10 21.5 8.5 18 8.5C14 8.5 12 10.2 12 12.5C12 15.2 14.2 16.2 18 17.2C21.8 18.2 24 19.8 24 22.8C24 25.8 21.5 27.5 18 27.5C13.5 27.5 11.5 25 11.5 23.2"
      stroke="#FFFFFF"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <Circle cx={23.5} cy={10.5} r={2.2} fill="url(#sarissaGem)" />
  </Svg>
);
