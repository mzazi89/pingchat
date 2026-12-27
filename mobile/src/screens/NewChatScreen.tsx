import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import { Avatar } from '../components/Avatar';
import { RootStackParamList, User } from '../types/chat';

type Props = NativeStackScreenProps<RootStackParamList, 'NewChat'>;

export const NewChatScreen: React.FC<Props> = ({ navigation }) => {
  const { currentUser, users, createDirectChat, createGroupChat } = useChat();
  const [groupMode, setGroupMode] = useState(false);
  const [search, setSearch] = useState('');
  const [groupName, setGroupName] = useState('');
  const [groupDesc, setGroupDesc] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const contacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users
      .filter((u) => u.id !== currentUser?.id)
      .filter(
        (u) =>
          !q ||
          u.name.toLowerCase().includes(q) ||
          u.phone.toLowerCase().includes(q)
      );
  }, [users, currentUser?.id, search]);

  const toggleSelect = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleOpenDirect = async (user: User) => {
    setCreating(true);
    try {
      const chat = await createDirectChat(user.id);
      navigation.replace('ChatRoom', { chatId: chat.id });
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not start chat');
    } finally {
      setCreating(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim()) {
      Alert.alert('Group name required', 'Please enter a name for your new group.');
      return;
    }
    if (selectedIds.length === 0) {
      Alert.alert('Select members', 'Choose at least one contact for the group.');
      return;
    }
    setCreating(true);
    try {
      const chat = await createGroupChat(groupName.trim(), selectedIds, groupDesc.trim());
      navigation.replace('ChatRoom', { chatId: chat.id });
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not create group');
    } finally {
      setCreating(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {groupMode ? 'New group' : 'Select contact'}
        </Text>
      </View>

      <View style={styles.modeToggle}>
        <TouchableOpacity
          style={[styles.modeBtn, !groupMode && styles.modeBtnActive]}
          onPress={() => {
            setGroupMode(false);
            setSelectedIds([]);
          }}
        >
          <Ionicons
            name="person-outline"
            size={17}
            color={!groupMode ? Colors.primary : Colors.textSecondary}
          />
          <Text style={[styles.modeText, !groupMode && styles.modeTextActive]}>
            Direct chat
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.modeBtn, groupMode && styles.modeBtnActive]}
          onPress={() => setGroupMode(true)}
        >
          <Ionicons
            name="people-outline"
            size={17}
            color={groupMode ? Colors.primary : Colors.textSecondary}
          />
          <Text style={[styles.modeText, groupMode && styles.modeTextActive]}>
            New group
          </Text>
        </TouchableOpacity>
      </View>

      {groupMode && (
        <View style={styles.groupForm}>
          <TextInput
            style={styles.input}
            placeholder="Group name (required)"
            placeholderTextColor={Colors.textTertiary}
            value={groupName}
            onChangeText={setGroupName}
          />
          <TextInput
            style={styles.input}
            placeholder="Description (optional)"
            placeholderTextColor={Colors.textTertiary}
            value={groupDesc}
            onChangeText={setGroupDesc}
          />
          <Text style={styles.selectedHint}>
            Selected: {selectedIds.length} contact{selectedIds.length === 1 ? '' : 's'}
          </Text>
        </View>
      )}

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={Colors.textSecondary} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search contacts..."
          placeholderTextColor={Colors.textSecondary}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <FlatList
        data={contacts}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => {
          const isSelected = selectedIds.includes(item.id);
          return (
            <TouchableOpacity
              style={styles.row}
              disabled={creating}
              onPress={() => (groupMode ? toggleSelect(item.id) : handleOpenDirect(item))}
            >
              <Avatar
                name={item.name}
                color={item.avatarColor}
                size={44}
                isOnline={Boolean(item.isOnline)}
              />
              <View style={styles.info}>
                <Text style={styles.name}>{item.name}</Text>
                <Text style={styles.about} numberOfLines={1}>
                  {item.about || item.phone}
                </Text>
              </View>
              {groupMode && (
                <Ionicons
                  name={isSelected ? 'checkbox' : 'square-outline'}
                  size={24}
                  color={isSelected ? Colors.accent : Colors.textTertiary}
                />
              )}
            </TouchableOpacity>
          );
        }}
      />

      {groupMode && (
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.createBtn, creating && { opacity: 0.7 }]}
            disabled={creating}
            onPress={handleCreateGroup}
          >
            {creating ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.createBtnText}>Create Group</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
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
  modeToggle: {
    flexDirection: 'row',
    padding: 12,
    gap: 10,
    backgroundColor: Colors.surface,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: Colors.background,
    gap: 6,
  },
  modeBtnActive: {
    backgroundColor: Colors.chipActiveBg,
    borderWidth: 1,
    borderColor: Colors.accent,
  },
  modeText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  modeTextActive: {
    color: Colors.primary,
  },
  groupForm: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 6,
    gap: 8,
    backgroundColor: Colors.background,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14.5,
    color: Colors.textPrimary,
  },
  selectedHint: {
    fontSize: 12,
    color: Colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 14,
    marginVertical: 10,
    paddingHorizontal: 12,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14.5,
    color: Colors.textPrimary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.divider,
  },
  info: {
    flex: 1,
    marginLeft: 12,
  },
  name: {
    fontSize: 15.5,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  about: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  footer: {
    padding: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.divider,
    backgroundColor: Colors.background,
  },
  createBtn: {
    backgroundColor: Colors.accent,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  createBtnText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
});
