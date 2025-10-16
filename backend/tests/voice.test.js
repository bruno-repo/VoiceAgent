const request = require('supertest');
const { app } = require('../server');

describe('Voice API Endpoints', () => {
  test('POST /api/voice/session should create a new session', async () => {
    const response = await request(app)
      .post('/api/voice/session')
      .expect(200);
    
    expect(response.body).toHaveProperty('sessionId');
    expect(response.body).toHaveProperty('wsUrl');
    expect(response.body).toHaveProperty('token');
    expect(response.body).toHaveProperty('timestamp');
    expect(typeof response.body.sessionId).toBe('string');
  });
  
  test('GET /health should return healthy status', async () => {
    const response = await request(app)
      .get('/health')
      .expect(200);
    
    expect(response.body).toHaveProperty('status', 'healthy');
    expect(response.body).toHaveProperty('timestamp');
    expect(response.body).toHaveProperty('uptime');
  });
  
  test('POST /api/voice/metrics should log metrics', async () => {
    const metrics = {
      sessionId: 'test-session-123',
      speechEndTime: Date.now(),
      responseStartTime: Date.now() + 100,
      latencyMs: 100,
      processingSteps: {
        stt: 50,
        llm: 30,
        tts: 20
      }
    };
    
    const response = await request(app)
      .post('/api/voice/metrics')
      .send(metrics)
      .expect(200);
    
    expect(response.body).toHaveProperty('success', true);
    expect(response.body).toHaveProperty('metric');
    expect(response.body).toHaveProperty('totalMetrics');
  });
  
  test('GET /api/voice/metrics/session/:sessionId should return session metrics', async () => {
    const sessionId = 'test-session-123';
    
    const response = await request(app)
      .get(`/api/voice/metrics/session/${sessionId}`)
      .expect(200);
    
    expect(response.body).toHaveProperty('sessionId', sessionId);
    expect(response.body).toHaveProperty('metrics');
    expect(response.body).toHaveProperty('summary');
  });
});