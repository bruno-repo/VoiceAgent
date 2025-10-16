const { v4: uuidv4 } = require('uuid');

// In-memory session storage (in production, use Redis or database)
const sessions = new Map();
const socketToSession = new Map();

class SessionManager {
  constructor() {
    this.sessions = sessions;
  }
  
  createSession(customSessionId = null) {
    const sessionId = customSessionId || uuidv4();
    const session = {
      sessionId,
      state: 'greeting',
      context: {
        product: null,
        issue: null,
        urgency: null,
        ticketId: null
      },
      metrics: {
        turnCount: 0,
        avgLatency: 0,
        errors: []
      },
      createdAt: new Date(),
      lastActivity: new Date(),
      sockets: new Set()
    };
    
    sessions.set(sessionId, session);
    console.log(`📝 Created new session: ${sessionId}`);
    return session;
  }
  
  getSession(sessionId) {
    return sessions.get(sessionId);
  }
  
  joinSession(socket, sessionId) {
    const session = sessions.get(sessionId);
    if (!session) {
      socket.emit('error', { message: 'Session not found' });
      return;
    }
    
    session.sockets.add(socket);
    socketToSession.set(socket.id, sessionId);
    socket.sessionId = sessionId; // Store session ID on socket
    session.lastActivity = new Date();
    
    socket.emit('session-joined', {
      sessionId,
      state: session.state,
      context: session.context
    });
    
    console.log(`👤 Socket ${socket.id} joined session ${sessionId}`);
  }
  
  leaveSession(socket) {
    const sessionId = socketToSession.get(socket.id);
    if (!sessionId) return;
    
    const session = sessions.get(sessionId);
    if (session) {
      session.sockets.delete(socket);
      session.lastActivity = new Date();
      
      // Clean up empty sessions
      if (session.sockets.size === 0) {
        sessions.delete(sessionId);
        console.log(`🗑️ Cleaned up empty session: ${sessionId}`);
      }
    }
    
    socketToSession.delete(socket.id);
    console.log(`👋 Socket ${socket.id} left session ${sessionId}`);
  }
  
  updateSessionState(sessionId, newState, context = {}) {
    const session = sessions.get(sessionId);
    if (!session) return false;
    
    session.state = newState;
    session.context = { ...session.context, ...context };
    session.lastActivity = new Date();
    
    // Broadcast state update to all sockets in session
    session.sockets.forEach(socket => {
      socket.emit('state-update', {
        state: newState,
        context: session.context
      });
    });
    
    console.log(`🔄 Session ${sessionId} state updated to: ${newState}`);
    return true;
  }
  
  incrementTurnCount(sessionId) {
    const session = sessions.get(sessionId);
    if (session) {
      session.metrics.turnCount++;
    }
  }
  
  addError(sessionId, error) {
    const session = sessions.get(sessionId);
    if (session) {
      session.metrics.errors.push({
        error: error.message || error,
        timestamp: new Date().toISOString()
      });
    }
  }
  
  getActiveSessions() {
    return Array.from(sessions.values());
  }
  
  getSessionIdBySocket(socket) {
    return socketToSession.get(socket.id);
  }
  
  cleanupExpiredSessions(maxAge = 30 * 60 * 1000) { // 30 minutes
    const now = new Date();
    for (const [sessionId, session] of sessions.entries()) {
      if (now - session.lastActivity > maxAge) {
        sessions.delete(sessionId);
        console.log(`⏰ Cleaned up expired session: ${sessionId}`);
      }
    }
  }
}

// Cleanup expired sessions every 5 minutes
const sessionManager = new SessionManager();
setInterval(() => {
  sessionManager.cleanupExpiredSessions();
}, 5 * 60 * 1000);

module.exports = sessionManager;