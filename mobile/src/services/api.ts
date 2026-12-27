import { Chat, Message, SearchMessageResult, User } from '../types/chat';

export class ApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, '');
  }

  setBaseUrl(url: string) {
    this.baseUrl = url.replace(/\/+$/, '');
  }

  getBaseUrl() {
    return this.baseUrl;
  }

  private async request<T>(path: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
      ...options,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data as T;
  }

  health() {
    return this.request<{ ok: boolean; onlineCount: number }>('/api/health');
  }

  getUsers() {
    return this.request<{ users: User[] }>('/api/users');
  }

  login(payload: { userId?: string; name?: string; phone?: string; about?: string }) {
    return this.request<{ user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getChats(userId: string) {
    return this.request<{ chats: Chat[] }>(`/api/chats?userId=${encodeURIComponent(userId)}`);
  }

  createDirectChat(userId: string, peerId: string) {
    return this.request<{ chat: Chat }>('/api/chats/direct', {
      method: 'POST',
      body: JSON.stringify({ userId, peerId }),
    });
  }

  createGroupChat(payload: {
    creatorId: string;
    name: string;
    description?: string;
    memberIds: string[];
  }) {
    return this.request<{ chat: Chat }>('/api/chats/group', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  toggleMute(chatId: string, userId: string) {
    return this.request<{ chatId: string; isMuted: boolean }>(`/api/chats/${chatId}/mute`, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  }

  getMessages(chatId: string, userId: string) {
    return this.request<{ messages: Message[] }>(
      `/api/chats/${encodeURIComponent(chatId)}/messages?userId=${encodeURIComponent(userId)}&limit=200`
    );
  }

  searchMessages(userId: string, query: string, chatId?: string) {
    const params = new URLSearchParams({ userId, q: query });
    if (chatId) params.set('chatId', chatId);
    return this.request<{ results: SearchMessageResult[] }>(`/api/search?${params.toString()}`);
  }
}
