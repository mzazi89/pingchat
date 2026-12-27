const http = require('http');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');
const { Store } = require('./store');
const { setupSockets } = require('./socket');

const PORT = Number(process.env.PORT) || 3001;

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  },
});

const store = new Store();
const realtime = setupSockets(io, store);

// Root status route
app.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'pingchat-server',
    health: '/api/health',
    onlineCount: realtime.getOnlineUserIds().size,
  });
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'pingchat-server',
    onlineCount: realtime.getOnlineUserIds().size,
    timestamp: new Date().toISOString(),
  });
});

// List users (with live online status)
app.get('/api/users', (_req, res) => {
  const online = realtime.getOnlineUserIds();
  const users = store.getUsers().map((u) => ({
    ...u,
    isOnline: online.has(u.id),
  }));
  res.json({ users });
});

// Quick sign-in / create profile
app.post('/api/auth/login', (req, res) => {
  try {
    const { userId, name, phone, about } = req.body || {};
    let user = null;
    if (userId) {
      user = store.getUserById(userId);
      if (!user) return res.status(404).json({ error: 'User not found' });
    } else if (name || phone) {
      user = store.findOrCreateUser({ name, phone, about });
      // Notify other clients about potentially new contact
      io.emit('user:created', { ...user, isOnline: realtime.getOnlineUserIds().has(user.id) });
    } else {
      return res.status(400).json({ error: 'Provide userId or name/phone' });
    }
    res.json({ user: { ...user, isOnline: realtime.getOnlineUserIds().has(user.id) } });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// List chats for a user
app.get('/api/chats', (req, res) => {
  const userId = req.query.userId;
  if (!userId || !store.getUserById(userId)) {
    return res.status(400).json({ error: 'Valid userId query parameter is required' });
  }
  const chats = store.getChatsForUser(userId, realtime.getOnlineUserIds());
  res.json({ chats });
});

// Create or fetch a direct 1-on-1 chat
app.post('/api/chats/direct', (req, res) => {
  try {
    const { userId, peerId } = req.body || {};
    const chat = store.createDirectChat(userId, peerId);
    const online = realtime.getOnlineUserIds();

    // Emit chat:new to both members so their chat list refreshes immediately
    for (const memberId of chat.members) {
      realtime.emitToUser(memberId, 'chat:new', {
        chat: store.serializeChat(chat, memberId, online),
      });
    }
    res.status(201).json({ chat: store.serializeChat(chat, userId, online) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Create a group chat
app.post('/api/chats/group', (req, res) => {
  try {
    const { creatorId, name, description, memberIds } = req.body || {};
    const chat = store.createGroupChat({ creatorId, name, description, memberIds });
    const online = realtime.getOnlineUserIds();

    for (const memberId of chat.members) {
      realtime.emitToUser(memberId, 'chat:new', {
        chat: store.serializeChat(chat, memberId, online),
      });
    }
    res.status(201).json({ chat: store.serializeChat(chat, creatorId, online) });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Toggle mute on a chat for a user
app.post('/api/chats/:chatId/mute', (req, res) => {
  try {
    const { userId } = req.body || {};
    const isMuted = store.toggleMute(req.params.chatId, userId);
    res.json({ chatId: req.params.chatId, isMuted });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get messages for a chat
app.get('/api/chats/:chatId/messages', (req, res) => {
  const { chatId } = req.params;
  const userId = req.query.userId;
  const limit = Number(req.query.limit) || 100;
  const chat = store.getChatById(chatId);
  if (!chat) return res.status(404).json({ error: 'Chat not found' });
  if (userId && !chat.members.includes(userId)) {
    return res.status(403).json({ error: 'Not a member of this chat' });
  }
  const messages = store.getMessages(chatId, { limit });
  res.json({ messages });
});

// REST fallback for sending a message
app.post('/api/chats/:chatId/messages', (req, res) => {
  try {
    const { chatId } = req.params;
    const { senderId, text, replyToId = null } = req.body || {};
    const chat = store.getChatById(chatId);
    if (!chat) return res.status(404).json({ error: 'Chat not found' });
    if (!chat.members.includes(senderId)) {
      return res.status(403).json({ error: 'Sender is not a member of this chat' });
    }
    const online = realtime.getOnlineUserIds();
    const deliveredTo = chat.members.filter((id) => id !== senderId && online.has(id));
    const message = store.addMessage({ chatId, senderId, text, replyToId, deliveredTo });
    realtime.broadcastToChat(chat, 'message:new', { message, chatId });
    res.status(201).json({ message });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Global or per-chat message search
app.get('/api/search', (req, res) => {
  const userId = req.query.userId;
  const q = req.query.q || '';
  const chatId = req.query.chatId || null;
  if (!userId || !store.getUserById(userId)) {
    return res.status(400).json({ error: 'Valid userId query parameter is required' });
  }
  const results = store.searchMessages(userId, q, chatId);
  res.json({ results });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`PingChat server listening on http://localhost:${PORT}`);
});
