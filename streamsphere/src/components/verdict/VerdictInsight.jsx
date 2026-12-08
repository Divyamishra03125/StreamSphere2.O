import React from 'react';

export default function VerdictInsight({ label, value, tone = 'default' }) {
  const badgeClass =
    tone === 'purple' ? 'ss-badge-purple' : tone === 'cyan' ? 'ss-badge-cyan' : '';

  return (
    <div className="ss-card-surface" style={{ padding: 14 }}>
      <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }}>{label}</small>
      <span className={`ss-badge ${badgeClass}`} style={{ fontSize: '0.85rem', padding: '5px 12px' }}>
        {value || 'Not available'}
      </span>
    </div>
  );
}
