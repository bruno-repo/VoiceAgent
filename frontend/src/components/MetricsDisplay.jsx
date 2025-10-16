import React from 'react'
import { useSelector } from 'react-redux'
import { Clock, Activity, MessageSquare, AlertTriangle } from 'lucide-react'

const MetricsDisplay = () => {
  const { latency, turnCount, errors, isConnected } = useSelector(state => state.voice)

  if (turnCount === 0 && errors.length === 0) {
    return null
  }

  const getLatencyColor = (latency) => {
    if (latency < 300) return '#00b894' // Green
    if (latency < 500) return '#fdcb6e' // Yellow
    return '#e17055' // Red
  }

  const getLatencyStatus = (latency) => {
    if (latency < 300) return 'Excellent'
    if (latency < 500) return 'Good'
    return 'Needs Improvement'
  }

  return (
    <div className="metrics-section">
      <div style={{ 
        display: 'flex', 
        alignItems: 'center', 
        marginBottom: '1rem',
        fontSize: '0.9rem',
        color: '#666'
      }}>
        <Activity className="w-4 h-4" style={{ marginRight: '0.5rem' }} />
        Performance Metrics
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
        gap: '1rem',
        marginBottom: '1rem'
      }}>
        {/* Latency Display */}
        <div style={{
          background: '#f8f9fa',
          padding: '1rem',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <Clock className="w-5 h-5" style={{ 
            margin: '0 auto 0.5rem',
            color: getLatencyColor(latency)
          }} />
          <div style={{ 
            fontSize: '1.5rem', 
            fontWeight: 'bold',
            color: getLatencyColor(latency)
          }}>
            {latency}ms
          </div>
          <div style={{ 
            fontSize: '0.8rem', 
            color: '#666',
            marginTop: '0.25rem'
          }}>
            {getLatencyStatus(latency)}
          </div>
        </div>

        {/* Turn Count */}
        <div style={{
          background: '#f8f9fa',
          padding: '1rem',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <MessageSquare className="w-5 h-5" style={{ 
            margin: '0 auto 0.5rem',
            color: '#667eea'
          }} />
          <div style={{ 
            fontSize: '1.5rem', 
            fontWeight: 'bold',
            color: '#667eea'
          }}>
            {turnCount}
          </div>
          <div style={{ 
            fontSize: '0.8rem', 
            color: '#666',
            marginTop: '0.25rem'
          }}>
            Interactions
          </div>
        </div>

        {/* Connection Status */}
        <div style={{
          background: '#f8f9fa',
          padding: '1rem',
          borderRadius: '8px',
          textAlign: 'center'
        }}>
          <div style={{
            width: '20px',
            height: '20px',
            borderRadius: '50%',
            background: isConnected ? '#00b894' : '#e17055',
            margin: '0 auto 0.5rem'
          }} />
          <div style={{ 
            fontSize: '1.5rem', 
            fontWeight: 'bold',
            color: isConnected ? '#00b894' : '#e17055'
          }}>
            {isConnected ? 'ON' : 'OFF'}
          </div>
          <div style={{ 
            fontSize: '0.8rem', 
            color: '#666',
            marginTop: '0.25rem'
          }}>
            Connection
          </div>
        </div>
      </div>

      {/* Error Display */}
      {errors.length > 0 && (
        <div style={{
          background: '#ffebee',
          border: '1px solid #ffcdd2',
          borderRadius: '8px',
          padding: '1rem'
        }}>
          <div style={{ 
            display: 'flex', 
            alignItems: 'center',
            marginBottom: '0.5rem',
            color: '#c62828'
          }}>
            <AlertTriangle className="w-4 h-4" style={{ marginRight: '0.5rem' }} />
            <span style={{ fontWeight: '500' }}>Recent Errors ({errors.length})</span>
          </div>
          <div style={{ fontSize: '0.85rem' }}>
            {errors.slice(-3).map((error, index) => (
              <div key={error.id} style={{ 
                marginBottom: '0.25rem',
                color: '#d32f2f'
              }}>
                {index + 1}. {error.message}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Performance Target */}
      <div style={{
        background: '#e8f5e8',
        border: '1px solid #c8e6c9',
        borderRadius: '8px',
        padding: '0.75rem',
        marginTop: '1rem',
        fontSize: '0.85rem',
        color: '#2e7d32'
      }}>
        <strong>Performance Target:</strong> Voice-to-voice latency &lt; 500ms
        {latency > 0 && (
          <span style={{ 
            marginLeft: '1rem',
            color: latency < 500 ? '#2e7d32' : '#d32f2f'
          }}>
            {latency < 500 ? '✅ Target Met' : '❌ Target Missed'}
          </span>
        )}
      </div>
    </div>
  )
}

export default MetricsDisplay