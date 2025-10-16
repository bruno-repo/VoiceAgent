import io from 'socket.io-client'
import { socketManager } from './socketManager'

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'

export const initializeVoiceSession = async () => {
  try {
    // Create new voice session
    const response = await fetch(`${BACKEND_URL}/api/voice/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      }
    })
    
    if (!response.ok) {
      throw new Error(`Failed to create session: ${response.statusText}`)
    }
    
    const { sessionId, wsUrl, token } = await response.json()
    
    // Connect to WebSocket
    const socket = io(BACKEND_URL, {
      auth: { token },
      transports: ['websocket']
    })
    
    // Wait for connection before joining session
    await new Promise((resolve, reject) => {
      socket.on('connect', () => {
        console.log('🔌 Connected to voice server')
        resolve()
      })
      
      socket.on('connect_error', (error) => {
        console.error('❌ Connection failed:', error)
        reject(error)
      })
      
      // Timeout after 5 seconds
      setTimeout(() => {
        reject(new Error('Connection timeout'))
      }, 5000)
    })
    
    // Store socket in manager
    socketManager.setSocket(socket)
    
    // Join the session
    socket.emit('join-session', sessionId)
    
    console.log(`🎤 Voice session initialized: ${sessionId}`)
    
    return {
      sessionId,
      token
    }
    
  } catch (error) {
    console.error('Failed to initialize voice session:', error)
    throw error
  }
}

export const setupSocketListeners = (dispatch, actions) => {
  const socket = socketManager.getSocket()
  const {
    setConnected,
    setConversationState,
    updateContext,
    addMessage,
    setLatency,
    incrementTurnCount,
    setError
  } = actions

  socket.on('connect', () => {
    console.log('🔌 Connected to voice server')
    dispatch(setConnected(true))
  })
  
  socket.on('disconnect', () => {
    console.log('🔌 Disconnected from voice server')
    dispatch(setConnected(false))
  })
  
  socket.on('session-joined', (data) => {
    console.log('📝 Joined session:', data)
    dispatch(setConversationState(data.state))
    dispatch(updateContext(data.context))
  })
  
  socket.on('state-update', (data) => {
    console.log('🔄 State updated:', data)
    dispatch(setConversationState(data.state))
    dispatch(updateContext(data.context))
  })
  
  socket.on('ai-response', (data) => {
    console.log('🤖 AI Response:', data)
    
    // Add user message
    dispatch(addMessage({
      type: 'user',
      text: data.transcript,
      timestamp: new Date().toISOString()
    }))
    
    // Add AI message
    dispatch(addMessage({
      type: 'ai',
      text: data.response,
      timestamp: new Date().toISOString()
    }))
    
    // Update state and context
    dispatch(setConversationState(data.state))
    dispatch(updateContext(data.context))
    dispatch(setLatency(data.processingTime))
    dispatch(incrementTurnCount())
    
    // Speak the response
    speakText(data.response)
  })
  
  socket.on('processing', (data) => {
    console.log('⚙️ Processing:', data)
  })
  
  socket.on('error', (data) => {
    console.error('❌ Socket error:', data)
    dispatch(setError(data.message || 'An error occurred'))
  })
  
  socket.on('recording-started', () => {
    console.log('🎤 Recording started')
  })
  
  socket.on('recording-stopped', () => {
    console.log('🎤 Recording stopped')
  })
  
  socket.on('interrupted', () => {
    console.log('⏹️ AI response interrupted')
  })
}

export const sendAudioChunk = (audioData, isFinal = false) => {
  const socket = socketManager.getSocket()
  if (socket && socket.connected) {
    socket.emit('audio-chunk', {
      data: audioData,
      isFinal,
      timestamp: Date.now()
    })
  }
}

export const sendVoiceCommand = (command) => {
  const socket = socketManager.getSocket()
  if (socket && socket.connected) {
    socket.emit('voice-command', {
      type: command,
      timestamp: Date.now()
    })
  }
}

// Browser TTS implementation
export const speakText = (text) => {
  if ('speechSynthesis' in window) {
    // Cancel any ongoing speech
    window.speechSynthesis.cancel()
    
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.rate = 1.0
    utterance.pitch = 1.0
    utterance.volume = 0.8
    
    // Use a more natural voice if available
    const voices = window.speechSynthesis.getVoices()
    const preferredVoice = voices.find(voice => 
      voice.name.includes('Google') || 
      voice.name.includes('Microsoft') ||
      voice.lang.startsWith('en')
    )
    
    if (preferredVoice) {
      utterance.voice = preferredVoice
    }
    
    window.speechSynthesis.speak(utterance)
    
    return utterance
  } else {
    console.warn('Speech synthesis not supported')
  }
}

// Audio recording utilities
export const startAudioRecording = async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ 
      audio: {
        sampleRate: 16000,
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true
      } 
    })
    
    return stream
  } catch (error) {
    console.error('Failed to access microphone:', error)
    throw new Error('Microphone access denied. Please allow microphone permissions.')
  }
}

export const stopAudioRecording = (stream) => {
  if (stream) {
    stream.getTracks().forEach(track => track.stop())
  }
}

// Audio processing utilities
export const processAudioStream = (stream, onAudioData) => {
  const audioContext = new (window.AudioContext || window.webkitAudioContext)({
    sampleRate: 16000
  })
  
  const source = audioContext.createMediaStreamSource(stream)
  const processor = audioContext.createScriptProcessor(4096, 1, 1)
  
  processor.onaudioprocess = (event) => {
    const inputBuffer = event.inputBuffer
    const inputData = inputBuffer.getChannelData(0)
    
    // Convert float32 to int16
    const int16Data = new Int16Array(inputData.length)
    for (let i = 0; i < inputData.length; i++) {
      int16Data[i] = Math.max(-32768, Math.min(32767, inputData[i] * 32768))
    }
    
    onAudioData(int16Data)
  }
  
  source.connect(processor)
  processor.connect(audioContext.destination)
  
  return { audioContext, processor }
}