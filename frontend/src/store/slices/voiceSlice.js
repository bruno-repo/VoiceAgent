import { createSlice } from '@reduxjs/toolkit'

const initialState = {
  // Connection state
  isConnected: false,
  sessionId: null,
  socket: null,
  
  // Voice state
  isRecording: false,
  isProcessing: false,
  isSpeaking: false,
  audioStream: null,
  
  // Conversation state
  conversationState: 'idle', // idle, greeting, collecting_product, collecting_issue, collecting_urgency, confirming, complete
  context: {
    product: null,
    issue: null,
    urgency: null,
    ticketId: null
  },
  
  // Performance metrics
  latency: 0,
  turnCount: 0,
  errors: [],
  
  // UI state
  messages: [],
  statusText: 'Click to start voice chat',
  error: null,
  
  // Audio visualization
  audioLevel: 0,
  isVisualizing: false,
  
  // Loading states
  isInitializing: false
}

const voiceSlice = createSlice({
  name: 'voice',
  initialState,
  reducers: {
    // Connection actions
    setConnected: (state, action) => {
      state.isConnected = action.payload
    },
    
    setSessionId: (state, action) => {
      state.sessionId = action.payload
    },
    
    setSocket: (state, action) => {
      state.socket = action.payload
    },
    
    // Voice actions
    setRecording: (state, action) => {
      state.isRecording = action.payload
      if (action.payload) {
        state.statusText = 'Listening...'
      }
    },
    
    setProcessing: (state, action) => {
      state.isProcessing = action.payload
      if (action.payload) {
        state.statusText = 'Processing...'
      }
    },
    
    setSpeaking: (state, action) => {
      state.isSpeaking = action.payload
      if (action.payload) {
        state.statusText = 'AI is speaking...'
      }
    },
    
    setAudioStream: (state, action) => {
      state.audioStream = action.payload
    },
    
    // Conversation actions
    setConversationState: (state, action) => {
      state.conversationState = action.payload
    },
    
    updateContext: (state, action) => {
      state.context = { ...state.context, ...action.payload }
    },
    
    addMessage: (state, action) => {
      state.messages.push({
        id: Date.now(),
        timestamp: new Date().toISOString(),
        ...action.payload
      })
    },
    
    // Performance actions
    setLatency: (state, action) => {
      state.latency = action.payload
    },
    
    incrementTurnCount: (state) => {
      state.turnCount += 1
    },
    
    addError: (state, action) => {
      state.errors.push({
        id: Date.now(),
        timestamp: new Date().toISOString(),
        message: action.payload
      })
    },
    
    // UI actions
    setStatusText: (state, action) => {
      state.statusText = action.payload
    },
    
    setError: (state, action) => {
      state.error = action.payload
    },
    
    clearError: (state) => {
      state.error = null
    },
    
    // Audio visualization
    setAudioLevel: (state, action) => {
      state.audioLevel = action.payload
    },
    
    setVisualizing: (state, action) => {
      state.isVisualizing = action.payload
    },
    
    // Reset actions
    resetConversation: (state) => {
      state.conversationState = 'idle'
      state.context = {
        product: null,
        issue: null,
        urgency: null,
        ticketId: null
      }
      state.messages = []
      state.turnCount = 0
      state.errors = []
      state.statusText = 'Click to start voice chat'
    },
    
    resetAll: () => initialState
  },
  extraReducers: (builder) => {
    // Thunk reducers will be handled separately
  }
})

export default voiceSlice