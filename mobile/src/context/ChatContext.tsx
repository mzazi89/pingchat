import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_SERVER_URL } from '../config';
import { ApiClient } from '../services/api';
import { connectSocket, disconnectSocket, getSocket } from '../services/socket';
import { Chat, Message, SearchMessageResult, User } from '../types/chat';

const STORAGE_SERVER_URL = '@pingchat/server_url';
const STORAGE_USER_ID = '@pingchat/user_id';

interface TypingInfo {
  userId: string;
  userName: string;
}

interface ChatContextValue {
  serverUrl: string;
  setServerUrl: (url: string) => Promise<void>;
  api: ApiClient;
  currentUser: User | null;
  users: User[];
  chats: Chat[];
  messagesByChat: Record<string, Message[]>;
  onlineUserIds: Set<string>;
  typingByChat: Record<string, TypingInfo[]>;
  isConnected: boolean;
  isLoadingAuth: boolean;
  activeChatId: string | null;
  setActiveChatId: (chatId: string | null) => void;
  refreshUsers: () => Promise<User[]>;
  refreshChats: () => Promise<void>;
  signInExisting: (userId: string) => Promise<void>;
  signInOrCreate: (name: string, phone: string, about?: string) => Promise<void>;
  signOut: () => Promise<void>;
  loadMessages: (chatId: string) => Promise<void>;
  sendMessage: (chatId: string, text: string, replyToId?: string | null) => Promise<void>;
  emitTyping: (chatId: string, isTyping: boolean) => void;
  markChatRead: (chatId: string) => void;
  toggleReaction: (messageId: string, emoji: string) => void;
  createDirectChat: (peerId: string) => Promise<Chat>;
  createGroupChat: (name: string, memberIds: string[], description?: string) => Promise<Chat>;
  toggleMuteChat: (chatId: string) => Promise<void>;
  searchMessages: (query: string, chatId?: string) => Promise<SearchMessageResult[]>;
}

const ChatContext = createContext<ChatContextValue | undefined>(undefined);

