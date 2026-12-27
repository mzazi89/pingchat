/**
 * Socket.io real-time layer for PingChat.
 * Tracks multi-socket presence per user, typing indicators, delivery/read receipts,
 * real-time message delivery, emoji reactions, and new chat notifications.
 */
function setupSockets(io, store) {
  // userId -> Set<socketId>
  const userSockets = new Map();

  function getOnlineUserIds() {
    return new Set(userSockets.keys());
  }

  function emitToUser(userId, event, payload) {
    const sockets = userSockets.get(userId);
    if (!sockets) return;
    for (const sid of sockets) {
      io.to(sid).emit(event, payload);
    }
  }

  function broadcastToChat(chat, event, payload, excludeUserId = null) {
    for (const memberId of chat.members) {
      if (excludeUserId && memberId === excludeUserId) continue;
      emitToUser(memberId, event, payload);
    }
  }

  io.on('connection', (socket) => {
    const userId = socket.handshake.auth?.userId || socket.handshake.query?.userId;
    if (!userId || !store.getUserById(userId)) {
      socket.emit('error:auth', { message: 'Invalid or missing userId' });
      socket.disconnect(true);
      return;
    }

    socket.data.userId = userId;
    const wasOnline = userSockets.has(userId);
    if (!userSockets.has(userId)) {
      userSockets.set(userId, new Set());
    }
    userSockets.get(userId).add(socket.id);

    // Join rooms for all chats this user belongs to
    for (const chat of store.data.chats) {
      if (chat.members.includes(userId)) {
        socket.join(chat.id);
      }
    }

    // Mark undelivered messages for this user as delivered now that they're online
    const deliveredByChat = store.markAllDeliveredForUser(userId);
    for (const [chatId, messageIds] of Object.entries(deliveredByChat)) {
      const chat = store.getChatById(chatId);
      if (chat) {
        broadcastToChat(chat, 'messages:delivered', { chatId, userId, messageIds });
      }
    }

    // Send initial online user list to connecting socket
    socket.emit('presence:snapshot', { onlineUserIds: Array.from(getOnlineUserIds()) });

    // Notify everyone else if user just came online
    if (!wasOnline) {
      socket.broadcast.emit('presence:update', {
        userId,
        isOnline: true,
        lastSeen: new Date().toISOString(),
      });
    }

    // Join a newly created chat room dynamically
    socket.on('chat:join', ({ chatId }) => {
      const chat = store.getChatById(chatId);
      if (chat && chat.members.includes(userId)) {
        socket.join(chatId);
      }
    });

    // Send a real-time message
    socket.on('message:send', (payload, ack) => {
      try {
        const { chatId, text, replyToId = null, clientTempId = null } = payload || {};
        const chat = store.getChatById(chatId);
        if (!chat || !chat.members.includes(userId)) {
          if (typeof ack === 'function') ack({ ok: false, error: 'Chat not found or access denied' });
          return;
        }

        const onlineNow = getOnlineUserIds();
        const deliveredRecipients = chat.members.filter(
          (id) => id !== userId && onlineNow.has(id)
        );

        const message = store.addMessage({
          chatId,
          senderId: userId,
          text,
          replyToId,
          deliveredTo: deliveredRecipients,
        });

        const outgoing = { ...message, clientTempId };
        broadcastToChat(chat, 'message:new', { message: outgoing, chatId });

        if (typeof ack === 'function') {
          ack({ ok: true, message: outgoing });
        }
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    // Typing indicators
    socket.on('typing:start', ({ chatId }) => {
      const chat = store.getChatById(chatId);
      if (!chat || !chat.members.includes(userId)) return;
      const user = store.getUserById(userId);
      broadcastToChat(
        chat,
        'typing:update',
        { chatId, userId, userName: user ? user.name : 'Someone', isTyping: true },
        userId
      );
    });

    socket.on('typing:stop', ({ chatId }) => {
      const chat = store.getChatById(chatId);
      if (!chat || !chat.members.includes(userId)) return;
      const user = store.getUserById(userId);
      broadcastToChat(
        chat,
        'typing:update',
        { chatId, userId, userName: user ? user.name : 'Someone', isTyping: false },
        userId
      );
    });

    // Read receipts
    socket.on('messages:read', ({ chatId }) => {
      const chat = store.getChatById(chatId);
      if (!chat || !chat.members.includes(userId)) return;
      const messageIds = store.markRead(chatId, userId);
      if (messageIds.length > 0) {
        broadcastToChat(chat, 'messages:read', { chatId, userId, messageIds });
      }
    });

    // Emoji reaction toggle
    socket.on('message:react', ({ messageId, emoji }, ack) => {
      try {
        const msg = store.toggleReaction(messageId, userId, emoji);
        const chat = store.getChatById(msg.chatId);
        if (chat) {
          broadcastToChat(chat, 'message:reaction', {
            chatId: msg.chatId,
            messageId: msg.id,
            reactions: msg.reactions,
          });
        }
        if (typeof ack === 'function') ack({ ok: true, message: msg });
      } catch (err) {
        if (typeof ack === 'function') ack({ ok: false, error: err.message });
      }
    });

    socket.on('disconnect', () => {
      const sockets = userSockets.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          userSockets.delete(userId);
          const lastSeen = store.updateLastSeen(userId);
          socket.broadcast.emit('presence:update', {
            userId,
            isOnline: false,
            lastSeen,
          });
        }
      }
    });
  });

  return {
    getOnlineUserIds,
    emitToUser,
    broadcastToChat,
  };
}

module.exports = { setupSockets };
