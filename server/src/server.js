import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import connectDB from './config/db.js';
import { errorHandler } from './middleware/error.middleware.js';
import authRoutes from './modules/auth/auth.routes.js';
import postRoutes from './modules/posts/post.routes.js';
import userRoutes from './modules/users/user.routes.js';
import { createServer } from 'http';
import { Server } from 'socket.io';

dotenv.config();
connectDB();

const app = express();
const httpServer = createServer(app);
const corsOrigin = process.env.CORS_ORIGIN || '*';
const io = new Server(httpServer, {
  cors: {
    origin: corsOrigin,
  }
});

app.use(cors({ origin: corsOrigin }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Make socket.io available to controllers (for follow/other notifications).
app.set('io', io);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/users', userRoutes);

// Mock Image Upload Endpoint
app.post('/api/upload', (req, res) => {
  // In a real app, parse multipart form data and upload to Cloudinary.
  // We return a mock image URL for now.
  const mockImageUrl = 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80';
  res.status(200).json({ url: mockImageUrl });
});

app.get('/', (req, res) => {
  res.send('DevCircle API is running...');
});

// Error Middleware
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
  
  // Real-time events
  socket.on('like_post', (data) => {
    socket.broadcast.emit('receive_notification', {
      receiverId: String(data.postOwnerId),
      message: `${data.username} liked your post!`,
    });
  });

  socket.on('comment_post', (data) => {
    socket.broadcast.emit('receive_notification', {
      receiverId: String(data.postOwnerId),
      message: `${data.username} commented on your post!`,
    });
  });
});

httpServer.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
});