function sortChats(list: Chat[]): Chat[] {
  return [...list].sort((a, b) => {
    const tA = a.lastMessage ? a.lastMessage.createdAt : a.updatedAt;
    const tB = b.lastMessage ? b.lastMessage.createdAt : b.updatedAt;
    return new Date(tB).getTime() - new Date(tA).getTime();
  });
}

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [serverUrl, setServerUrlState] = useState<string>(DEFAULT_SERVER_URL);
  const apiRef = useRef<ApiClient>(new ApiClient(DEFAULT_SERVER_URL));

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [chats, setChats] = useState<Chat[]>([]);
  const [messagesByChat, setMessagesByChat] = useState<Record<string, Message[]>>({});
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [typingByChat, setTypingByChat] = useState<Record<string, TypingInfo[]>>({});
  const [isConnected, setIsConnected] = useState<boolean>(false);
  const [isLoadingAuth, setIsLoadingAuth] = useState<boolean>(true);
  const [activeChatId, setActiveChatId] = useState<string | null>(null);

  const activeChatIdRef = useRef<string | null>(null);
  const currentUserRef = useRef<User | null>(null);
  activeChatIdRef.current = activeChatId;
  currentUserRef.current = currentUser;

  const setServerUrl = useCallback(async (url: string) => {
    const normalized = url.trim().replace(/\/+$/, '') || DEFAULT_SERVER_URL;
    apiRef.current.setBaseUrl(normalized);
    setServerUrlState(normalized);
    await AsyncStorage.setItem(STORAGE_SERVER_URL, normalized);
  }, []);

  const refreshUsers = useCallback(async () => {
    const { users: fetched } = await apiRef.current.getUsers();
    setUsers(fetched);
    setOnlineUserIds(new Set(fetched.filter((u) => u.isOnline).map((u) => u.id)));
    return fetched;
  }, []);

  const refreshChats = useCallback(async () => {
    const user = currentUserRef.current;
    if (!user) return;
    const { chats: fetched } = await apiRef.current.getChats(user.id);
    setChats(sortChats(fetched));
  }, []);

  const markChatRead = useCallback((chatId: string) => {
    const user = currentUserRef.current;
    if (!user) return;
    const socket = getSocket();
    if (socket && socket.connected) {
      socket.emit('messages:read', { chatId });
    }
    setChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, unreadCount: 0 } : c))
    );
    setMessagesByChat((prev) => {
      const list = prev[chatId];
      if (!list) return prev;
      return {
        ...prev,
        [chatId]: list.map((m) =>
          m.senderId !== user.id && !m.readBy.includes(user.id)
            ? {
                ...m,
                deliveredTo: Array.from(new Set([...m.deliveredTo, user.id])),
                readBy: Array.from(new Set([...m.readBy, user.id])),
              }
            : m
        ),
      };
    });
  }, []);

  const attachSocket = useCallback(
    (url: string, user: User) => {
      const socket = connectSocket(url, user.id);

      socket.on('connect', () => {
        setIsConnected(true);
        refreshChats().catch(() => {});
      });

      socket.on('disconnect', () => {
        setIsConnected(false);
      });

      socket.on('presence:snapshot', ({ onlineUserIds: ids }: { onlineUserIds: string[] }) => {
        const nextSet = new Set(ids);
        setOnlineUserIds(nextSet);
        setUsers((prev) => prev.map((u) => ({ ...u, isOnline: nextSet.has(u.id) })));
        setChats((prev) =>
          prev.map((c) => ({
            ...c,
            peerUser: c.peerUser ? { ...c.peerUser, isOnline: nextSet.has(c.peerUser.id) } : null,
            participants: c.participants.map((p) => ({ ...p, isOnline: nextSet.has(p.id) })),
          }))
        );
      });

      socket.on(
        'presence:update',
        ({ userId, isOnline, lastSeen }: { userId: string; isOnline: boolean; lastSeen: string }) => {
          setOnlineUserIds((prev) => {
            const next = new Set(prev);
            if (isOnline) next.add(userId);
            else next.delete(userId);
            return next;
          });
          setUsers((prev) =>
            prev.map((u) => (u.id === userId ? { ...u, isOnline, lastSeen } : u))
          );
          setChats((prev) =>
            prev.map((c) => ({
              ...c,
              peerUser:
                c.peerUser && c.peerUser.id === userId
                  ? { ...c.peerUser, isOnline, lastSeen }
                  : c.peerUser,
              participants: c.participants.map((p) =>
                p.id === userId ? { ...p, isOnline, lastSeen } : p
              ),
            }))
          );
        }
      );

      socket.on('user:created', (newUser: User) => {
        setUsers((prev) => {
          if (prev.some((u) => u.id === newUser.id)) return prev;
          return [...prev, newUser];
        });
      });

      socket.on('chat:new', ({ chat }: { chat: Chat }) => {
        socket.emit('chat:join', { chatId: chat.id });
        setChats((prev) => {
          if (prev.some((c) => c.id === chat.id)) return prev;
          return sortChats([chat, ...prev]);
        });
      });

      socket.on('message:new', ({ message, chatId }: { message: Message; chatId: string }) => {
        const viewer = currentUserRef.current;
        if (!viewer) return;

        // Replace optimistic pending message if matching clientTempId, or append if new
        setMessagesByChat((prev) => {
          const current = prev[chatId] || [];
          const existingIdx = current.findIndex(
            (m) =>
              m.id === message.id ||
              (message.clientTempId && m.clientTempId === message.clientTempId)
          );
          let updated: Message[];
          if (existingIdx !== -1) {
            updated = [...current];
            updated[existingIdx] = { ...message, pending: false };
          } else {
            updated = [...current, { ...message, pending: false }];
          }
          return { ...prev, [chatId]: updated };
        });

        const isViewing = activeChatIdRef.current === chatId;
        const isIncoming = message.senderId !== viewer.id;

        setChats((prev) => {
          const exists = prev.some((c) => c.id === chatId);
          if (!exists) {
            refreshChats().catch(() => {});
            return prev;
          }
          return sortChats(
            prev.map((c) => {
              if (c.id !== chatId) return c;
              const nextUnread = isIncoming && !isViewing ? c.unreadCount + 1 : isViewing ? 0 : c.unreadCount;
              return {
                ...c,
                lastMessage: message,
                updatedAt: message.createdAt,
                unreadCount: nextUnread,
              };
            })
          );
        });

        // Clear sender typing indicator upon receiving their message
        setTypingByChat((prev) => {
          const list = prev[chatId];
          if (!list) return prev;
          const filtered = list.filter((t) => t.userId !== message.senderId);
          return { ...prev, [chatId]: filtered };
        });

        // Immediately mark as read if this chat is currently open
        if (isIncoming && isViewing) {
          socket.emit('messages:read', { chatId });
        }
      });

      socket.on(
        'messages:delivered',
        ({ chatId, userId, messageIds }: { chatId: string; userId: string; messageIds: string[] }) => {
          const idSet = new Set(messageIds);
          setMessagesByChat((prev) => {
            const list = prev[chatId];
            if (!list) return prev;
            return {
              ...prev,
              [chatId]: list.map((m) =>
                idSet.has(m.id)
                  ? { ...m, deliveredTo: Array.from(new Set([...m.deliveredTo, userId])) }
                  : m
              ),
            };
          });
          setChats((prev) =>
            prev.map((c) => {
              if (c.id !== chatId || !c.lastMessage || !idSet.has(c.lastMessage.id)) return c;
              return {
                ...c,
                lastMessage: {
                  ...c.lastMessage,
                  deliveredTo: Array.from(new Set([...c.lastMessage.deliveredTo, userId])),
                },
              };
            })
          );
        }
      );

      socket.on(
        'messages:read',
        ({ chatId, userId, messageIds }: { chatId: string; userId: string; messageIds: string[] }) => {
          const idSet = new Set(messageIds);
          setMessagesByChat((prev) => {
            const list = prev[chatId];
            if (!list) return prev;
            return {
              ...prev,
              [chatId]: list.map((m) =>
                idSet.has(m.id)
                  ? {
                      ...m,
                      deliveredTo: Array.from(new Set([...m.deliveredTo, userId])),
                      readBy: Array.from(new Set([...m.readBy, userId])),
                    }
                  : m
              ),
            };
          });
          setChats((prev) =>
            prev.map((c) => {
              if (c.id !== chatId || !c.lastMessage || !idSet.has(c.lastMessage.id)) return c;
              return {
                ...c,
                lastMessage: {
                  ...c.lastMessage,
                  deliveredTo: Array.from(new Set([...c.lastMessage.deliveredTo, userId])),
                  readBy: Array.from(new Set([...c.lastMessage.readBy, userId])),
                },
              };
            })
          );
        }
      );

      socket.on(
        'typing:update',
        ({
          chatId,
          userId,
          userName,
          isTyping,
        }: {
          chatId: string;
          userId: string;
          userName: string;
          isTyping: boolean;
        }) => {
          setTypingByChat((prev) => {
            const existing = prev[chatId] || [];
            if (isTyping) {
              if (existing.some((t) => t.userId === userId)) return prev;
              return { ...prev, [chatId]: [...existing, { userId, userName }] };
            }
            return { ...prev, [chatId]: existing.filter((t) => t.userId !== userId) };
          });
        }
      );

      socket.on(
        'message:reaction',
        ({
          chatId,
          messageId,
          reactions,
        }: {
          chatId: string;
          messageId: string;
          reactions: Record<string, string[]>;
        }) => {
          setMessagesByChat((prev) => {
            const list = prev[chatId];
            if (!list) return prev;
            return {
              ...prev,
              [chatId]: list.map((m) => (m.id === messageId ? { ...m, reactions } : m)),
            };
          });
        }
      );
    },
    [refreshChats]
  );

  // Restore saved server URL and user session on launch
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [savedUrl, savedUserId] = await Promise.all([
          AsyncStorage.getItem(STORAGE_SERVER_URL),
          AsyncStorage.getItem(STORAGE_USER_ID),
        ]);
        const activeUrl = savedUrl || DEFAULT_SERVER_URL;
        apiRef.current.setBaseUrl(activeUrl);
        if (mounted) setServerUrlState(activeUrl);

        if (savedUserId) {
          const { user } = await apiRef.current.login({ userId: savedUserId });
          if (mounted) {
            setCurrentUser(user);
            currentUserRef.current = user;
            const [{ users: uList }, { chats: cList }] = await Promise.all([
              apiRef.current.getUsers(),
              apiRef.current.getChats(user.id),
            ]);
            if (mounted) {
              setUsers(uList);
              setChats(sortChats(cList));
              attachSocket(activeUrl, user);
            }
          }
        }
      } catch {
        // Server unreachable on boot or stale saved user — stay on Login screen
      } finally {
        if (mounted) setIsLoadingAuth(false);
      }
    })();

    return () => {
      mounted = false;
      disconnectSocket();
    };
  }, [attachSocket]);

  const finishSignIn = useCallback(
    async (user: User) => {
      setCurrentUser(user);
      currentUserRef.current = user;
      await AsyncStorage.setItem(STORAGE_USER_ID, user.id);
      const [{ users: uList }, { chats: cList }] = await Promise.all([
        apiRef.current.getUsers(),
        apiRef.current.getChats(user.id),
      ]);
      setUsers(uList);
      setChats(sortChats(cList));
      attachSocket(apiRef.current.getBaseUrl(), user);
    },
    [attachSocket]
  );

  const signInExisting = useCallback(
    async (userId: string) => {
      const { user } = await apiRef.current.login({ userId });
      await finishSignIn(user);
    },
    [finishSignIn]
  );

  const signInOrCreate = useCallback(
    async (name: string, phone: string, about?: string) => {
      const { user } = await apiRef.current.login({ name, phone, about });
      await finishSignIn(user);
    },
    [finishSignIn]
  );

  const signOut = useCallback(async () => {
    disconnectSocket();
    await AsyncStorage.removeItem(STORAGE_USER_ID);
    setCurrentUser(null);
    currentUserRef.current = null;
    setChats([]);
    setMessagesByChat({});
    setTypingByChat({});
    setIsConnected(false);
    setActiveChatId(null);
  }, []);

  const loadMessages = useCallback(async (chatId: string) => {
    const user = currentUserRef.current;
    if (!user) return;
    const { messages } = await apiRef.current.getMessages(chatId, user.id);
    setMessagesByChat((prev) => ({ ...prev, [chatId]: messages }));
  }, []);

  const sendMessage = useCallback(
    async (chatId: string, text: string, replyToId: string | null = null) => {
      const user = currentUserRef.current;
      const trimmed = text.trim();
      if (!user || !trimmed) return;

      const clientTempId = `temp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const optimistic: Message = {
        id: clientTempId,
        clientTempId,
        chatId,
        senderId: user.id,
        text: trimmed,
        replyToId,
        createdAt: new Date().toISOString(),
        deliveredTo: [user.id],
        readBy: [user.id],
        reactions: {},
        pending: true,
      };

      setMessagesByChat((prev) => ({
        ...prev,
        [chatId]: [...(prev[chatId] || []), optimistic],
      }));
      setChats((prev) =>
        sortChats(
          prev.map((c) =>
            c.id === chatId ? { ...c, lastMessage: optimistic, updatedAt: optimistic.createdAt } : c
          )
        )
      );

      const socket = getSocket();
      if (socket && socket.connected) {
        socket.emit('typing:stop', { chatId });
        socket.emit('message:send', { chatId, text: trimmed, replyToId, clientTempId }, (ack?: { ok: boolean; message?: Message }) => {
          if (ack?.ok && ack.message) {
            setMessagesByChat((prev) => ({
              ...prev,
              [chatId]: (prev[chatId] || []).map((m) =>
                m.clientTempId === clientTempId ? { ...ack.message!, pending: false } : m
              ),
            }));
          }
        });
      }
    },
    []
  );

  const emitTyping = useCallback((chatId: string, isTyping: boolean) => {
    const socket = getSocket();
    if (socket && socket.connected) {
      socket.emit(isTyping ? 'typing:start' : 'typing:stop', { chatId });
    }
  }, []);

  const toggleReaction = useCallback((messageId: string, emoji: string) => {
    const socket = getSocket();
    if (socket && socket.connected) {
      socket.emit('message:react', { messageId, emoji });
    }
  }, []);

  const createDirectChat = useCallback(async (peerId: string) => {
    const user = currentUserRef.current;
    if (!user) throw new Error('Not signed in');
    const { chat } = await apiRef.current.createDirectChat(user.id, peerId);
    setChats((prev) => {
      if (prev.some((c) => c.id === chat.id)) return prev;
      return sortChats([chat, ...prev]);
    });
    const socket = getSocket();
    if (socket && socket.connected) socket.emit('chat:join', { chatId: chat.id });
    return chat;
  }, []);

  const createGroupChat = useCallback(
    async (name: string, memberIds: string[], description?: string) => {
      const user = currentUserRef.current;
      if (!user) throw new Error('Not signed in');
      const { chat } = await apiRef.current.createGroupChat({
        creatorId: user.id,
        name,
        description,
        memberIds,
      });
      setChats((prev) => {
        if (prev.some((c) => c.id === chat.id)) return prev;
        return sortChats([chat, ...prev]);
      });
      const socket = getSocket();
      if (socket && socket.connected) socket.emit('chat:join', { chatId: chat.id });
      return chat;
    },
    []
  );

  const toggleMuteChat = useCallback(async (chatId: string) => {
    const user = currentUserRef.current;
    if (!user) return;
    const { isMuted } = await apiRef.current.toggleMute(chatId, user.id);
    setChats((prev) => prev.map((c) => (c.id === chatId ? { ...c, isMuted } : c)));
  }, []);

  const searchMessages = useCallback(async (query: string, chatId?: string) => {
    const user = currentUserRef.current;
    if (!user || !query.trim()) return [];
    const { results } = await apiRef.current.searchMessages(user.id, query.trim(), chatId);
    return results;
  }, []);

  const value = useMemo<ChatContextValue>(
    () => ({
      serverUrl,
      setServerUrl,
      api: apiRef.current,
      currentUser,
      users,
      chats,
      messagesByChat,
      onlineUserIds,
      typingByChat,
      isConnected,
      isLoadingAuth,
      activeChatId,
      setActiveChatId,
      refreshUsers,
      refreshChats,
      signInExisting,
      signInOrCreate,
      signOut,
      loadMessages,
      sendMessage,
      emitTyping,
      markChatRead,
      toggleReaction,
      createDirectChat,
      createGroupChat,
      toggleMuteChat,
      searchMessages,
    }),
    [
      serverUrl,
      setServerUrl,
      currentUser,
      users,
      chats,
      messagesByChat,
      onlineUserIds,
      typingByChat,
      isConnected,
      isLoadingAuth,
      activeChatId,
      refreshUsers,
      refreshChats,
      signInExisting,
      signInOrCreate,
      signOut,
      loadMessages,
      sendMessage,
      emitTyping,
      markChatRead,
      toggleReaction,
      createDirectChat,
      createGroupChat,
      toggleMuteChat,
      searchMessages,
    ]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
};

export function useChat(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error('useChat must be used inside ChatProvider');
  return ctx;
}
