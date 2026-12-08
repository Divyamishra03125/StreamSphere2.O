import React from 'react';
import Logo from './Logo';

export default function Loader({ label = 'Loading StreamSphere...' }) {
  return (
    <div
      style={{
        minHeight: '52vh',
        display: 'grid',
        placeItems: 'center',
        padding: 32,
        textAlign: 'center',
      }}
      role="status"
      aria-live="polite"
    >
      <div style={{ display: 'grid', gap: 14, justifyItems: 'center' }}>
        <div className="ss-pulse-dot">
          <Logo variant="loading" size={50} />
        </div>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.92rem' }}>{label}</div>
      </div>
    </div>
  );
}
