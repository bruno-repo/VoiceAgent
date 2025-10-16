import React, { useState, useRef, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import voiceSlice from '../store/slices/voiceSlice'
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

const VoiceInterfaceSimple = () => {
  const dispatch = useDispatch()
  const { 
    isConnected, 
    isRecording, 
    isProcessing, 
    isSpeaking,
    conversationState,
    audioLevel
  } = useSelector(state => state.voice)
  
  const [audioStream, setAudioStreamState] = useState(null)
  
  // Use actions directly
  const actions = voiceSlice.actions

  const startRecording = async () => {
    try {
      if (!isConnected || !socketManager.isConnected()) {
        dispatch(actions.setError('Not connected to voice server'))
        return
      }

      const stream = await startAudioRecording()
      setAudioStreamState(stream)
      dispatch(actions.setAudioStream(stream))
      
      const { audioContext, processor } = processAudioStream(stream, (audioData) => {
        sendAudioChunk(audioData, false)
        const level = calculateAudioLevel(audioData)
        dispatch(actions.setAudioLevel(level))
      })
      
      dispatch(actions.setRecording(true))
      dispatch(actions.setVisualizing(true))
      sendVoiceCommand('start-recording')
      
    } catch (error) {
      console.error('Failed to start recording:', error)
      dispatch(actions.setError(error.message))
    }
  }

  const calculateAudioLevel = (audioData) => {
    let sum = 0
    for (let i = 0; i < audioData.length; i++) {
      sum += Math.abs(audioData[i])
    }
    return sum / audioData.length
  }

  return (
    <div className="voice-interface">
      <button
        className="voice-button"
        onClick={startRecording}
        disabled={!isConnected}
      >
        <Mic className="w-8 h-8" />
      </button>
      
      <div className="status-text">
        {isConnected ? 'Click to start' : 'Connecting...'}
      </div>
    </div>
  )
}

export default VoiceInterfaceSimple