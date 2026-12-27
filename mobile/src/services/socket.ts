import { io, Socket } from 'socket.io-client';

let activeSocket: Socket | null = null;

export function connectSocket(serverUrl: string, userId: string): Socket {
  disconnectSocket();
  const socket = io(serverUrl.replace(/\/+$/, ''), {
    auth: { userId },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1000,
  });
  activeSocket = socket;
  return socket;
}

export function getSocket(): Socket | null {
  return activeSocket;
}

export function disconnectSocket() {
  if (activeSocket) {
    activeSocket.removeAllListeners();
    activeSocket.disconnect();
    activeSocket = null;
  }
}
