# FriendConnect — Full Stack Real-Time Friend Chat Application

A modern, dark-themed real-time private friend chat web application built with **React (Vite)**, **Node.js**, **Express.js**, **MongoDB (Mongoose)**, **JWT**, **bcryptjs**, and **Socket.IO**.

---

## Project Structure

```text
CHAT/
├── backend/
│   ├── config/
│   │   └── db.js                      # MongoDB connection setup
│   ├── controllers/
│   │   ├── authController.js          # Register, login, profile, logout
│   │   ├── friendController.js        # Friends list, unread counts, remove friend
│   │   ├── friendRequestController.js # Send, accept, reject, cancel requests
│   │   ├── messageController.js       # Chat history, send message, mark as read
│   │   └── userController.js          # Search users, view profile, update profile
│   ├── middleware/
│   │   ├── authMiddleware.js          # JWT Bearer authentication guard
│   │   ├── errorMiddleware.js         # 404 & global JSON error handler
│   │   └── uploadMiddleware.js        # Multer profile image upload config
│   ├── models/
│   │   ├── User.js                    # User schema + bcrypt hashing
│   │   ├── FriendRequest.js           # FriendRequest schema
│   │   └── Message.js                 # Private Message schema
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── friendRequestRoutes.js
│   │   ├── friendRoutes.js
│   │   ├── messageRoutes.js
│   │   └── userRoutes.js
│   ├── socket/
│   │   └── socketHandler.js           # Socket.IO auth, online status, typing, chat
│   ├── .env.example
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── assets/
    │   │   └── logo.svg
    │   ├── components/
    │   │   ├── Avatar.jsx
    │   │   ├── ChatArea.jsx
    │   │   ├── EmojiPicker.jsx
    │   │   ├── LeftSidebar.jsx
    │   │   ├── ProtectedRoute.jsx
    │   │   ├── RightSidebar.jsx
    │   │   └── UserProfileModal.jsx
    │   ├── context/
    │   │   ├── AuthContext.jsx
    │   │   └── SocketContext.jsx
    │   ├── pages/
    │   │   ├── DashboardPage.jsx
    │   │   ├── LoginPage.jsx
    │   │   └── RegisterPage.jsx
    │   ├── services/
    │   │   ├── api.js
    │   │   ├── authService.js
    │   │   ├── friendService.js
    │   │   ├── messageService.js
    │   │   └── userService.js
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── package.json
    └── vite.config.js
```

---

## 1. MongoDB Connection Setup

You can use either **Local MongoDB** or **MongoDB Atlas (Cloud)**:

- **Local MongoDB**: Ensure MongoDB Community Server is running on `127.0.0.1:27017` and set:
  ```env
  MONGO_URI=mongodb://127.0.0.1:27017/friendconnect
  ```
- **MongoDB Atlas**: Create a free cluster on [MongoDB Atlas](https://www.mongodb.com/atlas), add your IP/network access, and set:
  ```env
  MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/friendconnect?retryWrites=true&w=majority
  ```

---

## 2. Environment Variables (`.env`)

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/friendconnect
JWT_SECRET=replace_with_a_strong_random_secret_key
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

> Note: If port `5000` is already in use on your machine, update `PORT` in `backend/.env` (e.g. `5001`) and update `VITE_API_URL`, `VITE_SOCKET_URL`, and `frontend/vite.config.js` proxy target to match.

---

## 3. Installation & Running Step-by-Step

### Step 1: Install Backend Dependencies & Start Backend
```bash
cd backend
npm install
npm run dev
```
The backend API & Socket.IO server will start on `http://localhost:5000`.

### Step 2: Install Frontend Dependencies & Start Frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
The Vite React app will start on `http://localhost:5173`.

---

## 4. API Endpoint Documentation

All protected routes require header:
`Authorization: Bearer <your_jwt_token>`

### Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register user (`multipart/form-data` or JSON; optional `profilePicture`) |
| `POST` | `/api/auth/login` | Public | Login with `email`/`identifier` + `password`, returns JWT |
| `GET` | `/api/auth/me` | Private | Get currently authenticated user |
| `POST` | `/api/auth/logout` | Private | Logout and set `onlineStatus: false` |

### Users (`/api/users`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/search?q=username` | Private | Search users by username/name with relationship state |
| `GET` | `/api/users/:id` | Private | View a user's public profile |
| `PUT` | `/api/users/profile` | Private | Update current user's name, bio, and/or profile picture |

### Friend Requests (`/api/friend-requests`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/friend-requests` | Private | Get pending `incoming` and `sent` friend requests |
| `POST` | `/api/friend-requests/send/:receiverId` | Private | Send friend request (prevents duplicates & self-requests) |
| `PUT` | `/api/friend-requests/accept/:requestId` | Private | Accept received friend request |
| `PUT` | `/api/friend-requests/reject/:requestId` | Private | Reject received friend request |
| `DELETE` | `/api/friend-requests/cancel/:requestId` | Private | Cancel a pending sent request |

### Friends (`/api/friends`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/friends` | Private | Get accepted friends with `unreadCount`, `lastMessage`, `totalMessages` |
| `DELETE` | `/api/friends/:friendId` | Private | Remove a friend from both users' friends lists |

### Messages (`/api/messages`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/messages/:friendId` | Private | Get chat history with friend & mark incoming messages read |
| `POST` | `/api/messages/:receiverId` | Private | Save message to MongoDB & emit real-time `newMessage` event |
| `PUT` | `/api/messages/read/:friendId` | Private | Mark messages from friend as read |

### Socket.IO Events
- **Client → Server**: `typing`, `stopTyping`, `markMessagesRead`, `sendMessage`
- **Server → Client**: `onlineUsers`, `userStatusChanged`, `newMessage`, `messagesRead`, `typing`, `stopTyping`, `friendRequestReceived`, `friendRequestAccepted`, `friendRequestRejected`, `friendRequestCancelled`, `friendRemoved`

---

## 5. Testing With Two Different User Accounts

1. Open `http://localhost:5173/register` in your normal browser window and register **Account 1** (e.g., username `alex_gg`).
2. Open `http://localhost:5173/register` in an **Incognito/Private window** (or a second browser) and register **Account 2** (e.g., username `nova_play`).
3. In **Account 1**, click the **Find** tab in the left sidebar, search for `nova_play`, click the eye icon to inspect their profile or click **Add Friend**.
4. In **Account 2**, notice the real-time badge appear on the **Requests** tab, open it, and click **Accept**.
5. Both users now appear in each other's **Chats** list with a green **Online** status dot.
6. Select each other to start chatting:
   - Type in one window and watch the live **typing...** indicator appear in the other window.
   - Send messages and emojis — they appear instantaneously with timestamps, read checkmarks (`✓✓`), unread count badges when switching away, and auto-scroll.
   - Refresh the page to verify all users, friendships, and message history persist in MongoDB.
