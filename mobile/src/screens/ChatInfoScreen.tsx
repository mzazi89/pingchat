import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { useChat } from '../context/ChatContext';
import { Colors } from '../theme/colors';
import { Avatar } from '../components/Avatar';
import { RootStackParamList } from '../types/chat';
import { formatLastSeen } from '../utils/time';

type Props = NativeStackScreenProps<RootStackParamList, 'ChatInfo'>;

export const ChatInfoScreen: React.FC<Props> = ({ navigation, route }) => {
  const { chatId } = route.params;
  const { chats, messagesByChat, currentUser, toggleMuteChat } = useChat();
  const chat = chats.find((c) => c.id === chatId);
  const messageCount = (messagesByChat[chatId] || []).length;

  if (!chat) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.missing}>Chat not found.</Text>
      </SafeAreaView>
    );
  }

  const isGroup = chat.type === 'group';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {isGroup ? 'Group info' : 'Contact info'}
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.profileCard}>
          <Avatar
            name={chat.displayName}
            color={chat.displayColor}
            size={92}
            isGroup={isGroup}
            isOnline={!isGroup && Boolean(chat.peerUser?.isOnline)}
          />
          <Text style={styles.name}>{chat.displayName}</Text>
          {isGroup ? (
            <Text style={styles.meta}>
              Group · {chat.participants.length} participants
            </Text>
          ) : (
            <Text style={styles.meta}>
              {chat.peerUser?.phone || ''}{' '}
              {chat.peerUser?.isOnline
                ? '· online'
                : `· ${formatLastSeen(chat.peerUser?.lastSeen)}`}
            </Text>
          )}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionLabel}>
            {isGroup ? 'Description' : 'About'}
          </Text>
          <Text style={styles.aboutText}>
            {isGroup
              ? chat.description || 'No group description added yet.'
              : chat.peerUser?.about || 'Hey there! I am using PingChat.'}
          </Text>
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons
                name={chat.isMuted ? 'notifications-off-outline' : 'notifications-outline'}
                size={22}
                color={Colors.textSecondary}
              />
              <Text style={styles.settingLabel}>Mute notifications</Text>
            </View>
            <Switch
              value={chat.isMuted}
              onValueChange={() => toggleMuteChat(chat.id)}
              trackColor={{ false: '#CBD5E1', true: '#99F6E4' }}
              thumbColor={chat.isMuted ? Colors.primary : '#FFFFFF'}
            />
          </View>
          <View style={styles.divider} />
          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Ionicons name="chatbubble-outline" size={20} color={Colors.textSecondary} />
              <Text style={styles.settingLabel}>Loaded messages</Text>
            </View>
            <Text style={styles.countValue}>{messageCount}</Text>
          </View>
        </View>

        {isGroup && (
          <View style={styles.sectionCard}>
            <Text style={styles.sectionLabel}>
              {chat.participants.length} Participants
            </Text>
            {chat.participants.map((member) => {
              const isAdmin = chat.admins.includes(member.id);
              const isYou = member.id === currentUser?.id;
              return (
                <View key={member.id} style={styles.memberRow}>
                  <Avatar
                    name={member.name}
                    color={member.avatarColor}
                    size={40}
                    isOnline={Boolean(member.isOnline)}
                  />
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>
                      {isYou ? `${member.name} (You)` : member.name}
                    </Text>
                    <Text style={styles.memberAbout} numberOfLines={1}>
                      {member.isOnline ? 'online' : member.about || member.phone}
                    </Text>
                  </View>
                  {isAdmin && (
                    <View style={styles.adminPill}>
                      <Text style={styles.adminText}>Admin</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  missing: {
    padding: 20,
    color: Colors.textSecondary,
  },
  header: {
    backgroundColor: Colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 12,
    gap: 10,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '700',
  },
  scroll: {
    paddingBottom: 32,
  },
  profileCard: {
    backgroundColor: Colors.background,
    alignItems: 'center',
    paddingVertical: 26,
    paddingHorizontal: 20,
    marginBottom: 10,
  },
  name: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 14,
  },
  meta: {
    fontSize: 13.5,
    color: Colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
  },
  sectionCard: {
    backgroundColor: Colors.background,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 10,
  },
  sectionLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Colors.primary,
    marginBottom: 8,
  },
  aboutText: {
    fontSize: 15,
    color: Colors.textPrimary,
    lineHeight: 21,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingLabel: {
    fontSize: 15.5,
    color: Colors.textPrimary,
  },
  countValue: {
    fontSize: 14.5,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: Colors.divider,
    marginVertical: 8,
  },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.divider,
  },
  memberInfo: {
    flex: 1,
    marginLeft: 12,
  },
  memberName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  memberAbout: {
    fontSize: 12.5,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  adminPill: {
    backgroundColor: Colors.chipActiveBg,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  adminText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: Colors.primary,
  },
});
