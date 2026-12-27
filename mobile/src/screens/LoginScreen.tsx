import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useChat } from '../context/ChatContext';
import { Colors } from '../theme/colors';
import { Avatar } from '../components/Avatar';
import { User } from '../types/chat';

export const LoginScreen: React.FC = () => {
  const { serverUrl, setServerUrl, refreshUsers, signInExisting, signInOrCreate } = useChat();
  const [urlInput, setUrlInput] = useState(serverUrl);
  const [demoUsers, setDemoUsers] = useState<User[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [showServerConfig, setShowServerConfig] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const loadProfiles = useCallback(async () => {
    setLoadingList(true);
    setErrorText(null);
    try {
      const list = await refreshUsers();
      setDemoUsers(list);
    } catch (err: any) {
      setErrorText(
        `Cannot reach server at ${urlInput}. Make sure the Node.js backend is running.`
      );
      setDemoUsers([]);
    } finally {
      setLoadingList(false);
    }
  }, [refreshUsers, urlInput]);

  useEffect(() => {
    loadProfiles();
  }, [serverUrl]);

  const handleSaveServerUrl = async () => {
    await setServerUrl(urlInput);
    setShowServerConfig(false);
  };

  const handleSelectDemoUser = async (user: User) => {
    setSubmitting(true);
    try {
      await signInExisting(user.id);
    } catch (err: any) {
      Alert.alert('Sign in failed', err.message || 'Could not sign in');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateAccount = async () => {
    if (!name.trim()) {
      Alert.alert('Name required', 'Enter your display name to join PingChat.');
      return;
    }
    setSubmitting(true);
    try {
      await signInOrCreate(name.trim(), phone.trim());
    } catch (err: any) {
      Alert.alert('Sign in failed', err.message || 'Could not connect to server');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brandBlock}>
            <View style={styles.logoCircle}>
              <Ionicons name="chatbubble-ellipses" size={38} color="#FFFFFF" />
            </View>
            <Text style={styles.appName}>PingChat</Text>
            <Text style={styles.tagline}>
              Fast, real-time messaging powered by React Native & Socket.io
            </Text>
          </View>

          <TouchableOpacity
            style={styles.serverBar}
            onPress={() => setShowServerConfig((v) => !v)}
          >
            <Ionicons
              name={errorText ? 'cloud-offline-outline' : 'cloud-done-outline'}
              size={18}
              color={errorText ? Colors.danger : Colors.primary}
            />
            <Text style={styles.serverBarText} numberOfLines={1}>
              {serverUrl}
            </Text>
            <Text style={styles.serverBarAction}>{showServerConfig ? 'Hide' : 'Edit'}</Text>
          </TouchableOpacity>

          {showServerConfig && (
            <View style={styles.serverEditor}>
              <TextInput
                style={styles.input}
                value={urlInput}
                onChangeText={setUrlInput}
                placeholder="http://192.168.1.42:3001"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity style={styles.saveUrlBtn} onPress={handleSaveServerUrl}>
                <Text style={styles.saveUrlBtnText}>Save & Reconnect</Text>
              </TouchableOpacity>
            </View>
          )}

          {errorText && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{errorText}</Text>
              <TouchableOpacity style={styles.retryBtn} onPress={loadProfiles}>
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Quick Demo Profiles</Text>
            <Text style={styles.sectionSubtitle}>
              Pick different users on two devices or simulators to test live chat & blue ticks.
            </Text>

            {loadingList ? (
              <ActivityIndicator color={Colors.primary} style={{ marginVertical: 20 }} />
            ) : (
              demoUsers.map((user) => (
                <TouchableOpacity
                  key={user.id}
                  style={styles.profileRow}
                  disabled={submitting}
                  onPress={() => handleSelectDemoUser(user)}
                >
                  <Avatar
                    name={user.name}
                    color={user.avatarColor}
                    size={42}
                    isOnline={Boolean(user.isOnline)}
                  />
                  <View style={styles.profileInfo}>
                    <Text style={styles.profileName}>{user.name}</Text>
                    <Text style={styles.profileMeta}>{user.phone}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
                </TouchableOpacity>
              ))
            )}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Or Join with a New Profile</Text>
            <TextInput
              style={[styles.input, { marginTop: 10 }]}
              placeholder="Full name (e.g. Jordan Lee)"
              placeholderTextColor={Colors.textTertiary}
              value={name}
              onChangeText={setName}
            />
            <TextInput
              style={[styles.input, { marginTop: 10 }]}
              placeholder="Phone number (optional)"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="phone-pad"
              value={phone}
              onChangeText={setPhone}
            />
            <TouchableOpacity
              style={[styles.primaryBtn, submitting && { opacity: 0.7 }]}
              disabled={submitting}
              onPress={handleCreateAccount}
            >
              {submitting ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Start Messaging</Text>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.surface,
  },
  scroll: {
    padding: 20,
    paddingBottom: 40,
  },
  brandBlock: {
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 22,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: Colors.primaryDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 8,
    elevation: 4,
  },
  appName: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  tagline: {
    fontSize: 13.5,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 4,
    paddingHorizontal: 18,
  },
  serverBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.background,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    marginBottom: 10,
    gap: 8,
  },
  serverBarText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
  },
  serverBarAction: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.primary,
  },
  serverEditor: {
    backgroundColor: Colors.background,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    gap: 10,
  },
  saveUrlBtn: {
    backgroundColor: Colors.primaryDark,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  saveUrlBtnText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  errorBox: {
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    color: '#991B1B',
  },
  retryBtn: {
    backgroundColor: '#991B1B',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '600',
  },
  card: {
    backgroundColor: Colors.background,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  sectionSubtitle: {
    fontSize: 12.5,
    color: Colors.textSecondary,
    marginTop: 3,
    marginBottom: 10,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.divider,
  },
  profileInfo: {
    flex: 1,
    marginLeft: 12,
  },
  profileName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  profileMeta: {
    fontSize: 12.5,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
    color: Colors.textPrimary,
  },
  primaryBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 14,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
});
