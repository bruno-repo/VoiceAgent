import { createAsyncThunk } from '@reduxjs/toolkit'
import { initializeVoiceSession } from '../../services/voiceService'

// Async thunk for initializing voice session
export const initializeVoiceSessionThunk = createAsyncThunk(
  'voice/initializeSession',
  async (_, { rejectWithValue }) => {
    try {
      console.log('🔄 Starting voice session initialization...')
      const result = await initializeVoiceSession()
      console.log('✅ Voice session initialized:', result)
      return result
    } catch (error) {
      console.error('❌ Voice session initialization failed:', error)
      return rejectWithValue(error.message || 'Failed to initialize voice session')
    }
  }
)