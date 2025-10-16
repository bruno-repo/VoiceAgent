const Groq = require('groq-sdk');
const sessionManager = require('./sessionManager');

// Initialize Groq client
console.log('GROQ_API_KEY loaded:', process.env.GROQ_API_KEY ? 'Yes' : 'No');
console.log('GROQ_API_KEY length:', process.env.GROQ_API_KEY ? process.env.GROQ_API_KEY.length : 0);
console.log('GROQ_API_KEY starts with:', process.env.GROQ_API_KEY ? process.env.GROQ_API_KEY.substring(0, 10) + '...' : 'undefined');

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY || 'PLACEHOLDER'
});

class VoiceProcessor {
  constructor() {
    this.audioBuffers = new Map();
    this.processingQueue = new Map();
  }
  
  async processAudioChunk(socket, data) {
    const sessionId = this.getSessionId(socket);
    if (!sessionId) return;
    
    try {
      // Store audio chunk
      if (!this.audioBuffers.has(sessionId)) {
        this.audioBuffers.set(sessionId, []);
      }
      this.audioBuffers.get(sessionId).push(data);
      
      // Process when we have enough audio or user stops speaking
      if (data.isFinal) {
        await this.processCompleteAudio(socket, sessionId);
      }
    } catch (error) {
      console.error('Error processing audio chunk:', error);
      sessionManager.addError(sessionId, error);
      socket.emit('error', { message: 'Failed to process audio' });
    }
  }
  
  async processCompleteAudio(socket, sessionId) {
    const startTime = Date.now();
    const session = sessionManager.getSession(sessionId);
    if (!session) return;
    
    try {
      // Get accumulated audio
      const audioChunks = this.audioBuffers.get(sessionId) || [];
      this.audioBuffers.delete(sessionId);
      
      if (audioChunks.length === 0) return;
      
      // Emit processing state
      socket.emit('processing', { message: 'Processing your request...' });
      
      // Simulate STT processing (in real implementation, use actual STT service)
      const transcript = await this.simulateSTT(audioChunks);
      
      if (!transcript || transcript.trim().length === 0) {
        socket.emit('error', { message: 'Could not understand audio. Please try again.' });
        return;
      }
      
      // Process with LLM
      const response = await this.processWithLLM(session, transcript);
      
      // Update session state
      sessionManager.updateSessionState(sessionId, response.newState, response.context);
      sessionManager.incrementTurnCount(sessionId);
      
      // Calculate latency
      const processingTime = Date.now() - startTime;
      
      // Emit response
      socket.emit('ai-response', {
        transcript,
        response: response.text,
        state: response.newState,
        context: response.context,
        processingTime
      });
      
      // Log metrics
      this.logMetrics(sessionId, startTime, Date.now(), processingTime);
      
    } catch (error) {
      console.error('Error in complete audio processing:', error);
      sessionManager.addError(sessionId, error);
      socket.emit('error', { message: 'Failed to process request' });
    }
  }
  
  async simulateSTT(audioChunks) {
    // Simulate STT processing delay
    await new Promise(resolve => setTimeout(resolve, 50));
    
    // Return mock transcript based on session state
    // In real implementation, this would use actual STT service
    const mockTranscripts = {
      greeting: [
        "the mobile app",
        "our website", 
        "the desktop software",
        "the API service"
      ],
      collecting_product: [
        "it keeps crashing",
        "it's running slow",
        "I can't log in",
        "the upload feature doesn't work"
      ],
      collecting_issue: [
        "high priority",
        "medium priority", 
        "low priority",
        "urgent"
      ],
      collecting_urgency: [
        "yes please",
        "yes",
        "no",
        "submit it"
      ],
      confirming: [
        "yes",
        "no",
        "cancel"
      ]
    };
    
    const randomTranscript = mockTranscripts.greeting[
      Math.floor(Math.random() * mockTranscripts.greeting.length)
    ];
    
    return randomTranscript;
  }
  
