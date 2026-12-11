export interface ThemeColors {
  mode: 'light' | 'dark';
  background: string;
  foreground: string;
  surface: string;
  surfaceMuted: string;
  surfaceHeader: string;
  surfaceRail: string;
  surfaceSelected: string;
  surfaceHover: string;
  borderSubtle: string;
  borderCard: string;
  pinkBaby: string;
  pinkLight: string;
  pinkRose: string;
  pinkDark: string;
  pinkAccent: string;
  berryInk: string;
  bubbleSentBg: string;
  bubbleSentBorder: string;
  bubbleSentText: string;
  bubbleRecvBg: string;
  bubbleRecvBorder: string;
  bubbleRecvText: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  online: string;
  away: string;
  offline: string;
  readBlue: string;
  danger: string;
  dangerBg: string;
  dangerBorder: string;
  warning: string;
  chatCanvasFallback: string;
  railBerryTop: string;
  railBerryBottom: string;
}

export const LIGHT_COLORS: ThemeColors = {
  mode: 'light',
  background: '#FFF5F7',
  foreground: '#2D151D',
  surface: '#FFFFFF',
  surfaceMuted: '#FFF0F3',
  surfaceHeader: '#FCEBED',
  surfaceRail: '#FCE7EC',
  surfaceSelected: '#FCDAE1',
  surfaceHover: '#FCEAEF',
  borderSubtle: '#F7CAD0',
  borderCard: '#F5BAC6',
  pinkBaby: '#FFF0F3',
  pinkLight: '#FCE7EC',
  pinkRose: '#F09DAF',
  pinkDark: '#C24A68',
  pinkAccent: '#E05375',
  berryInk: '#741E34',
  bubbleSentBg: '#FFF275',
  bubbleSentBorder: '#EBD04D',
  bubbleSentText: '#2D2319',
  bubbleRecvBg: '#FFFFFF',
  bubbleRecvBorder: '#F3CAD4',
  bubbleRecvText: '#2D2319',
  textPrimary: '#2D151D',
  textSecondary: '#7C5362',
  textMuted: '#9A707E',
  online: '#10B981',
  away: '#F59E0B',
  offline: '#A1A1AA',
  readBlue: '#34B7F1',
  danger: '#E11D48',
  dangerBg: '#FFF1F2',
  dangerBorder: '#FECDD3',
  warning: '#F59E0B',
  chatCanvasFallback: '#FCDDE6',
  railBerryTop: '#80324B',
  railBerryBottom: '#8C3752',
};

export const DARK_COLORS: ThemeColors = {
  mode: 'dark',
  background: '#1C1017',
  foreground: '#FCE7EC',
  surface: '#261520',
  surfaceMuted: '#2F1A28',
  surfaceHeader: '#20101A',
  surfaceRail: '#20101A',
  surfaceSelected: '#3D1E31',
  surfaceHover: '#351A2B',
  borderSubtle: '#4D263B',
  borderCard: '#5E2D47',
  pinkBaby: '#2F1A28',
  pinkLight: '#4D263B',
  pinkRose: '#F09DAF',
  pinkDark: '#E07A93',
  pinkAccent: '#E05375',
  berryInk: '#F09DAF',
  bubbleSentBg: '#E5B834',
  bubbleSentBorder: '#C99B1D',
  bubbleSentText: '#1C1017',
  bubbleRecvBg: '#261520',
  bubbleRecvBorder: '#5E2D47',
  bubbleRecvText: '#FDE8ED',
  textPrimary: '#FDE8ED',
  textSecondary: '#D4A5B7',
  textMuted: '#A8788D',
  online: '#10B981',
  away: '#F59E0B',
  offline: '#71717A',
  readBlue: '#34B7F1',
  danger: '#FB7185',
  dangerBg: '#3A121E',
  dangerBorder: '#701E35',
  warning: '#FBBF24',
  chatCanvasFallback: '#160C12',
  railBerryTop: '#80324B',
  railBerryBottom: '#8C3752',
};

export const FONTS = {
  handwriting: 'PatrickHand_400Regular',
  caveat: 'Caveat_600SemiBold',
  courgette: 'Courgette_400Regular',
  display: 'PlayfairDisplay_700Bold',
};

export function getThemeColors(theme: 'light' | 'dark'): ThemeColors {
  return theme === 'dark' ? DARK_COLORS : LIGHT_COLORS;
}
