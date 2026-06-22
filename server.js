require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// Middleware
app.use(cors({
  origin: [
    'https://home-energy-system.vercel.app',
    'https://home-energy-system.onrender.com',
    'http://localhost:3000'
  ],
  credentials: true
}));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/readings', require('./routes/readings'));
app.use('/api/devices', require('./routes/devices'));
app.use('/api/alerts', require('./routes/alerts'));
app.use('/api/analytics', require('./routes/analytics'));
app.use('/api/ai', require('./routes/ai'));

// Serve frontend for all non-API routes
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('MongoDB connected'))
  .catch(err => console.error('MongoDB error:', err));

// Socket.io — real-time energy updates
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Simulate live readings every 3 seconds
  const interval = setInterval(async () => {
    try {
      const EnergyReading = require('./models/EnergyReading');
      const latest = await EnergyReading.findOne().sort({ timestamp: -1 });
      if (latest) {
        // Add small random variation for live feel
        const liveData = {
          watts: Math.max(0, latest.watts + (Math.random() - 0.5) * 200),
          source: latest.source,
          batteryLevel: latest.batteryLevel,
          timestamp: new Date()
        };
        socket.emit('live-reading', liveData);
      }
    } catch (err) {
      console.error('Socket error:', err);
    }
  }, 3000);

  socket.on('disconnect', () => {
    clearInterval(interval);
    console.log('Client disconnected:', socket.id);
  });
});

// Make io accessible in routes
app.set('io', io);

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));