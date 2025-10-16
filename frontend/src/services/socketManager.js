// Socket manager to handle socket connections outside of Redux state
class SocketManager {
  constructor() {
    this.socket = null
    this.listeners = new Map()
  }

  setSocket(socket) {
    this.socket = socket
  }

  getSocket() {
    return this.socket
  }

  isConnected() {
    return this.socket && this.socket.connected
  }

  emit(event, data) {
    if (this.socket && this.socket.connected) {
      this.socket.emit(event, data)
    }
  }

  on(event, callback) {
    if (this.socket) {
      this.socket.on(event, callback)
      // Store listener for cleanup
      if (!this.listeners.has(event)) {
        this.listeners.set(event, [])
      }
      this.listeners.get(event).push(callback)
    }
  }

  off(event, callback) {
    if (this.socket) {
      this.socket.off(event, callback)
      // Remove from stored listeners
      if (this.listeners.has(event)) {
        const callbacks = this.listeners.get(event)
        const index = callbacks.indexOf(callback)
        if (index > -1) {
          callbacks.splice(index, 1)
        }
      }
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect()
      this.socket = null
      this.listeners.clear()
    }
  }
}

// Export singleton instance
export const socketManager = new SocketManager()