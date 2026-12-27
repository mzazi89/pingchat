# PingChat — WhatsApp-Style Mobile App (MVP)

A full-stack WhatsApp-inspired mobile messaging app built with **React Native (Expo + TypeScript)** and **Node.js + Express + Socket.io**.

## Features Included (Core Chat MVP)
- **1-on-1 & Group Chats**: Start direct conversations or create multi-member groups with names, descriptions, admin badges, and member lists.
- **Real-Time Messaging (Socket.io)**: Instant message delivery with optimistic UI updates and automatic room subscription.
- **Online Presence & Last Seen**: Live online dots and last-seen timestamps across multiple connected sockets per user.
- **Typing Indicators**: Real-time `typing...` previews in both the chat header and the chat list row.
- **Read Receipts**: WhatsApp-style status ticks — single gray tick (sent), double gray tick (delivered), double blue tick (read).
- **Emoji Picker & Reactions**: Built-in emoji picker modal in the composer, plus long-press quick reactions (`👍 ❤️ 😂 😮 😢 🙏`) and reply quotes.
- **Search & Filters**: Filter chats by `All`, `Unread`, or `Groups`, search across all messages via the backend API, or search inside a single chat room.
- **Chat Controls**: Mute/unmute notifications per user, contact/group info screen, and persistent backend data store (`server/data/store.json`).

## Project Structure

```text
pingchat/
├── server/                     # Node.js + Express + Socket.io backend
│   ├── package.json
│   └── src/
│       ├── index.js            # REST API endpoints + HTTP/Socket.io server
│       ├── store.js            # Persistent JSON store with realistic seeded demo data
│       └── socket.js           # Real-time presence, typing, messages, receipts, reactions
└── mobile/                     # Expo / React Native (TypeScript) mobile client
    ├── App.tsx                 # Navigation container & providers
    ├── app.json                # Expo app config
    └── src/
        ├── config.ts           # Default server URL & quick reaction emojis
        ├── theme/colors.ts     # WhatsApp-inspired color palette
        ├── types/chat.ts       # Shared TypeScript interfaces
        ├── services/           # REST API & Socket.io client wrappers
        ├── context/ChatContext.tsx # App state, auth, real-time sync
        ├── components/         # Avatar, ChatListItem, MessageBubble, EmojiPickerModal
        └── screens/            # Login, ChatsList, ChatRoom, NewChat, ChatInfo
```

## Live Deployment
- **Backend (Render)**: `https://pingchat-server-ijoj.onrender.com` (health: `/api/health`)
- **Android APK (GitHub Releases)**: `https://github.com/mzazi89/pingchat/releases/latest`

## Quick Start

### 1. Start the Backend Server

```bash
cd pingchat/server
npm install
npm start
```

The server listens on `http://localhost:3001` (`0.0.0.0`). On first run it seeds demo users (`Alex Rivera`, `Maya Lin`, `Marcus Chen`, `Priya Nair`, `Liam Carter`) and sample direct & group chats in `server/data/store.json`.

### 2. Start the React Native (Expo) Mobile App

```bash
cd pingchat/mobile
npm install
npx expo start
```

From the Expo CLI:
- Press **`i`** to open in the iOS Simulator (connects to `http://localhost:3001`)
- Press **`a`** to open in the Android Emulator (connects to `http://10.0.2.2:3001`)
- Press **`w`** to open in Expo Web
- Scan the QR code with **Expo Go** on a physical phone — tap **Edit** on the Login screen's server bar and enter your computer's LAN IP (e.g. `http://192.168.1.42:3001`).

### 3. Test Real-Time Messaging Side-by-Side
1. Open the app in two windows/devices.
2. Sign in as **Alex Rivera** on device 1 and **Maya Lin** on device 2.
3. Send messages, toggle typing indicators, long-press to react or reply, and watch the gray ticks turn **blue** in real time.

## API Overview

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/health` | Server health & online user count |
| `GET` | `/api/users` | List all users with live online status |
| `POST` | `/api/auth/login` | Sign in by `userId` or create/login by `name` + `phone` |
| `GET` | `/api/chats?userId=...` | List user's chats with unread counts & last message |
| `POST` | `/api/chats/direct` | Create or fetch a 1-on-1 chat |
| `POST` | `/api/chats/group` | Create a new group chat |
| `POST` | `/api/chats/:chatId/mute` | Toggle mute for a user |
| `GET` | `/api/chats/:chatId/messages` | Fetch chat message history |
| `POST` | `/api/chats/:chatId/messages` | REST fallback to send a message |
| `GET` | `/api/search?userId=...&q=...` | Search messages across chats or within one `chatId` |

### Socket.io Events
- **Client → Server**: `chat:join`, `message:send`, `typing:start`, `typing:stop`, `messages:read`, `message:react`
- **Server → Client**: `presence:snapshot`, `presence:update`, `chat:new`, `message:new`, `typing:update`, `messages:delivered`, `messages:read`, `message:reaction`, `user:created`

## Recommended Next Steps
- Swap `server/src/store.js` with PostgreSQL / Prisma or SQLite for multi-instance production persistence.
- Add OTP / JWT authentication, image/voice-note uploads (S3/Cloudinary + `expo-image-picker` / `expo-av`), push notifications (`expo-notifications`), and WebRTC audio/video calling.
