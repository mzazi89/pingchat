import { Platform } from 'react-native';

/**
 * Default backend URL:
 * - Android Emulator: http://10.0.2.2:3001
 * - iOS Simulator / Web: http://localhost:3001
 * - Physical Device: change this on the Login screen to your computer's LAN IP (e.g. http://192.168.1.42:3001)
 */
export const DEFAULT_SERVER_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:3001' : 'http://localhost:3001';

export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
