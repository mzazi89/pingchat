import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Message, User } from '../types/chat';
import { Colors, getSenderColor } from '../theme/colors';
import { formatMessageTime } from '../utils/time';

interface MessageBubbleProps {
  message: Message;
  isMine: boolean;
  isGroup: boolean;
  sender?: User;
  replyTo?: Message;
  replySenderName?: string;
  totalMembers: number;
  currentUserId: string;
  isHighlighted?: boolean;
  onLongPress: (message: Message) => void;
  onPressReaction: (messageId: string, emoji: string) => void;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  isMine,
  isGroup,
  sender,
  replyTo,
  replySenderName,
  totalMembers,
  currentUserId,
  isHighlighted = false,
  onLongPress,
  onPressReaction,
}) => {
  const othersCount = Math.max(1, totalMembers - 1);
  const deliveredOthers = message.deliveredTo.filter((id) => id !== message.senderId).length;
  const readOthers = message.readBy.filter((id) => id !== message.senderId).length;

  let tickName: 'time-outline' | 'checkmark' | 'checkmark-done' = 'checkmark';
  let tickColor = Colors.tickSent;
  if (message.pending) {
    tickName = 'time-outline';
  } else if (readOthers >= othersCount) {
    tickName = 'checkmark-done';
    tickColor = Colors.tickRead;
  } else if (deliveredOthers > 0) {
    tickName = 'checkmark-done';
    tickColor = Colors.tickDelivered;
  }

  const reactionEntries = Object.entries(message.reactions || {}).filter(
    ([, userIds]) => userIds && userIds.length > 0
  );

  return (
    <View style={[styles.wrapper, isMine ? styles.alignEnd : styles.alignStart]}>
      <TouchableOpacity
        activeOpacity={0.85}
        delayLongPress={220}
        onLongPress={() => onLongPress(message)}
        style={[
          styles.bubble,
          isMine ? styles.outgoing : styles.incoming,
          isHighlighted && styles.highlighted,
        ]}
      >
        {isGroup && !isMine && sender && (
          <Text style={[styles.senderName, { color: getSenderColor(sender.id) }]}>
            {sender.name}
          </Text>
        )}

        {replyTo && (
          <View
            style={[
              styles.quoteBox,
              isMine ? styles.quoteOutgoing : styles.quoteIncoming,
            ]}
          >
            <View
              style={[
                styles.quoteStripe,
                { backgroundColor: isMine ? Colors.primary : getSenderColor(replyTo.senderId) },
              ]}
            />
            <View style={styles.quoteContent}>
              <Text
                style={[
                  styles.quoteSender,
                  { color: isMine ? Colors.primary : getSenderColor(replyTo.senderId) },
                ]}
                numberOfLines={1}
              >
                {replySenderName || 'Message'}
              </Text>
              <Text style={styles.quoteText} numberOfLines={2}>
                {replyTo.text}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.bodyRow}>
          <Text style={styles.messageText}>{message.text}</Text>
          <View style={styles.meta}>
            <Text style={styles.time}>{formatMessageTime(message.createdAt)}</Text>
            {isMine && (
              <Ionicons
                name={tickName}
                size={15}
                color={tickColor}
                style={{ marginLeft: 3 }}
              />
            )}
          </View>
        </View>
      </TouchableOpacity>

      {reactionEntries.length > 0 && (
        <View style={[styles.reactionsRow, isMine ? styles.alignEnd : styles.alignStart]}>
          {reactionEntries.map(([emoji, userIds]) => {
            const mine = userIds.includes(currentUserId);
            return (
              <TouchableOpacity
                key={emoji}
                style={[styles.reactionPill, mine && styles.reactionPillMine]}
                onPress={() => onPressReaction(message.id, emoji)}
              >
                <Text style={styles.reactionEmoji}>{emoji}</Text>
                {userIds.length > 1 && (
                  <Text style={styles.reactionCount}>{userIds.length}</Text>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    marginVertical: 2.5,
    paddingHorizontal: 10,
  },
  alignEnd: {
    alignItems: 'flex-end',
  },
  alignStart: {
    alignItems: 'flex-start',
  },
  bubble: {
    maxWidth: '82%',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 1.5,
    elevation: 1,
  },
  outgoing: {
    backgroundColor: Colors.outgoingBubble,
    borderTopRightRadius: 3,
  },
  incoming: {
    backgroundColor: Colors.incomingBubble,
    borderTopLeftRadius: 3,
  },
  highlighted: {
    borderWidth: 1.5,
    borderColor: Colors.accent,
  },
  senderName: {
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 2,
  },
  quoteBox: {
    flexDirection: 'row',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 5,
  },
  quoteOutgoing: {
    backgroundColor: Colors.quoteBgOutgoing,
  },
  quoteIncoming: {
    backgroundColor: Colors.quoteBgIncoming,
  },
  quoteStripe: {
    width: 4,
  },
  quoteContent: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    flexShrink: 1,
  },
  quoteSender: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 1,
  },
  quoteText: {
    fontSize: 12.5,
    color: Colors.textSecondary,
  },
  bodyRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
  },
  messageText: {
    fontSize: 15.5,
    lineHeight: 20.5,
    color: Colors.textPrimary,
    marginRight: 8,
    flexShrink: 1,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    marginLeft: 'auto',
  },
  time: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  reactionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: -6,
    marginHorizontal: 8,
    gap: 4,
  },
  reactionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: Colors.divider,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 1,
    elevation: 1,
  },
  reactionPillMine: {
    backgroundColor: Colors.chipActiveBg,
    borderColor: Colors.accent,
  },
  reactionEmoji: {
    fontSize: 13,
  },
  reactionCount: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginLeft: 3,
  },
});
