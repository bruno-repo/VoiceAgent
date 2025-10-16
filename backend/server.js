const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const cors = require('cors');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: process.env.FRONTEND_URL || "http://localhost:5173",
    methods: ["GET", "POST"]
  }
});

const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Import route handlers
const voiceRoutes = require('./routes/voice');
const metricsRoutes = require('./routes/metrics');

// Routes
app.use('/api/voice', voiceRoutes);
app.use('/api/voice/metrics', metricsRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// WebSocket connection handling
const sessionManager = require('./services/sessionManager');
const voiceProcessor = require('./services/voiceProcessor');

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
  
  socket.on('join-session', (sessionId) => {
    console.log(`Socket ${socket.id} joining session: ${sessionId}`);
    
    // Check if session exists, if not create it
    let session = sessionManager.getSession(sessionId);
    if (!session) {
      console.log(`Session ${sessionId} not found, creating new session`);
      session = sessionManager.createSession(sessionId);
    }
    
    sessionManager.joinSession(socket, sessionId);
  });
  
  socket.on('audio-chunk', (data) => {
    voiceProcessor.processAudioChunk(socket, data);
  });
  
  socket.on('voice-command', (command) => {
    voiceProcessor.handleVoiceCommand(socket, command);
  });
  
  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
    sessionManager.leaveSession(socket);
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
});

// Start server
server.listen(PORT, () => {
  console.log(`🚀 Voice AI Backend running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🔌 WebSocket ready for connections`);
});

module.exports = { app, server, io };