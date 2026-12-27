import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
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
import { ChatListItem } from '../components/ChatListItem';
import { RootStackParamList, SearchMessageResult } from '../types/chat';
import { formatChatListTime } from '../utils/time';

type Props = NativeStackScreenProps<RootStackParamList, 'ChatsList'>;
type FilterKey = 'all' | 'unread' | 'groups';

export const ChatsListScreen: React.FC<Props> = ({ navigation }) => {
  const {
    currentUser,
    chats,
    typingByChat,
    isConnected,
    refreshChats,
    searchMessages,
    signOut,
  } = useChat();

  const [filter, setFilter] = useState<FilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [messageHits, setMessageHits] = useState<SearchMessageResult[]>([]);
  const [searchingMessages, setSearchingMessages] = useState(false);

  const trimmedQuery = searchQuery.trim();

  // Debounced server-side message search
  useEffect(() => {
    if (trimmedQuery.length < 2) {
      setMessageHits([]);
      setSearchingMessages(false);
      return;
    }
    setSearchingMessages(true);
    const timer = setTimeout(async () => {
      try {
        const hits = await searchMessages(trimmedQuery);
        setMessageHits(hits);
      } catch {
        setMessageHits([]);
      } finally {
        setSearchingMessages(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [trimmedQuery, searchMessages]);

  const filteredChats = useMemo(() => {
    let list = chats;
    if (filter === 'unread') list = list.filter((c) => c.unreadCount > 0);
    if (filter === 'groups') list = list.filter((c) => c.type === 'group');
    if (trimmedQuery) {
      const q = trimmedQuery.toLowerCase();
      list = list.filter(
        (c) =>
          c.displayName.toLowerCase().includes(q) ||
          (c.lastMessage?.text || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [chats, filter, trimmedQuery]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await refreshChats();
    } finally {
      setRefreshing(false);
    }
  };

  if (!currentUser) return null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>PingChat</Text>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                { backgroundColor: isConnected ? Colors.online : '#FBBF24' },
              ]}
            />
            <Text style={styles.statusLabel}>
              {isConnected ? currentUser.name : 'Connecting...'}
            </Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => navigation.navigate('NewChat')}
          >
            <Ionicons name="create-outline" size={23} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconBtn} onPress={signOut}>
            <Ionicons name="log-out-outline" size={23} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search bar */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={Colors.textSecondary} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search chats or messages..."
            placeholderTextColor={Colors.textSecondary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter chips */}
        {!trimmedQuery && (
          <View style={styles.chipsRow}>
            {(
              [
                ['all', 'All'],
                ['unread', 'Unread'],
                ['groups', 'Groups'],
              ] as [FilterKey, string][]
            ).map(([key, label]) => {
              const active = filter === key;
              return (
                <TouchableOpacity
                  key={key}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setFilter(key)}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* Chat list + message search hits */}
      <FlatList
        data={filteredChats}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={Colors.primary}
          />
        }
        renderItem={({ item }) => (
          <ChatListItem
            chat={item}
            currentUserId={currentUser.id}
            typingNames={(typingByChat[item.id] || []).map((t) => t.userName)}
            onPress={() => navigation.navigate('ChatRoom', { chatId: item.id })}
          />
        )}
        ListEmptyComponent={
          !trimmedQuery ? (
            <View style={styles.empty}>
              <Ionicons name="chatbubbles-outline" size={44} color={Colors.textTertiary} />
              <Text style={styles.emptyTitle}>No chats here yet</Text>
              <Text style={styles.emptySub}>
                Tap the green button below to start a 1-on-1 or group chat.
              </Text>
            </View>
          ) : null
        }
        ListFooterComponent={
          trimmedQuery.length >= 2 ? (
            <View style={styles.hitsSection}>
              <Text style={styles.hitsHeader}>MESSAGES</Text>
              {searchingMessages ? (
                <ActivityIndicator color={Colors.primary} style={{ marginVertical: 14 }} />
              ) : messageHits.length === 0 ? (
                <Text style={styles.noHits}>No matching messages found.</Text>
              ) : (
                messageHits.map((hit) => (
                  <TouchableOpacity
                    key={hit.id}
                    style={styles.hitRow}
                    onPress={() =>
                      navigation.navigate('ChatRoom', {
                        chatId: hit.chatId,
                        highlightMessageId: hit.id,
                      })
                    }
                  >
                    <View style={styles.hitTop}>
                      <Text style={styles.hitChatName}>{hit.chatName}</Text>
                      <Text style={styles.hitTime}>
                        {formatChatListTime(hit.createdAt)}
                      </Text>
                    </View>
                    <Text style={styles.hitText} numberOfLines={2}>
                      {hit.senderName}: {hit.text}
                    </Text>
                  </TouchableOpacity>
                ))
              )}
            </View>
          ) : null
        }
      />

      {/* Floating New Chat button */}
      <TouchableOpacity
        style={styles.fab}
        activeOpacity={0.85}
        onPress={() => navigation.navigate('NewChat')}
      >
        <Ionicons name="chatbubble" size={24} color="#FFFFFF" />
      </TouchableOpacity>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 6,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusLabel: {
    color: '#E7FCE3',
    fontSize: 12,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBtn: {
    padding: 6,
  },
  searchWrap: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: Colors.background,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 22,
    paddingHorizontal: 14,
    height: 40,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  chip: {
    backgroundColor: Colors.chipBg,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  chipActive: {
    backgroundColor: Colors.chipActiveBg,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  chipTextActive: {
    color: Colors.chipActiveText,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: 70,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13.5,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
  },
  hitsSection: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 80,
  },
  hitsHeader: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.primary,
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  noHits: {
    fontSize: 13.5,
    color: Colors.textSecondary,
    paddingVertical: 8,
  },
  hitRow: {
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  hitTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  hitChatName: {
    fontSize: 14.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  hitTime: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  hitText: {
    fontSize: 13.5,
    color: Colors.textSecondary,
  },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 24,
    width: 58,
    height: 58,
    borderRadius: 16,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
});
