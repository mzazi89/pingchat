const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const DATA_DIR = path.join(__dirname, '..', 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

function hoursAgo(h) {
  return new Date(Date.now() - h * 60 * 60 * 1000).toISOString();
}

function minutesAgo(m) {
  return new Date(Date.now() - m * 60 * 1000).toISOString();
}

function createSeedData() {
  const users = [
    {
      id: 'u_you',
      name: 'Alex Rivera',
      phone: '+1 415 555 0100',
      about: 'Hey there! I am using PingChat.',
      avatarColor: '#00A884',
      lastSeen: minutesAgo(0),
      createdAt: hoursAgo(240),
    },
    {
      id: 'u_maya',
      name: 'Maya Lin',
      phone: '+1 415 555 0112',
      about: 'Product designer · Coffee & hikes',
      avatarColor: '#7C3AED',
      lastSeen: minutesAgo(4),
      createdAt: hoursAgo(220),
    },
    {
      id: 'u_marcus',
      name: 'Marcus Chen',
      phone: '+1 415 555 0145',
      about: 'Shipping fast. Available for calls after 2pm.',
      avatarColor: '#2563EB',
      lastSeen: minutesAgo(18),
      createdAt: hoursAgo(200),
    },
    {
      id: 'u_priya',
      name: 'Priya Nair',
      phone: '+1 415 555 0178',
      about: 'Traveling in Tokyo this week ✈️',
      avatarColor: '#DB2777',
      lastSeen: hoursAgo(2),
      createdAt: hoursAgo(180),
    },
    {
      id: 'u_liam',
      name: 'Liam Carter',
      phone: '+1 415 555 0199',
      about: 'At the gym 🏋️',
      avatarColor: '#D97706',
      lastSeen: hoursAgo(5),
      createdAt: hoursAgo(160),
    },
  ];

  const chats = [
    {
      id: 'c_maya',
      type: 'direct',
      name: null,
      description: '',
      avatarColor: null,
      members: ['u_you', 'u_maya'],
      admins: [],
      mutedBy: [],
      createdBy: 'u_maya',
      createdAt: hoursAgo(72),
      updatedAt: minutesAgo(6),
    },
    {
      id: 'c_team',
      type: 'group',
      name: 'Weekend Product Sprint',
      description: 'Quick coordination for our v1 launch 🚀',
      avatarColor: '#0284C7',
      members: ['u_you', 'u_maya', 'u_marcus', 'u_priya'],
      admins: ['u_you', 'u_maya'],
      mutedBy: [],
      createdBy: 'u_you',
      createdAt: hoursAgo(96),
      updatedAt: minutesAgo(22),
    },
    {
      id: 'c_marcus',
      type: 'direct',
      name: null,
      description: '',
      avatarColor: null,
      members: ['u_you', 'u_marcus'],
      admins: [],
      mutedBy: [],
      createdBy: 'u_you',
      createdAt: hoursAgo(48),
      updatedAt: hoursAgo(3),
    },
    {
      id: 'c_priya',
      type: 'direct',
      name: null,
      description: '',
      avatarColor: null,
      members: ['u_you', 'u_priya'],
      admins: [],
      mutedBy: ['u_you'],
      createdBy: 'u_priya',
      createdAt: hoursAgo(30),
      updatedAt: hoursAgo(7),
    },
    {
      id: 'c_weekend',
      type: 'group',
      name: 'Sunday Coffee Crew ☕',
      description: 'Best espresso spots around town',
      avatarColor: '#B45309',
      members: ['u_you', 'u_maya', 'u_liam'],
      admins: ['u_liam'],
      mutedBy: [],
      createdBy: 'u_liam',
      createdAt: hoursAgo(120),
      updatedAt: hoursAgo(26),
    },
  ];

  const messages = [
    // Maya direct chat
    {
      id: 'm_101',
      chatId: 'c_maya',
      senderId: 'u_maya',
      text: 'Hey Alex! Did you get a chance to check the new chat bubble spacing?',
      replyToId: null,
      createdAt: minutesAgo(38),
      deliveredTo: ['u_maya', 'u_you'],
      readBy: ['u_maya', 'u_you'],
      reactions: {},
    },
    {
      id: 'm_102',
      chatId: 'c_maya',
      senderId: 'u_you',
      text: 'Yes! Looks super crisp. I matched the exact timestamp placement and double-check ticks.',
      replyToId: null,
      createdAt: minutesAgo(34),
      deliveredTo: ['u_you', 'u_maya'],
      readBy: ['u_you', 'u_maya'],
      reactions: { '👍': ['u_maya'] },
    },
    {
      id: 'm_103',
      chatId: 'c_maya',
      senderId: 'u_maya',
      text: 'Awesome! Are we still testing group reactions tonight?',
      replyToId: null,
      createdAt: minutesAgo(9),
      deliveredTo: ['u_maya', 'u_you'],
      readBy: ['u_maya'],
      reactions: {},
    },
    {
      id: 'm_104',
      chatId: 'c_maya',
      senderId: 'u_maya',
      text: 'Also let me know if you want the dark mode palette tweaks ✨',
      replyToId: null,
      createdAt: minutesAgo(6),
      deliveredTo: ['u_maya', 'u_you'],
      readBy: ['u_maya'],
      reactions: {},
    },

    // Team group chat
    {
      id: 'm_201',
      chatId: 'c_team',
      senderId: 'u_marcus',
      text: 'Socket.io presence & typing events are live on the local server.',
      replyToId: null,
      createdAt: minutesAgo(90),
      deliveredTo: ['u_marcus', 'u_you', 'u_maya', 'u_priya'],
      readBy: ['u_marcus', 'u_you', 'u_maya', 'u_priya'],
      reactions: { '🔥': ['u_you', 'u_maya'] },
    },
    {
      id: 'm_202',
      chatId: 'c_team',
      senderId: 'u_priya',
      text: 'Just tested message search from Tokyo—super fast even across long threads!',
      replyToId: null,
      createdAt: minutesAgo(55),
      deliveredTo: ['u_priya', 'u_you', 'u_maya', 'u_marcus'],
      readBy: ['u_priya', 'u_you', 'u_maya'],
      reactions: { '🎉': ['u_marcus'] },
    },
    {
      id: 'm_203',
      chatId: 'c_team',
      senderId: 'u_you',
      text: 'Nice work everyone! Next up: verify read receipts across two clients.',
      replyToId: null,
      createdAt: minutesAgo(30),
      deliveredTo: ['u_you', 'u_maya', 'u_marcus'],
      readBy: ['u_you', 'u_maya'],
      reactions: {},
    },
    {
      id: 'm_204',
      chatId: 'c_team',
      senderId: 'u_maya',
      text: 'On it—opening a second simulator window now 👀',
      replyToId: null,
      createdAt: minutesAgo(22),
      deliveredTo: ['u_maya', 'u_you', 'u_marcus'],
      readBy: ['u_maya'],
      reactions: {},
    },

    // Marcus direct chat
    {
      id: 'm_301',
      chatId: 'c_marcus',
      senderId: 'u_you',
      text: 'Can you share the port config for Android emulator?',
      replyToId: null,
      createdAt: hoursAgo(3.2),
      deliveredTo: ['u_you', 'u_marcus'],
      readBy: ['u_you', 'u_marcus'],
      reactions: {},
    },
    {
      id: 'm_302',
      chatId: 'c_marcus',
      senderId: 'u_marcus',
      text: 'Yep, Android uses http://10.0.2.2:3001 and iOS simulator uses http://localhost:3001.',
      replyToId: null,
      createdAt: hoursAgo(3),
      deliveredTo: ['u_marcus', 'u_you'],
      readBy: ['u_marcus', 'u_you'],
      reactions: { '🙏': ['u_you'] },
    },

    // Priya direct chat
    {
      id: 'm_401',
      chatId: 'c_priya',
      senderId: 'u_priya',
      text: 'Matcha spot in Shibuya was incredible 🍵 Bringing beans back for the team!',
      replyToId: null,
      createdAt: hoursAgo(7),
      deliveredTo: ['u_priya', 'u_you'],
      readBy: ['u_priya'],
      reactions: {},
    },

    // Coffee crew group chat
    {
      id: 'm_501',
      chatId: 'c_weekend',
      senderId: 'u_liam',
      text: 'Sunday 10am at Blue Bottle?',
      replyToId: null,
      createdAt: hoursAgo(27),
      deliveredTo: ['u_liam', 'u_you', 'u_maya'],
      readBy: ['u_liam', 'u_you', 'u_maya'],
      reactions: { '☕': ['u_you', 'u_maya'] },
    },
    {
      id: 'm_502',
      chatId: 'c_weekend',
      senderId: 'u_maya',
      text: 'Count me in!',
      replyToId: null,
      createdAt: hoursAgo(26),
      deliveredTo: ['u_maya', 'u_you', 'u_liam'],
      readBy: ['u_maya', 'u_you', 'u_liam'],
      reactions: {},
    },
  ];

  return { users, chats, messages };
}

class Store {
  constructor() {
    this.data = null;
    this.saveTimer = null;
    this.load();
  }

  load() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (fs.existsSync(DATA_FILE)) {
      try {
        const raw = fs.readFileSync(DATA_FILE, 'utf8');
        this.data = JSON.parse(raw);
        return;
      } catch (err) {
        console.warn('[store] Failed to parse store.json, reseeding:', err.message);
      }
    }
    this.data = createSeedData();
    this.saveImmediate();
  }

  saveImmediate() {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(DATA_FILE, JSON.stringify(this.data, null, 2), 'utf8');
    } catch (err) {
      console.error('[store] Failed to persist store.json:', err.message);
    }
  }

  scheduleSave() {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => {
      this.saveTimer = null;
      this.saveImmediate();
    }, 120);
  }

  // ---- Users ----
  getUsers() {
    return this.data.users;
  }

  getUserById(userId) {
    return this.data.users.find((u) => u.id === userId) || null;
  }

  findOrCreateUser({ name, phone, about }) {
    const cleanPhone = String(phone || '').trim();
    const cleanName = String(name || '').trim();
    if (cleanPhone) {
      const existing = this.data.users.find(
        (u) => u.phone.replace(/\s+/g, '') === cleanPhone.replace(/\s+/g, '')
      );
      if (existing) {
        if (cleanName) existing.name = cleanName;
        if (about !== undefined && String(about).trim()) existing.about = String(about).trim();
        this.scheduleSave();
        return existing;
      }
    }
    const palette = ['#00A884', '#2563EB', '#7C3AED', '#DB2777', '#D97706', '#0D9488', '#DC2626'];
    const newUser = {
      id: `u_${uuidv4().slice(0, 8)}`,
      name: cleanName || 'New User',
      phone: cleanPhone || `+1 415 555 ${Math.floor(1000 + Math.random() * 9000)}`,
      about: String(about || 'Hey there! I am using PingChat.').trim(),
      avatarColor: palette[this.data.users.length % palette.length],
      lastSeen: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    this.data.users.push(newUser);
    this.scheduleSave();
    return newUser;
  }

  updateLastSeen(userId) {
    const user = this.getUserById(userId);
    if (!user) return null;
    user.lastSeen = new Date().toISOString();
    this.scheduleSave();
    return user.lastSeen;
  }

  // ---- Chats ----
  getChatById(chatId) {
    return this.data.chats.find((c) => c.id === chatId) || null;
  }

  getChatsForUser(userId, onlineSet = new Set()) {
    const userChats = this.data.chats.filter((c) => c.members.includes(userId));
    return userChats
      .map((chat) => this.serializeChat(chat, userId, onlineSet))
      .sort((a, b) => {
        const tA = a.lastMessage ? a.lastMessage.createdAt : a.updatedAt;
        const tB = b.lastMessage ? b.lastMessage.createdAt : b.updatedAt;
        return new Date(tB).getTime() - new Date(tA).getTime();
      });
  }

  serializeChat(chat, viewerId, onlineSet = new Set()) {
    const chatMessages = this.data.messages.filter((m) => m.chatId === chat.id);
    const lastMessage = chatMessages.length > 0 ? chatMessages[chatMessages.length - 1] : null;
    const unreadCount = chatMessages.filter(
      (m) => m.senderId !== viewerId && !m.readBy.includes(viewerId)
    ).length;

    const participants = chat.members
      .map((id) => this.getUserById(id))
      .filter(Boolean)
      .map((u) => ({
        ...u,
        isOnline: onlineSet.has(u.id),
      }));

    let displayName = chat.name;
    let displayColor = chat.avatarColor || '#00A884';
    let peerUser = null;

    if (chat.type === 'direct') {
      peerUser = participants.find((p) => p.id !== viewerId) || participants[0] || null;
      displayName = peerUser ? peerUser.name : 'Unknown Contact';
      displayColor = peerUser ? peerUser.avatarColor : '#667781';
    }

    return {
      ...chat,
      displayName,
      displayColor,
      peerUser,
      participants,
      lastMessage,
      unreadCount,
      isMuted: Array.isArray(chat.mutedBy) && chat.mutedBy.includes(viewerId),
    };
  }

  createDirectChat(userId, peerId) {
    if (!this.getUserById(userId) || !this.getUserById(peerId)) {
      throw new Error('Both users must exist');
    }
    const existing = this.data.chats.find(
      (c) =>
        c.type === 'direct' &&
        c.members.length === 2 &&
        c.members.includes(userId) &&
        c.members.includes(peerId)
    );
    if (existing) return existing;

    const chat = {
      id: `c_${uuidv4().slice(0, 8)}`,
      type: 'direct',
      name: null,
      description: '',
      avatarColor: null,
      members: [userId, peerId],
      admins: [],
      mutedBy: [],
      createdBy: userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.data.chats.push(chat);
    this.scheduleSave();
    return chat;
  }

  createGroupChat({ creatorId, name, description, memberIds }) {
    const cleanName = String(name || '').trim();
    if (!cleanName) throw new Error('Group name is required');
    const uniqueMembers = Array.from(new Set([creatorId, ...(memberIds || [])])).filter((id) =>
      this.getUserById(id)
    );
    if (uniqueMembers.length < 2) {
      throw new Error('A group chat needs at least 2 valid members');
    }
    const palette = ['#0284C7', '#059669', '#7C3AED', '#B45309', '#BE123C', '#0F766E'];
    const chat = {
      id: `c_${uuidv4().slice(0, 8)}`,
      type: 'group',
      name: cleanName,
      description: String(description || '').trim(),
      avatarColor: palette[this.data.chats.length % palette.length],
      members: uniqueMembers,
      admins: [creatorId],
      mutedBy: [],
      createdBy: creatorId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.data.chats.push(chat);
    this.scheduleSave();
    return chat;
  }

  toggleMute(chatId, userId) {
    const chat = this.getChatById(chatId);
    if (!chat) throw new Error('Chat not found');
    if (!Array.isArray(chat.mutedBy)) chat.mutedBy = [];
    const idx = chat.mutedBy.indexOf(userId);
    if (idx === -1) {
      chat.mutedBy.push(userId);
    } else {
      chat.mutedBy.splice(idx, 1);
    }
    this.scheduleSave();
    return chat.mutedBy.includes(userId);
  }

  // ---- Messages ----
  getMessages(chatId, { limit = 100 } = {}) {
    const msgs = this.data.messages.filter((m) => m.chatId === chatId);
    return msgs.slice(-limit);
  }

  addMessage({ chatId, senderId, text, replyToId = null, deliveredTo = [] }) {
    const chat = this.getChatById(chatId);
    if (!chat) throw new Error('Chat not found');
    const cleanText = String(text || '').trim();
    if (!cleanText) throw new Error('Message text cannot be empty');

    const now = new Date().toISOString();
    const message = {
      id: `m_${uuidv4().slice(0, 8)}`,
      chatId,
      senderId,
      text: cleanText,
      replyToId,
      createdAt: now,
      deliveredTo: Array.from(new Set([senderId, ...deliveredTo])),
      readBy: [senderId],
      reactions: {},
    };
    this.data.messages.push(message);
    chat.updatedAt = now;
    this.scheduleSave();
    return message;
  }

  markDelivered(chatId, userId) {
    const updated = [];
    for (const m of this.data.messages) {
      if (m.chatId === chatId && m.senderId !== userId && !m.deliveredTo.includes(userId)) {
        m.deliveredTo.push(userId);
        updated.push(m.id);
      }
    }
    if (updated.length > 0) this.scheduleSave();
    return updated;
  }

  markAllDeliveredForUser(userId) {
    const touchedByChat = {};
    const userChats = this.data.chats.filter((c) => c.members.includes(userId));
    for (const chat of userChats) {
      const ids = this.markDelivered(chat.id, userId);
      if (ids.length > 0) touchedByChat[chat.id] = ids;
    }
    return touchedByChat;
  }

  markRead(chatId, userId) {
    const updated = [];
    for (const m of this.data.messages) {
      if (m.chatId === chatId && m.senderId !== userId) {
        let changed = false;
        if (!m.deliveredTo.includes(userId)) {
          m.deliveredTo.push(userId);
          changed = true;
        }
        if (!m.readBy.includes(userId)) {
          m.readBy.push(userId);
          changed = true;
        }
        if (changed) updated.push(m.id);
      }
    }
    if (updated.length > 0) this.scheduleSave();
    return updated;
  }

  toggleReaction(messageId, userId, emoji) {
    const msg = this.data.messages.find((m) => m.id === messageId);
    if (!msg) throw new Error('Message not found');
    const cleanEmoji = String(emoji || '').trim();
    if (!cleanEmoji) throw new Error('Emoji is required');
    if (!msg.reactions) msg.reactions = {};

    const users = msg.reactions[cleanEmoji] || [];
    const idx = users.indexOf(userId);
    if (idx === -1) {
      users.push(userId);
      msg.reactions[cleanEmoji] = users;
    } else {
      users.splice(idx, 1);
      if (users.length === 0) {
        delete msg.reactions[cleanEmoji];
      } else {
        msg.reactions[cleanEmoji] = users;
      }
    }
    this.scheduleSave();
    return msg;
  }

  searchMessages(userId, query, chatId = null) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return [];
    const allowedChatIds = new Set(
      this.data.chats
        .filter((c) => c.members.includes(userId) && (!chatId || c.id === chatId))
        .map((c) => c.id)
    );
    return this.data.messages
      .filter((m) => allowedChatIds.has(m.chatId) && m.text.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 50)
      .map((m) => {
        const sender = this.getUserById(m.senderId);
        const chat = this.getChatById(m.chatId);
        return {
          ...m,
          senderName: sender ? sender.name : 'Unknown',
          chatName:
            chat && chat.type === 'group'
              ? chat.name
              : sender
              ? sender.name
              : 'Chat',
        };
      });
  }
}

module.exports = { Store };
