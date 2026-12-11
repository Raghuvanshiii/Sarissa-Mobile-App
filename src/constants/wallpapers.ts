export interface WallpaperOption {
  id: string;
  name: string;
  category: 'illustration' | 'pattern' | 'gradient' | 'solid';
  type: 'image' | 'pattern' | 'css' | 'solid';
  description: string;
  gradientColors?: [string, string, ...string[]];
  bgColor?: string;
  patternType?: 'honeycomb' | 'doodle' | 'constellations' | 'botanical' | 'dots';
}

export const DEFAULT_WALLPAPER_ID = 'sarissa-honeycomb';

export const CHAT_WALLPAPERS: WallpaperOption[] = [
  {
    id: 'sarissa-honeycomb',
    name: 'Sarissa Honeycomb',
    category: 'pattern',
    type: 'pattern',
    patternType: 'honeycomb',
    bgColor: '#FFFFFF',
    description: 'Soft pastel pink geometric honeycomb (Default)',
  },
  {
    id: 'default-cats',
    name: 'Midnight Cats',
    category: 'illustration',
    type: 'image',
    bgColor: '#09090B',
    description: 'Playful cat doodles on dark canvas',
  },
  {
    id: 'whatsapp-doodle',
    name: 'Classic Doodle',
    category: 'pattern',
    type: 'pattern',
    patternType: 'doodle',
    bgColor: '#ECE5DD',
    description: 'WhatsApp-style chat doodle icons',
  },
  {
    id: 'constellations',
    name: 'Constellations',
    category: 'pattern',
    type: 'pattern',
    patternType: 'constellations',
    bgColor: '#0F172A',
    description: 'Celestial stars and crescent moon map',
  },
  {
    id: 'botanical',
    name: 'Sage Botanical',
    category: 'pattern',
    type: 'pattern',
    patternType: 'botanical',
    bgColor: '#F3F7F2',
    description: 'Natural foliage and delicate leaves',
  },
  {
    id: 'gradient-emerald',
    name: 'Deep Emerald',
    category: 'gradient',
    type: 'css',
    gradientColors: ['#061E12', '#0D2818', '#03140B'],
    description: 'Velvet dark botanical forest aura',
  },
  {
    id: 'gradient-sunset',
    name: 'Sunset Aura',
    category: 'gradient',
    type: 'css',
    gradientColors: ['#0F172A', '#1E1B4B', '#3B1D4A'],
    description: 'Twilight purple and soft dusk glow',
  },
  {
    id: 'gradient-ocean',
    name: 'Pacific Deep',
    category: 'gradient',
    type: 'css',
    gradientColors: ['#071927', '#0C2B42', '#04101B'],
    description: 'Calm oceanic blue gradient',
  },
  {
    id: 'minimal-dots',
    name: 'Micro Dots',
    category: 'pattern',
    type: 'css',
    patternType: 'dots',
    bgColor: '#18181B',
    description: 'Clean architectural minimalist dot grid',
  },
  {
    id: 'solid-none',
    name: 'Clean Slate (None)',
    category: 'solid',
    type: 'solid',
    bgColor: 'transparent',
    description: 'Plain clean canvas matching app theme',
  },
];
