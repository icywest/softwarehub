# **SoftwareHub – Community Event Platform**

SoftwareHub is a cross-platform mobile app built for the Software Engineering community. It centralizes event browsing, real-time chat, media sharing, and offline access in one modern interface. The app is built using **Expo React Native**, connected to a **Node.js + MongoDB** backend with **Socket.IO** for live communication.

---

## Features

* **Event Feed:** View past and upcoming events with clean card layouts.
* **Real-Time Chat:** Each event includes a live chatroom powered by Socket.IO.
* **Media Uploads:** Upload event photos and files, stored on the server.
* **Offline Support:** SQLite ensures events, chats, participants, and media work even without internet.
* **Participants:** Add or remove users by email and view attendee lists.
* **Notifications:** Local notifications when events update or new messages arrive.

---

## Tech Stack

**Frontend:** Expo React Native, React Navigation, React Hook Form, SQLite, Socket.IO Client
**Backend:** Node.js, Express, MongoDB, Mongoose, Socket.IO, Multer

---

## Setup

**Frontend**

```sh
cd frontend
npm install
expo start
```

**Backend**

```sh
cd backend
npm install
npm run dev
```

Environment variables:

```
MONGO_URI=your_connection_string
PORT=5000
```

---

## Status

SoftwareHub is in **Beta V1**, focused on events, chat, media uploads, and offline-first functionality. Future versions will enhance UI, profiles, and performance.