const express = require('express');
const router = express.Router();

// Store metrics in memory (in production, use a database)
const metricsStore = new Map();

// Log latency measurements
router.post('/', (req, res) => {
  try {
    const {
      sessionId,
      speechEndTime,
      responseStartTime,
      latencyMs,
      processingSteps
    } = req.body;
    
    if (!sessionId || !latencyMs) {
      return res.status(400).json({ 
        error: 'Missing required fields: sessionId, latencyMs' 
      });
    }
    
    const metric = {
      sessionId,
      speechEndTime,
      responseStartTime,
      latencyMs,
      processingSteps,
      timestamp: new Date().toISOString()
    };
    
    // Store metric
    if (!metricsStore.has(sessionId)) {
      metricsStore.set(sessionId, []);
    }
    metricsStore.get(sessionId).push(metric);
    
    console.log(`📊 Latency metric logged: ${latencyMs}ms for session ${sessionId}`);
    
    res.json({ 
      success: true, 
      metric,
      totalMetrics: metricsStore.get(sessionId).length
    });
  } catch (error) {
    console.error('Error logging metrics:', error);
    res.status(500).json({ 
      error: 'Failed to log metrics',
      message: error.message 
    });
  }
});

// Get metrics for a session
router.get('/session/:sessionId', (req, res) => {
  const { sessionId } = req.params;
  const sessionMetrics = metricsStore.get(sessionId) || [];
  
  const avgLatency = sessionMetrics.length > 0 
    ? sessionMetrics.reduce((sum, m) => sum + m.latencyMs, 0) / sessionMetrics.length
    : 0;
  
  res.json({
    sessionId,
    metrics: sessionMetrics,
    summary: {
      totalInteractions: sessionMetrics.length,
      averageLatency: Math.round(avgLatency),
      minLatency: sessionMetrics.length > 0 ? Math.min(...sessionMetrics.map(m => m.latencyMs)) : 0,
      maxLatency: sessionMetrics.length > 0 ? Math.max(...sessionMetrics.map(m => m.latencyMs)) : 0
    }
  });
});

// Get all metrics (for dashboard)
router.get('/', (req, res) => {
  const allMetrics = Array.from(metricsStore.entries()).map(([sessionId, metrics]) => ({
    sessionId,
    metrics,
    summary: {
      totalInteractions: metrics.length,
      averageLatency: metrics.length > 0 
        ? Math.round(metrics.reduce((sum, m) => sum + m.latencyMs, 0) / metrics.length)
        : 0
    }
  }));
  
  res.json({
    totalSessions: allMetrics.length,
    sessions: allMetrics
  });
});

module.exports = router;