const express = require('express');
const { v4: uuidv4 } = require('uuid');
const jwt = require('jsonwebtoken');
const router = express.Router();

// Initialize a new voice session
router.post('/session', async (req, res) => {
  try {
    const sessionId = uuidv4();
    const token = jwt.sign(
      { sessionId, timestamp: Date.now() },
      process.env.JWT_SECRET || 'fallback-secret',
      { expiresIn: '1h' }
    );
    
    const wsUrl = `ws://localhost:${process.env.PORT || 3001}`;
    
    res.json({
      sessionId,
      wsUrl,
      token,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ 
      error: 'Failed to create voice session',
      message: error.message 
    });
  }
});

// Get session status
router.get('/session/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  
  // In a real implementation, you'd check session state from database
  res.json({
    sessionId,
    status: 'active',
    timestamp: new Date().toISOString()
  });
});

// End session
router.delete('/session/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  
  // Clean up session resources
  res.json({
    sessionId,
    status: 'ended',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;