import express from 'express';
import http from 'http';
import { Server } from 'socket.io'; 
import connectDB from './config/db.js';
import bodyParser from 'body-parser';
import cors from 'cors';
import userRoutes from './routes/userRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import dmRoutes from './routes/dmRoutes.js';
import path from 'path';

connectDB();

// Express instance to handle HTTP requests
const app = express();
// Uses HTTP module to create a server using express
const server = http.createServer(app);

// Middleware
app.use(bodyParser.json());
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));
app.use('/uploads/files', express.static(path.join(process.cwd(), 'uploads', 'files')));
app.use(cors()); // for the frontend

// API routes
app.use('/api/users', userRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/chat', dmRoutes);

// Basic route
app.get('/', (req, res) => {
  res.send('Running');
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Backend funcionando',
  });
});

// ✅ crear io ANTES de app.set
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

// ✅ ahora sí
app.set('socketio', io);

io.on('connection', (socket) => {
  console.log('socket connected:', socket.id);

  socket.on('joinEvent', (eventId) => {
    if (!eventId) return;
    socket.join(String(eventId));
    console.log(`socket ${socket.id} joined event ${eventId}`);
  });

  socket.on('leaveEvent', (eventId) => {
    if (!eventId) return;
    socket.leave(String(eventId));
  });

  socket.on('disconnect', () => {
    console.log('socket disconnected:', socket.id);
  });
});

const PORT = 5000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
