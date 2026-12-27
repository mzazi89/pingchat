import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Chat } from '../types/chat';
import { Colors } from '../theme/colors';
import { formatChatListTime } from '../utils/time';
import { Avatar } from './Avatar';

interface ChatListItemProps {
  chat: Chat;
  currentUserId: string;
  typingNames: string[];
  onPress: () => void;
}

export const ChatListItem: React.FC<ChatListItemProps> = ({
  chat,
  currentUserId,
  typingNames,
  onPress,
}) => {
  const lastMsg = chat.lastMessage;
  const isOutgoing = lastMsg?.senderId === currentUserId;
  const isGroup = chat.type === 'group';

  const othersCount = Math.max(1, chat.members.length - 1);
  const deliveredOthers = lastMsg
    ? lastMsg.deliveredTo.filter((id) => id !== currentUserId).length
    : 0;
  const readOthers = lastMsg
    ? lastMsg.readBy.filter((id) => id !== currentUserId).length
    : 0;

  let tickName: 'time-outline' | 'checkmark' | 'checkmark-done' = 'checkmark';
  let tickColor = Colors.tickSent;
  if (lastMsg?.pending) {
    tickName = 'time-outline';
  } else if (readOthers >= othersCount) {
    tickName = 'checkmark-done';
    tickColor = Colors.tickRead;
  } else if (deliveredOthers > 0) {
    tickName = 'checkmark-done';
    tickColor = Colors.tickDelivered;
  }

  let previewPrefix = '';
  if (isGroup && lastMsg && !isOutgoing) {
    const sender = chat.participants.find((p) => p.id === lastMsg.senderId);
    previewPrefix = sender ? `${sender.name.split(' ')[0]}: ` : '';
  }

  const isTyping = typingNames.length > 0;
  const typingLabel =
    typingNames.length === 1
      ? isGroup
        ? `${typingNames[0].split(' ')[0]} is typing...`
        : 'typing...'
      : `${typingNames.length} people typing...`;

  return (
    <TouchableOpacity style={styles.row} activeOpacity={0.7} onPress={onPress}>
      <Avatar
        name={chat.displayName}
        color={chat.displayColor}
        isGroup={isGroup}
        isOnline={!isGroup && Boolean(chat.peerUser?.isOnline)}
      />

      <View style={styles.content}>
        <View style={styles.topLine}>
          <Text style={styles.name} numberOfLines={1}>
            {chat.displayName}
          </Text>
          {lastMsg && (
            <Text
              style={[
                styles.time,
                chat.unreadCount > 0 && { color: Colors.accent, fontWeight: '600' },
              ]}
            >
              {formatChatListTime(lastMsg.createdAt)}
            </Text>
          )}
        </View>

        <View style={styles.bottomLine}>
          <View style={styles.previewRow}>
            {!isTyping && isOutgoing && lastMsg && (
              <Ionicons
                name={tickName}
                size={16}
                color={tickColor}
                style={{ marginRight: 4 }}
              />
            )}
            <Text
              style={[
                styles.preview,
                isTyping && { color: Colors.accent, fontWeight: '600' },
              ]}
              numberOfLines={1}
            >
              {isTyping
                ? typingLabel
                : lastMsg
                ? `${previewPrefix}${lastMsg.text}`
                : isGroup
                ? 'Group created'
                : 'Tap to start chatting'}
            </Text>
          </View>

          <View style={styles.metaRight}>
            {chat.isMuted && (
              <Ionicons
                name="volume-mute"
                size={16}
                color={Colors.textTertiary}
                style={{ marginRight: chat.unreadCount > 0 ? 6 : 0 }}
              />
            )}
            {chat.unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {chat.unreadCount > 99 ? '99+' : chat.unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    marginLeft: 14,
    paddingBottom: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  name: {
    flex: 1,
    fontSize: 16.5,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginRight: 8,
  },
  time: {
    fontSize: 12,
    color: Colors.textSecondary,
  },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 8,
  },
  preview: {
    flex: 1,
    fontSize: 14,
    color: Colors.textSecondary,
  },
  metaRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badge: {
    minWidth: 21,
    height: 21,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: Colors.badgeBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    color: Colors.badgeText,
    fontSize: 11.5,
    fontWeight: '700',
  },
});
