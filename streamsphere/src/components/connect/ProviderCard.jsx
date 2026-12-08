import React from 'react';
import { Check } from 'lucide-react';

export default function ProviderCard({ provider, selected = false, onToggle }) {
  return (
    <button
      type="button"
      onClick={() => onToggle?.(provider.id)}
      style={{
        padding: 14,
        borderRadius: 'var(--radius-card)',
        background: selected ? 'rgba(124, 58, 237, 0.18)' : 'var(--bg-card)',
        border: `1px solid ${selected ? 'var(--purple-primary)' : 'var(--border-subtle)'}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        textAlign: 'left',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            background: provider.color,
            display: 'grid',
            placeItems: 'center',
            fontWeight: 800,
            fontSize: '0.78rem',
            color: '#fff',
            flexShrink: 0,
          }}
        >
          {provider.shortCode}
        </span>
        <div>
          <strong style={{ display: 'block', fontSize: '0.92rem' }}>{provider.name}</strong>
          <small style={{ color: 'var(--text-muted)', fontSize: '0.74rem' }}>{provider.type}</small>
        </div>
      </div>

      {selected && (
        <span className="ss-badge ss-badge-purple" style={{ padding: '3px 7px' }}>
          <Check size={12} />
        </span>
      )}
    </button>
  );
}
