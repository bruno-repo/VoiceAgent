import React, { useState, useRef, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import voiceSlice from '../store/slices/voiceSlice'

// Debug: Check if voiceSlice and actions are properly imported
console.log('VoiceInterface voiceSlice:', {
  voiceSlice: typeof voiceSlice,
  actions: typeof voiceSlice.actions,
  actionsObject: voiceSlice.actions,
  hasActions: !!voiceSlice.actions,
  actionKeys: voiceSlice.actions ? Object.keys(voiceSlice.actions) : 'no actions',
  sliceName: voiceSlice.name,
  sliceReducer: typeof voiceSlice.reducer,
  fullVoiceSlice: voiceSlice
})

// Get actions from the slice with fallback
let setRecording, setProcessing, setSpeaking, setAudioStream, setAudioLevel, setVisualizing, setError

if (voiceSlice.actions) {
  ({
    setRecording, 
    setProcessing, 
    setSpeaking,
    setAudioStream,
    setAudioLevel,
    setVisualizing,
    setError
  } = voiceSlice.actions)
} else {
  console.error('voiceSlice.actions is undefined!')
  console.error('Full voiceSlice object:', voiceSlice)
  // Create fallback actions to prevent crashes
  setRecording = (payload) => ({ type: 'voice/setRecording', payload })
  setProcessing = (payload) => ({ type: 'voice/setProcessing', payload })
  setSpeaking = (payload) => ({ type: 'voice/setSpeaking', payload })
  setAudioStream = (payload) => ({ type: 'voice/setAudioStream', payload })
  setAudioLevel = (payload) => ({ type: 'voice/setAudioLevel', payload })
  setVisualizing = (payload) => ({ type: 'voice/setVisualizing', payload })
  setError = (payload) => ({ type: 'voice/setError', payload })
}

// Debug: Check if actions are properly imported
console.log('VoiceInterface actions:', {
  setRecording: typeof setRecording,
  setProcessing: typeof setProcessing,
  setSpeaking: typeof setSpeaking,
  setAudioStream: typeof setAudioStream,
  setAudioLevel: typeof setAudioLevel,
  setVisualizing: typeof setVisualizing,
  setError: typeof setError
})
import { 
  startAudioRecording, 
  stopAudioRecording, 
  processAudioStream,
  sendAudioChunk,
  sendVoiceCommand,
  speakText
} from '../services/voiceService'
import { socketManager } from '../services/socketManager'
import { Mic, MicOff, Square, Volume2 } from 'lucide-react'

const VoiceInterface = () => {
  const dispatch = useDispatch()
  const { 
    isConnected, 
    isRecording, 
    isProcessing, 
    isSpeaking,
    conversationState,
    audioLevel
  } = useSelector(state => state.voice)
  
  const [audioStream, setLocalAudioStream] = useState(null)
  const [audioProcessor, setAudioProcessor] = useState(null)
  const [isInterrupting, setIsInterrupting] = useState(false)
  
  const audioContextRef = useRef(null)
  const processorRef = useRef(null)
  const animationFrameRef = useRef(null)

  useEffect(() => {
    // Cleanup on unmount
    return () => {
      if (audioStream) {
        stopAudioRecording(audioStream)
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close()
      }
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current)
      }
    }
  }, [audioStream])

  const startRecording = async () => {
    try {
      if (!isConnected || !socketManager.isConnected()) {
        if (setError) {
          dispatch(setError('Not connected to voice server'))
        }
        return
      }

      console.log('Starting recording...', voiceSlice.actions)

      const stream = await startAudioRecording()
      setLocalAudioStream(stream)
      console.log('About to dispatch setAudioStream:', typeof setAudioStream)
      if (setAudioStream) {
        dispatch(setAudioStream(stream))
      } else {
        console.error('setAudioStream is undefined!')
      }
      
      // Set up audio processing
      const { audioContext, processor } = processAudioStream(stream, (audioData) => {
        // Send audio data to server
        sendAudioChunk(audioData, false)
        
        // Calculate audio level for visualization
        const level = calculateAudioLevel(audioData)
        console.log('About to dispatch setAudioLevel:', typeof setAudioLevel)
        if (setAudioLevel) {
          dispatch(setAudioLevel(level))
        } else {
          console.error('setAudioLevel is undefined!')
        }
      })
      
      audioContextRef.current = audioContext
      processorRef.current = processor
      setAudioProcessor(processor)
      
      console.log('About to dispatch setRecording:', typeof setRecording)
      if (setRecording) {
        dispatch(setRecording(true))
      } else {
        console.error('setRecording is undefined!')
      }
      console.log('About to dispatch setVisualizing:', typeof setVisualizing)
      if (setVisualizing) {
        dispatch(setVisualizing(true))
      } else {
        console.error('setVisualizing is undefined!')
      }
      sendVoiceCommand('start-recording')
      
      // Start audio level monitoring
      startAudioLevelMonitoring()
      
    } catch (error) {
      console.error('Failed to start recording:', error)
      if (setError) {
        dispatch(setError(error.message))
      } else {
        console.error('setError is undefined!')
      }
    }
  }

  const stopRecording = () => {
    if (audioStream) {
      stopAudioRecording(audioStream)
      setLocalAudioStream(null)
      if (setAudioStream) {
        dispatch(setAudioStream(null))
      }
    }
    
    if (processorRef.current) {
      processorRef.current.disconnect()
      processorRef.current = null
    }
    
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close()
      audioContextRef.current = null
    }
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current)
    }
    
    if (setRecording) {
      dispatch(setRecording(false))
    }
    if (setProcessing) {
      dispatch(setProcessing(true))
    }
    if (setVisualizing) {
      dispatch(setVisualizing(false))
    }
    if (setAudioLevel) {
      dispatch(setAudioLevel(0))
    }
    
    // Send final audio chunk
    if (socketManager.isConnected()) {
      sendAudioChunk(null, true)
      sendVoiceCommand('stop-recording')
    }
    
    // Simulate processing time
    setTimeout(() => {
      if (setProcessing) {
        dispatch(setProcessing(false))
      }
    }, 1000)
  }

  const interruptAI = () => {
    if (isSpeaking && socketManager.isConnected()) {
      setIsInterrupting(true)
      window.speechSynthesis.cancel()
      sendVoiceCommand('interrupt')
      
      setTimeout(() => {
        setIsInterrupting(false)
      }, 500)
    }
  }

  const calculateAudioLevel = (audioData) => {
    let sum = 0
    for (let i = 0; i < audioData.length; i++) {
      sum += Math.abs(audioData[i])
    }
    return sum / audioData.length
  }

  const startAudioLevelMonitoring = () => {
    const monitor = () => {
      if (isRecording) {
        animationFrameRef.current = requestAnimationFrame(monitor)
      }
    }
    monitor()
  }

  const getButtonState = () => {
    if (isInterrupting) return 'interrupting'
    if (isSpeaking) return 'speaking'
    if (isProcessing) return 'processing'
    if (isRecording) return 'listening'
    return 'idle'
  }

  const getButtonIcon = () => {
    const state = getButtonState()
    switch (state) {
      case 'listening':
        return <Mic className="w-8 h-8" />
      case 'processing':
        return <div className="loading-spinner" />
      case 'speaking':
        return <Volume2 className="w-8 h-8" />
      case 'interrupting':
        return <Square className="w-8 h-8" />
      default:
        return <MicOff className="w-8 h-8" />
    }
  }

  const getButtonText = () => {
    const state = getButtonState()
    switch (state) {
      case 'listening':
        return 'Listening...'
      case 'processing':
        return 'Processing...'
      case 'speaking':
        return 'AI Speaking'
      case 'interrupting':
        return 'Interrupting...'
      default:
        return 'Start Voice Chat'
    }
  }

  const handleButtonClick = () => {
    if (isSpeaking) {
      interruptAI()
    } else if (isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }

  const handleKeyPress = (event) => {
    if (event.code === 'Space' && !event.repeat) {
      event.preventDefault()
      handleButtonClick()
    }
  }

  useEffect(() => {
    document.addEventListener('keydown', handleKeyPress)
    return () => document.removeEventListener('keydown', handleKeyPress)
  }, [isRecording, isSpeaking])

  return (
    <div className="voice-interface">
      <button
        className={`voice-button ${getButtonState()}`}
        onClick={handleButtonClick}
        disabled={!isConnected || isProcessing}
        aria-label={getButtonText()}
      >
        {getButtonIcon()}
      </button>
      
      <div className="status-text">
        {getButtonText()}
      </div>
      
      {isRecording && (
        <div className="waveform">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="waveform-bar"
              style={{
                height: `${20 + (audioLevel * 20)}px`,
                animationDelay: `${i * 0.1}s`
              }}
            />
          ))}
        </div>
      )}
      
      <div style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#666' }}>
        Press <kbd style={{ 
          background: '#f0f0f0', 
          padding: '2px 6px', 
          borderRadius: '4px',
          fontSize: '0.8rem'
        }}>Space</kbd> to start/stop recording
      </div>
    </div>
  )
}

export default VoiceInterface