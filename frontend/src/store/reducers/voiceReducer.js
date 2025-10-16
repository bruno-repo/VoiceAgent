import { combineReducers } from '@reduxjs/toolkit'
import voiceSlice from '../slices/voiceSlice'
import { initializeVoiceSessionThunk } from '../thunks/voiceThunks'

// Create a reducer that handles both the slice and the async thunk
const voiceReducer = (state = voiceSlice.getInitialState(), action) => {
  // Handle async thunk actions
  if (action.type === initializeVoiceSessionThunk.pending.type) {
    return {
      ...state,
      isInitializing: true,
      error: null
    }
  }
  
  if (action.type === initializeVoiceSessionThunk.fulfilled.type) {
    return {
      ...state,
      isInitializing: false,
      sessionId: action.payload.sessionId,
      // Don't store socket in state to avoid circular references
      isConnected: true
    }
  }
  
  if (action.type === initializeVoiceSessionThunk.rejected.type) {
    return {
      ...state,
      isInitializing: false,
      error: action.payload
    }
  }
  
  // Handle regular slice actions
  return voiceSlice.reducer(state, action)
}

export default voiceReducer