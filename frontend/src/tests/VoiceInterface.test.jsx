import { render, screen, fireEvent } from '@testing-library/react'
import { Provider } from 'react-redux'
import { configureStore } from '@reduxjs/toolkit'
import VoiceInterface from '../components/VoiceInterface'
import voiceSlice from '../store/slices/voiceSlice'

// Mock the voice service
jest.mock('../services/voiceService', () => ({
  startAudioRecording: jest.fn(() => Promise.resolve(new MediaStream())),
  stopAudioRecording: jest.fn(),
  processAudioStream: jest.fn(() => ({ audioContext: {}, processor: {} })),
  sendAudioChunk: jest.fn(),
  sendVoiceCommand: jest.fn(),
  speakText: jest.fn()
}))

const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      voice: voiceSlice.reducer
    },
    preloadedState: {
      voice: {
        isConnected: true,
        socket: { emit: jest.fn() },
        isRecording: false,
        isProcessing: false,
        isSpeaking: false,
        conversationState: 'idle',
        context: {},
        latency: 0,
        turnCount: 0,
        errors: [],
        messages: [],
        statusText: 'Click to start voice chat',
        error: null,
        audioLevel: 0,
        isVisualizing: false,
        ...initialState
      }
    }
  })
}

const renderWithProvider = (component, initialState = {}) => {
  const store = createMockStore(initialState)
  return render(
    <Provider store={store}>
      {component}
    </Provider>
  )
}

describe('VoiceInterface Component', () => {
  test('renders voice button with correct initial state', () => {
    renderWithProvider(<VoiceInterface />)
    
    const button = screen.getByRole('button')
    expect(button).toBeInTheDocument()
    expect(button).toHaveTextContent('Start Voice Chat')
  })
  
  test('shows listening state when recording', () => {
    renderWithProvider(<VoiceInterface />, {
      isRecording: true
    })
    
    expect(screen.getByText('Listening...')).toBeInTheDocument()
  })
  
  test('shows processing state when processing', () => {
    renderWithProvider(<VoiceInterface />, {
      isProcessing: true
    })
    
    expect(screen.getByText('Processing...')).toBeInTheDocument()
  })
  
  test('shows speaking state when AI is speaking', () => {
    renderWithProvider(<VoiceInterface />, {
      isSpeaking: true
    })
    
    expect(screen.getByText('AI Speaking')).toBeInTheDocument()
  })
  
  test('displays keyboard shortcut instructions', () => {
    renderWithProvider(<VoiceInterface />)
    
    expect(screen.getByText(/Press.*Space.*to start/)).toBeInTheDocument()
  })
  
  test('shows waveform when recording', () => {
    renderWithProvider(<VoiceInterface />, {
      isRecording: true,
      isVisualizing: true
    })
    
    const waveform = document.querySelector('.waveform')
    expect(waveform).toBeInTheDocument()
  })
})