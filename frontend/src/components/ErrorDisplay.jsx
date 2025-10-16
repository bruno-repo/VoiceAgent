import React from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

const ErrorDisplay = ({ error, onRetry }) => {
  return (
    <div className="error-message">
      <div style={{ 
        display: 'flex', 
        alignItems: 'center',
        marginBottom: '0.5rem'
      }}>
        <AlertTriangle className="w-5 h-5" style={{ marginRight: '0.5rem' }} />
        <strong>Error</strong>
      </div>
      
      <div style={{ marginBottom: '1rem' }}>
        {error}
      </div>
      
      {onRetry && (
        <button
          onClick={onRetry}
          style={{
            background: '#1976d2',
            color: 'white',
            border: 'none',
            padding: '0.5rem 1rem',
            borderRadius: '6px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.9rem',
            transition: 'background-color 0.2s'
          }}
          onMouseOver={(e) => e.target.style.background = '#1565c0'}
          onMouseOut={(e) => e.target.style.background = '#1976d2'}
        >
          <RefreshCw className="w-4 h-4" />
          Try Again
        </button>
      )}
    </div>
  )
}

export default ErrorDisplay