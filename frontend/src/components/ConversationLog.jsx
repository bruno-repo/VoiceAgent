import React from 'react'
import { useSelector } from 'react-redux'
import { MessageCircle, User, Bot } from 'lucide-react'

const ConversationLog = () => {
  const { messages, conversationState, context } = useSelector(state => state.voice)

  if (messages.length === 0) {
    return null
  }

  const getStateDescription = (state) => {
    const descriptions = {
      greeting: 'Collecting product information',
      collecting_product: 'Collecting issue description',
      collecting_issue: 'Collecting urgency level',
      collecting_urgency: 'Confirming ticket details',
      confirming: 'Finalizing ticket',
      complete: 'Ticket completed'
    }
    return descriptions[state] || state
  }

  const getContextSummary = () => {
    const parts = []
    if (context.product) parts.push(`Product: ${context.product}`)
    if (context.issue) parts.push(`Issue: ${context.issue}`)
    if (context.urgency) parts.push(`Urgency: ${context.urgency}`)
    if (context.ticketId) parts.push(`Ticket: ${context.ticketId}`)
    return parts.join(' • ')
  }

  return (
    <div className="conversation-section">
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        marginBottom: '1rem',
        fontSize: '0.9rem',
        color: '#666'
      }}>
        <MessageCircle className="w-4 h-4" style={{ marginRight: '0.5rem' }} />
        Conversation Log
        {conversationState !== 'idle' && (
          <span style={{ 
            marginLeft: '1rem', 
            padding: '2px 8px', 
            background: '#e3f2fd', 
            borderRadius: '12px',
            fontSize: '0.8rem'
          }}>
            {getStateDescription(conversationState)}
          </span>
        )}
      </div>

      {context && Object.values(context).some(value => value) && (
        <div style={{
          background: '#f8f9fa',
          padding: '0.75rem',
          borderRadius: '8px',
          marginBottom: '1rem',
          fontSize: '0.85rem',
          color: '#555'
        }}>
          <strong>Ticket Summary:</strong> {getContextSummary()}
        </div>
      )}

      <div className="conversation-log">
        {messages.map((message) => (
          <div key={message.id} className={`message ${message.type}`}>
            <div style={{ 
              display: 'flex', 
              alignItems: 'flex-start',
              marginBottom: '0.5rem'
            }}>
              {message.type === 'user' ? (
                <User className="w-4 h-4" style={{ 
                  marginRight: '0.5rem', 
                  marginTop: '0.1rem',
                  color: '#1976d2'
                }} />
              ) : (
                <Bot className="w-4 h-4" style={{ 
                  marginRight: '0.5rem', 
                  marginTop: '0.1rem',
                  color: '#7b1fa2'
                }} />
              )}
              <div style={{ flex: 1 }}>
                <div style={{ 
                  fontWeight: '500',
                  marginBottom: '0.25rem',
                  color: message.type === 'user' ? '#1976d2' : '#7b1fa2'
                }}>
                  {message.type === 'user' ? 'You' : 'AI Assistant'}
                </div>
                <div>{message.text}</div>
                <div style={{ 
                  fontSize: '0.75rem', 
                  color: '#999',
                  marginTop: '0.25rem'
                }}>
                  {new Date(message.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default ConversationLog