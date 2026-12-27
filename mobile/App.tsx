import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ChatProvider, useChat } from './src/context/ChatContext';
import { Colors } from './src/theme/colors';
import { RootStackParamList } from './src/types/chat';
import { LoginScreen } from './src/screens/LoginScreen';
import { ChatsListScreen } from './src/screens/ChatsListScreen';
import { ChatRoomScreen } from './src/screens/ChatRoomScreen';
import { NewChatScreen } from './src/screens/NewChatScreen';
import { ChatInfoScreen } from './src/screens/ChatInfoScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

function AppNavigator() {
  const { currentUser, isLoadingAuth } = useChat();

  if (isLoadingAuth) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!currentUser ? (
          <Stack.Screen name="Login" component={LoginScreen} />
        ) : (
          <>
            <Stack.Screen name="ChatsList" component={ChatsListScreen} />
            <Stack.Screen name="ChatRoom" component={ChatRoomScreen} />
            <Stack.Screen name="NewChat" component={NewChatScreen} />
            <Stack.Screen name="ChatInfo" component={ChatInfoScreen} />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ChatProvider>
        <StatusBar style="light" backgroundColor={Colors.primary} />
        <AppNavigator />
      </ChatProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.background,
  },
});
