import React, { useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import voiceSlice from './store/slices/voiceSlice'
import { initializeVoiceSessionThunk } from './store/thunks/voiceThunks'
import { socketManager } from './services/socketManager'

const {
  setConnected, 
  setSessionId, 
  setError,
  clearError,
  resetConversation
} = voiceSlice.actions
import VoiceInterface from './components/VoiceInterface'
import ConversationLog from './components/ConversationLog'
import MetricsDisplay from './components/MetricsDisplay'
import ErrorDisplay from './components/ErrorDisplay'
import { setupSocketListeners } from './services/voiceService'

function App() {
  const dispatch = useDispatch()
  const { isConnected, sessionId, error, isInitializing } = useSelector(state => state.voice)

  useEffect(() => {
    // Initialize voice session on app load
    dispatch(initializeVoiceSessionThunk())
    
    // Cleanup on unmount
    return () => {
      socketManager.disconnect()
    }
  }, [dispatch])

  // Set up socket listeners when connected
  useEffect(() => {
    if (isConnected) {
      setupSocketListeners(dispatch, {
        setConnected,
        setConversationState: voiceSlice.actions.setConversationState,
        updateContext: voiceSlice.actions.updateContext,
        addMessage: voiceSlice.actions.addMessage,
        setLatency: voiceSlice.actions.setLatency,
        incrementTurnCount: voiceSlice.actions.incrementTurnCount,
        setError
      })
    }
  }, [isConnected, dispatch])

  const handleStartNewConversation = () => {
    dispatch(clearError())
    dispatch(resetConversation())
    dispatch(initializeVoiceSessionThunk())
  }

  return (
    <div className="voice-container">
      <div className="voice-card">
        <h1>🎤 Voice AI Assistant</h1>
        <p style={{ marginBottom: '2rem', color: '#666' }}>
          Real-time support ticket collection with voice interaction
        </p>
        
        {error && <ErrorDisplay error={error} onRetry={handleStartNewConversation} />}
        
        {isInitializing ? (
          <div style={{ textAlign: 'center', padding: '2rem' }}>
            <div className="loading-spinner" style={{ margin: '0 auto 1rem' }}></div>
            <p>Initializing voice session...</p>
          </div>
        ) : (
          <VoiceInterface />
        )}
        
        <ConversationLog />
        
        <MetricsDisplay />
        
        {sessionId && (
          <div style={{ marginTop: '2rem', fontSize: '0.9rem', color: '#666' }}>
            Session: {sessionId.substring(0, 8)}...
            {isConnected && <span style={{ color: '#00b894', marginLeft: '1rem' }}>● Connected</span>}
          </div>
        )}
      </div>
    </div>
  )
}

export default App