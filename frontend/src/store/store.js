import { configureStore } from '@reduxjs/toolkit'
import voiceReducer from './reducers/voiceReducer'

export const store = configureStore({
  reducer: {
    voice: voiceReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [
          'voice/setAudioStream', 
          'voice/setSocket',
          'voice/initializeSession/fulfilled',
          'voice/initializeSession/pending',
          'voice/initializeSession/rejected'
        ],
        ignoredPaths: [
          'voice.audioStream', 
          'voice.socket',
          'voice.socket.connected',
          'voice.socket.id',
          'voice.socket.emit',
          'voice.socket.on',
          'voice.socket.off'
        ]
      },
      thunk: {
        extraArgument: {}
      }
    })
})