  async processWithLLM(session, transcript) {
    try {
      const systemPrompt = this.buildSystemPrompt(session);
      const userPrompt = `User said: "${transcript}"`;
      
      const completion = await groq.chat.completions.create({
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        model: "llama3-8b-8192",
        temperature: 0.7,
        max_tokens: 150
      });
      
      const response = completion.choices[0]?.message?.content || "I didn't understand that. Could you please repeat?";
      
      return this.parseLLMResponse(session, transcript, response);
      
    } catch (error) {
      console.error('Groq API error:', error);
      // Fallback to rule-based responses
      return this.getFallbackResponse(session, transcript);
    }
  }
  
  buildSystemPrompt(session) {
    const { state, context } = session;
    
    const prompts = {
      greeting: `You are a support assistant collecting ticket information. The user just told you what product they're calling about. Acknowledge the product and ask what issue they're experiencing. Keep responses under 20 words.`,
      
      collecting_product: `You are collecting the issue description. The user just described their problem. Acknowledge the issue and ask about urgency level (low/medium/high). Keep responses under 20 words.`,
      
      collecting_issue: `You are collecting urgency level. The user just told you the urgency. Create a ticket summary and ask for confirmation. Format: "I've created ticket #[ID] for [product] with [urgency] priority. Should I submit this now?" Keep responses under 30 words.`,
      
      collecting_urgency: `The user is confirming ticket submission. If they said yes, confirm submission. If no, ask what they'd like to change. Keep responses under 20 words.`,
      
      confirming: `The conversation is complete. Provide final confirmation. Keep responses under 15 words.`
    };
    
    return prompts[state] || prompts.greeting;
  }
  
  parseLLMResponse(session, transcript, response) {
    const { state, context } = session;
    
    // Simple state machine logic
    switch (state) {
      case 'greeting':
        return {
          text: response,
          newState: 'collecting_product',
          context: { ...context, product: transcript }
        };
        
      case 'collecting_product':
        return {
          text: response,
          newState: 'collecting_issue',
          context: { ...context, issue: transcript }
        };
        
      case 'collecting_issue':
        const ticketId = `T-${Math.floor(Math.random() * 10000)}`;
        return {
          text: response,
          newState: 'collecting_urgency',
          context: { ...context, urgency: transcript, ticketId }
        };
        
      case 'collecting_urgency':
        if (transcript.toLowerCase().includes('yes')) {
          return {
            text: "Perfect! Your ticket has been submitted. Our team will contact you within 2 hours for high priority issues.",
            newState: 'complete',
            context: { ...context, submitted: true }
          };
        } else {
          return {
            text: "What would you like to change about the ticket?",
            newState: 'confirming',
            context
          };
        }
        
      default:
        return {
          text: response,
          newState: state,
          context
        };
    }
  }
  
  getFallbackResponse(session, transcript) {
    const { state } = session;
    
    const fallbacks = {
      greeting: "I understand you're having an issue. What product are you calling about today?",
      collecting_product: "What specific issue are you experiencing?",
      collecting_issue: "How urgent is this for you - low, medium, or high?",
      collecting_urgency: "Should I submit this ticket now?",
      confirming: "Thank you for contacting support. Have a great day!"
    };
    
    return {
      text: fallbacks[state] || "I didn't understand that. Could you please repeat?",
      newState: state,
      context: session.context
    };
  }
  
  async logMetrics(sessionId, startTime, endTime, processingTime) {
    try {
      const response = await fetch(`http://localhost:${process.env.PORT || 3001}/api/voice/metrics`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          speechEndTime: startTime,
          responseStartTime: endTime,
          latencyMs: processingTime,
          processingSteps: {
            stt: 50,
            llm: processingTime - 50,
            tts: 0 // Browser TTS
          }
        })
      });
    } catch (error) {
      console.error('Failed to log metrics:', error);
    }
  }
  
  getSessionId(socket) {
    // Get session ID from socket data or session manager
    return socket.sessionId || sessionManager.getSessionIdBySocket(socket);
  }
  
  handleVoiceCommand(socket, command) {
    const sessionId = this.getSessionId(socket);
    if (!sessionId) return;
    
    switch (command.type) {
      case 'start-recording':
        socket.emit('recording-started');
        break;
      case 'stop-recording':
        socket.emit('recording-stopped');
        break;
      case 'interrupt':
        // Stop current AI response
        socket.emit('interrupted');
        break;
    }
  }
}

module.exports = new VoiceProcessor();