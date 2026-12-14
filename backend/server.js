require('dotenv').config();
const express = require('express');
const http = require('http');
const mongoose = require('mongoose');
const cors = require('cors');
const { Server } = require('socket.io');

const authRoutes = require('./routes/auth');
const taskRoutes = require('./routes/tasks');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL, methods: ['GET', 'POST', 'PUT', 'DELETE'] },
});

app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

// Attach Socket.io instance to every request
app.use((req, _res, next) => {
  req.io = io;
  next();
});

// Join user-specific room for private real-time updates
io.on('connection', (socket) => {
  socket.on('joinUserRoom', (userId) => {
    if (userId) socket.join(userId);
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/tasks', taskRoutes);

mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('MongoDB connected');
    server.listen(process.env.PORT || 5000, () =>
      console.log(`Server running on port ${process.env.PORT || 5000}`)
    );
  })
  .catch((err) => console.error('DB connection error:', err));