import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function ErrorState({
  title = 'Something went wrong',
  message = 'Unable to load this view right now.',
  onRetry,
}) {
  return (
    <div className="ss-panel" role="alert" style={{ textAlign: 'center', padding: '44px 24px' }}>
      <AlertTriangle size={38} color="#EF4444" style={{ margin: '0 auto 12px' }} />
      <h3 style={{ margin: '0 0 8px' }}>{title}</h3>
      <p style={{ color: 'var(--text-muted)', maxWidth: 480, margin: '0 auto 18px' }}>{message}</p>
      {onRetry && (
        <button type="button" className="ss-btn ss-btn-primary ss-btn-sm" onClick={onRetry}>
          <RotateCcw size={14} /> Retry
        </button>
      )}
    </div>
  );
}
