export const Colors = {
  // Brand & header
  primary: '#008069',
  primaryDark: '#005C4B',
  accent: '#00A884',
  accentLight: '#D9FDD3',
  online: '#25D366',

  // Backgrounds
  background: '#FFFFFF',
  surface: '#F0F2F5',
  chatWallpaper: '#EFEAE2',
  datePill: '#FFFFFFE8',
  composerBg: '#FFFFFF',
  modalOverlay: 'rgba(11, 20, 26, 0.45)',

  // Bubbles
  outgoingBubble: '#D9FDD3',
  incomingBubble: '#FFFFFF',
  quoteBgOutgoing: '#C8EFC0',
  quoteBgIncoming: '#F0F2F5',

  // Text
  textPrimary: '#111B21',
  textSecondary: '#667781',
  textTertiary: '#8696A0',
  textOnPrimary: '#FFFFFF',

  // Status ticks
  tickSent: '#8696A0',
  tickDelivered: '#8696A0',
  tickRead: '#53BDEB',

  // Chips & borders
  divider: '#E9EDEF',
  chipBg: '#F0F2F5',
  chipActiveBg: '#E7FCE3',
  chipActiveText: '#008069',
  badgeBg: '#25D366',
  badgeText: '#FFFFFF',
  danger: '#EA0038',

  // Sender palette for group chats
  senderColors: ['#0284C7', '#7C3AED', '#DB2777', '#D97706', '#059669', '#DC2626', '#0D9488'],
};

export function getSenderColor(userId: string): string {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }
  return Colors.senderColors[hash % Colors.senderColors.length];
}
