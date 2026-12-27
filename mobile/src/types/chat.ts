export interface User {
  id: string;
  name: string;
  phone: string;
  about: string;
  avatarColor: string;
  lastSeen: string;
  createdAt?: string;
  isOnline?: boolean;
}

export interface Message {
  id: string;
  chatId: string;
  senderId: string;
  text: string;
  replyToId: string | null;
  createdAt: string;
  deliveredTo: string[];
  readBy: string[];
  reactions: Record<string, string[]>;
  clientTempId?: string | null;
  pending?: boolean;
}

export interface Chat {
  id: string;
  type: 'direct' | 'group';
  name: string | null;
  description: string;
  avatarColor: string | null;
  members: string[];
  admins: string[];
  mutedBy: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  displayName: string;
  displayColor: string;
  peerUser: User | null;
  participants: User[];
  lastMessage: Message | null;
  unreadCount: number;
  isMuted: boolean;
}

export interface SearchMessageResult extends Message {
  senderName: string;
  chatName: string;
}

export type RootStackParamList = {
  Login: undefined;
  ChatsList: undefined;
  ChatRoom: { chatId: string; highlightMessageId?: string };
  NewChat: undefined;
  ChatInfo: { chatId: string };
};
