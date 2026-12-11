export const QUICK_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];

export function emojiToUnified(char: string): string {
  if (!char) return '';
  const codePoints: string[] = [];
  for (const sym of Array.from(char)) {
    const cp = sym.codePointAt(0);
    if (cp !== undefined) {
      codePoints.push(cp.toString(16).toLowerCase());
    }
  }
  return codePoints.join('-');
}

export function getAppleEmojiUrl(unified: string): string {
  return `https://cdn.jsdelivr.net/npm/emoji-datasource-apple/img/apple/64/${unified}.png`;
}

export const EMOJI_REGEX =
  /((?:[\u{1F1E6}-\u{1F1FF}]{2}|(?:\p{Extended_Pictographic}(?:\uFE0F|\uFE0E)?[\u{1F3FB}-\u{1F3FF}]?(?:\u200D(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}])(?:\uFE0F|\uFE0E)?)*)))/gu;

export function isOnlyEmojis(text: string): { isOnly: boolean; count: number } {
  const trimmed = text.trim();
  if (!trimmed) return { isOnly: false, count: 0 };
  const matches = trimmed.match(EMOJI_REGEX);
  if (!matches) return { isOnly: false, count: 0 };
  const textWithoutEmojis = trimmed.replace(EMOJI_REGEX, '').replace(/\s/g, '');
  if (textWithoutEmojis.length === 0 && matches.length >= 1 && matches.length <= 4) {
    return { isOnly: true, count: matches.length };
  }
  return { isOnly: false, count: matches?.length || 0 };
}

export interface ReactionMediaItem {
  id: string;
  title: string;
  url: string;
  previewUrl: string;
}

export const CURATED_GIFS: Record<string, ReactionMediaItem[]> = {
  trending: [
    {
      id: 'g1',
      title: 'Mind Blown',
      url: 'https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/26ufdipQqU2lhNA4g/200w.gif',
    },
    {
      id: 'g2',
      title: 'Laughing Cat',
      url: 'https://media.giphy.com/media/mlvseq9yvZhba/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/mlvseq9yvZhba/200w.gif',
    },
    {
      id: 'g3',
      title: 'Thumbs Up',
      url: 'https://media.giphy.com/media/111ebonMs90YLu/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/111ebonMs90YLu/200w.gif',
    },
    {
      id: 'g4',
      title: 'Dancing Doge',
      url: 'https://media.giphy.com/media/5GoVLqeAOo6PK/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/5GoVLqeAOo6PK/200w.gif',
    },
    {
      id: 'g5',
      title: 'Party Celebration',
      url: 'https://media.giphy.com/media/g9582DNuQppxC/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/g9582DNuQppxC/200w.gif',
    },
    {
      id: 'g6',
      title: 'Applause',
      url: 'https://media.giphy.com/media/nbvFVPiEiJH6JOGIok/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/nbvFVPiEiJH6JOGIok/200w.gif',
    },
    {
      id: 'g7',
      title: 'Shocked',
      url: 'https://media.giphy.com/media/3o72F8t9TDi2xVnxOE/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/3o72F8t9TDi2xVnxOE/200w.gif',
    },
    {
      id: 'g8',
      title: 'Heart Love',
      url: 'https://media.giphy.com/media/l4pTdcifPZLpDjL1e/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/l4pTdcifPZLpDjL1e/200w.gif',
    },
  ],
  haha: [
    {
      id: 'g9',
      title: 'Rolling Laugh',
      url: 'https://media.giphy.com/media/xr9AQyxLtjlxS/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/xr9AQyxLtjlxS/200w.gif',
    },
    {
      id: 'g10',
      title: 'Minion Laugh',
      url: 'https://media.giphy.com/media/10JhviFuU2gWD6/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/10JhviFuU2gWD6/200w.gif',
    },
    {
      id: 'g11',
      title: 'Wheeze',
      url: 'https://media.giphy.com/media/26n6Gx9moCpHU1HO8/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/26n6Gx9moCpHU1HO8/200w.gif',
    },
    {
      id: 'g12',
      title: 'Office Laugh',
      url: 'https://media.giphy.com/media/Z9OGuQyrfHAE8/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/Z9OGuQyrfHAE8/200w.gif',
    },
  ],
  love: [
    {
      id: 'g13',
      title: 'Love Hug',
      url: 'https://media.giphy.com/media/X3Yj4XXXieKYM/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/X3Yj4XXXieKYM/200w.gif',
    },
    {
      id: 'g14',
      title: 'Cute Heart',
      url: 'https://media.giphy.com/media/26BRv0ThflsHCqDrG/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/26BRv0ThflsHCqDrG/200w.gif',
    },
  ],
  party: [
    {
      id: 'g15',
      title: 'Confetti',
      url: 'https://media.giphy.com/media/artj92V8o75VPL7AeQ/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/artj92V8o75VPL7AeQ/200w.gif',
    },
    {
      id: 'g16',
      title: 'Celebrate',
      url: 'https://media.giphy.com/media/lMameLIF8ymwx5W4LQ/giphy.gif',
      previewUrl: 'https://media.giphy.com/media/lMameLIF8ymwx5W4LQ/200w.gif',
    },
  ],
};

