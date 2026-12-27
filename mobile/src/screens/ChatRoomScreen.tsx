import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useChat } from '../context/ChatContext';
import { Colors } from '../theme/colors';
import { QUICK_REACTIONS } from '../config';
import { Message, RootStackParamList, User } from '../types/chat';
import { Avatar } from '../components/Avatar';
import { MessageBubble } from '../components/MessageBubble';
import { EmojiPickerModal } from '../components/EmojiPickerModal';
import { formatDateDivider, formatLastSeen } from '../utils/time';

type Props = NativeStackScreenProps<RootStackParamList, 'ChatRoom'>;

type ListRow =
  | { kind: 'date'; id: string; label: string }
  | { kind: 'message'; id: string; message: Message };

export const ChatRoomScreen: React.FC<Props> = ({ navigation, route }) => {
  const { chatId, highlightMessageId } = route.params;
  const {
    currentUser,
    chats,
    messagesByChat,
    typingByChat,
    setActiveChatId,
    loadMessages,
    sendMessage,
    emitTyping,
    markChatRead,
    toggleReaction,
  } = useChat();

  const chat = chats.find((c) => c.id === chatId);
  const messages = messagesByChat[chatId] || [];
  const typingList = typingByChat[chatId] || [];

  const [loading, setLoading] = useState(messages.length === 0);
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [actionTarget, setActionTarget] = useState<Message | null>(null);

  const [searchOpen, setSearchOpen] = useState(false);
  const [inChatQuery, setInChatQuery] = useState('');

  const listRef = useRef<FlatList<ListRow>>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Mark active chat & load messages
  useEffect(() => {
    setActiveChatId(chatId);
    markChatRead(chatId);
    loadMessages(chatId)
      .catch(() => {})
      .finally(() => setLoading(false));

    return () => {
      emitTyping(chatId, false);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      setActiveChatId(null);
    };
  }, [chatId, setActiveChatId, loadMessages, markChatRead, emitTyping]);

  // Build rows with date dividers
  const rows = useMemo<ListRow[]>(() => {
    const q = inChatQuery.trim().toLowerCase();
    const visible = q ? messages.filter((m) => m.text.toLowerCase().includes(q)) : messages;
    const output: ListRow[] = [];
    let lastDateKey = '';

    for (const msg of visible) {
      const dateKey = new Date(msg.createdAt).toDateString();
      if (dateKey !== lastDateKey) {
        output.push({
          kind: 'date',
          id: `date_${dateKey}`,
          label: formatDateDivider(msg.createdAt),
        });
        lastDateKey = dateKey;
      }
      output.push({ kind: 'message', id: msg.id, message: msg });
    }
    return output;
  }, [messages, inChatQuery]);

  // Map participants & messages for fast lookup
  const participantMap = useMemo(() => {
    const map = new Map<string, User>();
    chat?.participants.forEach((p) => map.set(p.id, p));
    return map;
  }, [chat]);

  const messageMap = useMemo(() => {
    const map = new Map<string, Message>();
    messages.forEach((m) => map.set(m.id, m));
    return map;
  }, [messages]);

  // Auto-scroll when new messages arrive
  useEffect(() => {
    if (!inChatQuery.trim() && rows.length > 0 && !highlightMessageId) {
      const timer = setTimeout(() => {
        listRef.current?.scrollToEnd({ animated: true });
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [messages.length, inChatQuery, highlightMessageId, rows.length]);

  const handleChangeText = (text: string) => {
    setDraft(text);
    emitTyping(chatId, text.trim().length > 0);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      emitTyping(chatId, false);
    }, 2200);
  };

  const handleSend = async () => {
    const text = draft.trim();
    if (!text) return;
    setDraft('');
    const replyId = replyTo?.id || null;
    setReplyTo(null);
    await sendMessage(chatId, text, replyId);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
  };

  if (!currentUser || !chat) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.center}>
          <Text style={styles.emptyText}>Chat not found.</Text>
        </View>
      </SafeAreaView>
    );
  }

  const isGroup = chat.type === 'group';
  let subtitle = '';
  if (typingList.length > 0) {
    subtitle = isGroup
      ? `${typingList.map((t) => t.userName.split(' ')[0]).join(', ')} typing...`
      : 'typing...';
  } else if (isGroup) {
    subtitle = chat.participants.map((p) => p.name.split(' ')[0]).join(', ');
  } else if (chat.peerUser?.isOnline) {
    subtitle = 'online';
  } else {
    subtitle = formatLastSeen(chat.peerUser?.lastSeen);
  }

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      {/* Top Chat Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerInfo}
          activeOpacity={0.8}
          onPress={() => navigation.navigate('ChatInfo', { chatId: chat.id })}
        >
          <Avatar
            name={chat.displayName}
            color={chat.displayColor}
            size={38}
            isGroup={isGroup}
            isOnline={!isGroup && Boolean(chat.peerUser?.isOnline)}
          />
          <View style={styles.headerText}>
            <Text style={styles.headerName} numberOfLines={1}>
              {chat.displayName}
            </Text>
            <Text
              style={[
                styles.headerSubtitle,
                typingList.length > 0 && { color: '#A7F3D0', fontWeight: '600' },
              ]}
              numberOfLines={1}
            >
              {subtitle}
            </Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.headerIcon}
          onPress={() => {
            setSearchOpen((v) => !v);
            if (searchOpen) setInChatQuery('');
          }}
        >
          <Ionicons name="search" size={21} color="#FFFFFF" />
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.headerIcon}
          onPress={() => navigation.navigate('ChatInfo', { chatId: chat.id })}
        >
          <Ionicons name="information-circle-outline" size={23} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Optional in-chat search bar */}
      {searchOpen && (
        <View style={styles.inChatSearch}>
          <Ionicons name="search" size={17} color={Colors.textSecondary} />
          <TextInput
            style={styles.inChatSearchInput}
            placeholder="Search in this chat..."
            placeholderTextColor={Colors.textSecondary}
            value={inChatQuery}
            onChangeText={setInChatQuery}
            autoFocus
          />
          {inChatQuery.length > 0 && (
            <TouchableOpacity onPress={() => setInChatQuery('')}>
              <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Wallpaper chat area */}
      <KeyboardAvoidingView
        style={styles.chatArea}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 4 : 0}
      >
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator color={Colors.primary} size="large" />
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={rows}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            onContentSizeChange={() => {
              if (!inChatQuery.trim() && !highlightMessageId) {
                listRef.current?.scrollToEnd({ animated: false });
              }
            }}
            renderItem={({ item }) => {
              if (item.kind === 'date') {
                return (
                  <View style={styles.datePillWrap}>
                    <View style={styles.datePill}>
                      <Text style={styles.datePillText}>{item.label}</Text>
                    </View>
                  </View>
                );
              }
              const msg = item.message;
              const replyMsg = msg.replyToId ? messageMap.get(msg.replyToId) : undefined;
              const replySender = replyMsg
                ? participantMap.get(replyMsg.senderId)?.name
                : undefined;

              return (
                <MessageBubble
                  message={msg}
                  isMine={msg.senderId === currentUser.id}
                  isGroup={isGroup}
                  sender={participantMap.get(msg.senderId)}
                  replyTo={replyMsg}
                  replySenderName={replySender}
                  totalMembers={chat.members.length}
                  currentUserId={currentUser.id}
                  isHighlighted={highlightMessageId === msg.id}
                  onLongPress={(m) => setActionTarget(m)}
                  onPressReaction={(mId, emoji) => toggleReaction(mId, emoji)}
                />
              );
            }}
            ListEmptyComponent={
              <View style={styles.emptyNotice}>
                <Text style={styles.emptyNoticeText}>
                  {inChatQuery
                    ? 'No messages match your search.'
                    : 'Messages are synced in real time with Socket.io. Say hi!'}
                </Text>
              </View>
            }
          />
        )}

        {/* Reply preview bar */}
        {replyTo && (
          <View style={styles.replyBar}>
            <View style={styles.replyStripe} />
            <View style={styles.replyContent}>
              <Text style={styles.replyTitle}>
                Replying to{' '}
                {replyTo.senderId === currentUser.id
                  ? 'yourself'
                  : participantMap.get(replyTo.senderId)?.name || 'contact'}
              </Text>
              <Text style={styles.replyPreview} numberOfLines={1}>
                {replyTo.text}
              </Text>
            </View>
            <TouchableOpacity onPress={() => setReplyTo(null)}>
              <Ionicons name="close" size={20} color={Colors.textSecondary} />
            </TouchableOpacity>
          </View>
        )}

        {/* Composer */}
        <View style={styles.composerRow}>
          <View style={styles.inputPill}>
            <TouchableOpacity
              onPress={() => setEmojiOpen(true)}
              style={styles.emojiBtn}
            >
              <Ionicons name="happy-outline" size={24} color={Colors.textSecondary} />
            </TouchableOpacity>
            <TextInput
              style={styles.textInput}
              placeholder="Message"
              placeholderTextColor={Colors.textSecondary}
              value={draft}
              onChangeText={handleChangeText}
              multiline
              maxLength={2000}
            />
          </View>
          <TouchableOpacity
            style={[
              styles.sendBtn,
              !draft.trim() && { backgroundColor: Colors.primary },
            ]}
            onPress={handleSend}
            disabled={!draft.trim()}
          >
            <Ionicons name="send" size={20} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* Full Emoji Picker */}
      <EmojiPickerModal
        visible={emojiOpen}
        onSelect={(emoji) => setDraft((prev) => prev + emoji)}
        onClose={() => setEmojiOpen(false)}
      />

      {/* Long-press Reaction & Reply Action Sheet */}
      <Modal
        visible={Boolean(actionTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setActionTarget(null)}
      >
        <TouchableOpacity
          style={styles.actionOverlay}
          activeOpacity={1}
          onPress={() => setActionTarget(null)}
        >
          <View style={styles.actionCard}>
            <View style={styles.quickReactions}>
              {QUICK_REACTIONS.map((emoji) => (
                <TouchableOpacity
                  key={emoji}
                  style={styles.quickReactionBtn}
                  onPress={() => {
                    if (actionTarget) toggleReaction(actionTarget.id, emoji);
                    setActionTarget(null);
                  }}
                >
                  <Text style={styles.quickReactionText}>{emoji}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              style={styles.actionItem}
              onPress={() => {
                if (actionTarget) setReplyTo(actionTarget);
                setActionTarget(null);
              }}
            >
              <Ionicons name="arrow-undo-outline" size={20} color={Colors.textPrimary} />
              <Text style={styles.actionItemText}>Reply to message</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.primary,
  },
  header: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 9,
  },
  backBtn: {
    padding: 4,
    marginRight: 2,
  },
  headerInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: {
    flex: 1,
    marginLeft: 10,
  },
  headerName: {
    color: '#FFFFFF',
    fontSize: 16.5,
    fontWeight: '700',
  },
  headerSubtitle: {
    color: '#E2F5F0',
    fontSize: 12,
    marginTop: 1,
  },
  headerIcon: {
    padding: 7,
  },
  inChatSearch: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  inChatSearchInput: {
    flex: 1,
    fontSize: 14.5,
    color: Colors.textPrimary,
  },
  chatArea: {
    flex: 1,
    backgroundColor: Colors.chatWallpaper,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: Colors.textSecondary,
    fontSize: 15,
  },
  listContent: {
    paddingVertical: 10,
  },
  datePillWrap: {
    alignItems: 'center',
    marginVertical: 8,
  },
  datePill: {
    backgroundColor: Colors.datePill,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 1,
    elevation: 1,
  },
  datePillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  emptyNotice: {
    alignItems: 'center',
    padding: 28,
  },
  emptyNoticeText: {
    backgroundColor: '#FEF3C7',
    color: '#78350F',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    fontSize: 12.5,
    textAlign: 'center',
  },
  replyBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    marginHorizontal: 8,
    marginBottom: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    gap: 8,
  },
  replyStripe: {
    width: 4,
    alignSelf: 'stretch',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  replyContent: {
    flex: 1,
  },
  replyTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
  },
  replyPreview: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingTop: 6,
    paddingBottom: 8,
    gap: 7,
  },
  inputPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    backgroundColor: Colors.composerBg,
    borderRadius: 24,
    paddingHorizontal: 8,
    paddingVertical: 5,
    minHeight: 46,
    maxHeight: 120,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  emojiBtn: {
    padding: 5,
    marginRight: 2,
  },
  textInput: {
    flex: 1,
    fontSize: 15.5,
    color: Colors.textPrimary,
    paddingVertical: Platform.OS === 'ios' ? 7 : 5,
    paddingRight: 8,
    maxHeight: 100,
  },
  sendBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 3,
    elevation: 3,
  },
  actionOverlay: {
    flex: 1,
    backgroundColor: Colors.modalOverlay,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  actionCard: {
    width: '100%',
    backgroundColor: Colors.background,
    borderRadius: 16,
    padding: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  quickReactions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
    marginBottom: 4,
  },
  quickReactionBtn: {
    padding: 6,
  },
  quickReactionText: {
    fontSize: 26,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    gap: 12,
  },
  actionItemText: {
    fontSize: 15.5,
    color: Colors.textPrimary,
    fontWeight: '500',
  },
});
