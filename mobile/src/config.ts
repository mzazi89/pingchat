declare const process: { env?: Record<string, string | undefined> } | undefined;

/**
 * Default backend URL points to the live Render Web Service.
 * Override with EXPO_PUBLIC_SERVER_URL at build time, or tap "Edit" on the
 * Login screen to connect to a local server (e.g. http://192.168.1.42:3001).
 */
export const DEFAULT_SERVER_URL =
  (typeof process !== 'undefined' && process?.env?.EXPO_PUBLIC_SERVER_URL) ||
  'https://pingchat-server-ijoj.onrender.com';

export const QUICK_REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏'];
