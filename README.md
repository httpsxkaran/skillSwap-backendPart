# SkillSwap Backend

Node.js + Express + MongoDB + Socket.io REST API

## Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Set up environment variables
```bash
cp .env.example .env
```
Edit `.env` and fill in:
```
PORT=5000
MONGODB_URI=mongodb://localhost:27017/skillswap
JWT_SECRET=pick_any_long_random_string_here
JWT_EXPIRE=7d
CLIENT_URL=http://localhost:5173
```

### 3. Run the server
```bash
# Development (auto-restart)
npm run dev

# Production
npm start
```

Server runs at: `http://localhost:5000`

---

## API Endpoints

### Auth
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/logout` | Logout |

### Users
| Method | Route | Description |
|--------|-------|-------------|
| PUT | `/api/users/profile` | Update profile & complete setup |
| GET | `/api/users/matches` | Get skill-matched users |
| GET | `/api/users/search?skill=React` | Search by skill |
| GET | `/api/users/:id` | Get user by ID |
| POST | `/api/users/:id/rate` | Rate a user (1-5) |

### Swap Requests
| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/swaps` | Send swap request |
| GET | `/api/swaps` | Get my requests (incoming + outgoing) |
| PUT | `/api/swaps/:id` | Accept or decline request |

### Chat
| Method | Route | Description |
|--------|-------|-------------|
| GET | `/api/chat/conversations` | Get all conversations |
| GET | `/api/chat/conversations/:id/messages` | Get messages |
| POST | `/api/chat/conversations/:id/messages` | Send message (REST) |

---

## Socket.io Events

### Client emits
| Event | Data | Description |
|-------|------|-------------|
| `conversation:join` | `conversationId` | Join a chat room |
| `message:send` | `{ conversationId, text }` | Send real-time message |
| `typing:start` | `conversationId` | Show typing indicator |
| `typing:stop` | `conversationId` | Hide typing indicator |
| `swap:notify` | `{ toUserId, skillOffered, skillWanted }` | Notify about swap request |

### Server emits
| Event | Data | Description |
|-------|------|-------------|
| `message:new` | message object | New message received |
| `notification:message` | `{ from, conversationId, preview }` | Message notification |
| `typing:start` | `{ userId, username }` | Someone is typing |
| `typing:stop` | `{ userId }` | Stopped typing |
| `swap:request` | swap data | New swap request |
| `user:online` | `{ userId }` | User came online |
| `user:offline` | `{ userId }` | User went offline |

---

## Matching Algorithm

Scores are calculated as:
- They offer a skill I want: **+40 points each**
- They want a skill I offer: **+35 points each**
- Same city/location: **+15 points**
- Has completed swaps before: **+10 points**

Max score capped at 99%. Results sorted by score.

---

## MongoDB Setup (Free)

Use MongoDB Atlas (free cloud DB):
1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas)
2. Create free cluster
3. Get connection string
4. Replace `MONGODB_URI` in `.env`