export const CURATED_STICKERS: ReactionMediaItem[] = [
  {
    id: 's1',
    title: 'Happy Cat',
    url: 'https://cdn-icons-png.flaticon.com/512/616/616430.png',
    previewUrl: 'https://cdn-icons-png.flaticon.com/512/616/616430.png',
  },
  {
    id: 's2',
    title: 'Cool Doge',
    url: 'https://cdn-icons-png.flaticon.com/512/616/616408.png',
    previewUrl: 'https://cdn-icons-png.flaticon.com/512/616/616408.png',
  },
  {
    id: 's3',
    title: 'Cute Panda',
    url: 'https://cdn-icons-png.flaticon.com/512/616/616438.png',
    previewUrl: 'https://cdn-icons-png.flaticon.com/512/616/616438.png',
  },
  {
    id: 's4',
    title: 'Thumbs Up Bear',
    url: 'https://cdn-icons-png.flaticon.com/512/616/616412.png',
    previewUrl: 'https://cdn-icons-png.flaticon.com/512/616/616412.png',
  },
  {
    id: 's5',
    title: 'Party Fox',
    url: 'https://cdn-icons-png.flaticon.com/512/616/616443.png',
    previewUrl: 'https://cdn-icons-png.flaticon.com/512/616/616443.png',
  },
  {
    id: 's6',
    title: 'Heart Koala',
    url: 'https://cdn-icons-png.flaticon.com/512/616/616417.png',
    previewUrl: 'https://cdn-icons-png.flaticon.com/512/616/616417.png',
  },
  {
    id: 's7',
    title: 'Winking Tiger',
    url: 'https://cdn-icons-png.flaticon.com/512/616/616445.png',
    previewUrl: 'https://cdn-icons-png.flaticon.com/512/616/616445.png',
  },
  {
    id: 's8',
    title: 'Sleepy Sloth',
    url: 'https://cdn-icons-png.flaticon.com/512/616/616441.png',
    previewUrl: 'https://cdn-icons-png.flaticon.com/512/616/616441.png',
  },
];

export const SAMPLE_STICKER_PACK = [
  { id: 'sp1', name: 'Party Parrot', url: 'https://media.giphy.com/media/l3q2wJsC23ikJg9xe/giphy.gif' },
  { id: 'sp2', name: 'Dancing Doge', url: 'https://media.giphy.com/media/5GoVLqeAOo6PK/giphy.gif' },
  { id: 'sp3', name: 'Mind Blown', url: 'https://media.giphy.com/media/26ufdipQqU2lhNA4g/giphy.gif' },
  { id: 'sp4', name: 'Cat Vibing', url: 'https://media.giphy.com/media/jpbnoe3UIa8TU8LM13/giphy.gif' },
  { id: 'sp5', name: 'Heart Love', url: 'https://media.giphy.com/media/l4pTdcifPZLpDjL1e/giphy.gif' },
  { id: 'sp6', name: 'Laughing Tears', url: 'https://media.giphy.com/media/xr9AQyxLtjlxS/giphy.gif' },
  { id: 'sp7', name: 'Applause Clap', url: 'https://media.giphy.com/media/nbvFVPiEiJH6JOGIok/giphy.gif' },
  { id: 'sp8', name: 'Fire Lit', url: 'https://media.giphy.com/media/NTur7XlVDUdqM/giphy.gif' },
];

export const EMOJI_CATEGORIES: { id: string; label: string; icon: string; emojis: string[] }[] = [
  {
    id: 'smileys',
    label: 'Smileys',
    icon: '😀',
    emojis: [
      '😀','😃','😄','😁','😆','😅','🤣','😂','🙂','🙃','😉','😊','😇','🥰','😍','🤩',
      '😘','😗','😚','😙','😋','😛','😜','🤪','😝','🤑','🤗','🤭','🤫','🤔','🤐','🤨',
      '😐','😑','😶','😏','😒','🙄','😬','🤥','😌','😔','😪','🤤','😴','😷','🤒','🤕',
      '🤢','🤮','🤧','🥵','🥶','🥴','😵','🤯','🤠','🥳','😎','🤓','🧐','😕','😟','🙁',
      '😮','😯','😲','😳','🥺','😦','😧','😨','😰','😥','😢','😭','😱','😖','😣','😞',
      '😓','😩','😫','🥱','😤','😡','😠','🤬','😈','👿','💀','💩','🤡','👻','👽','🤖',
    ],
  },
  {
    id: 'gestures',
    label: 'Gestures',
    icon: '👋',
    emojis: [
      '👋','🤚','🖐️','✋','🖖','👌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','👇',
      '☝️','👍','👎','✊','👊','🤛','🤜','👏','🙌','👐','🤲','🤝','🙏','💪','🧠','👀',
    ],
  },
  {
    id: 'hearts',
    label: 'Hearts',
    icon: '❤️',
    emojis: [
      '❤️','🧡','💛','💚','💙','💜','🖤','🤍','🤎','💔','❣️','💕','💞','💓','💗','💖',
      '💘','💝','💟','💌','💋','💐','🌹','🌸','🌺','🌷','✨','💫','🔥','⭐','🌟','🎉',
    ],
  },
  {
    id: 'animals',
    label: 'Animals',
    icon: '🐾',
    emojis: [
      '🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🙈',
      '🙉','🙊','🐔','🐧','🐦','🦆','🦅','🦉','🦇','🐺','🐴','🦄','🐝','🦋','🐢','🐾',
    ],
  },
  {
    id: 'food',
    label: 'Food',
    icon: '🍓',
    emojis: [
      '🍎','🍓','🍒','🍑','🥭','🍍','🥥','🥝','🍅','🥑','🍔','🍟','🍕','🌭','🥪','🌮',
      '🍣','🍜','🍝','🍦','🍩','🍪','🎂','🍰','🧁','🍫','🍬','☕','🍵','🧋','🍹','🥂',
    ],
  },
  {
    id: 'objects',
    label: 'Objects',
    icon: '🎵',
    emojis: [
      '📱','💻','🎧','🎤','📷','🎥','📞','💡','🔔','📌','📎','📝','📚','🎁','🎈','🎊',
      '🏆','⚽','🏀','🎮','🎵','🎶','✈️','🚀','🚗','🏠','🌈','☀️','🌙','⚡','❄️','☂️',
    ],
  },
];
