import React from 'react';

export default function QualitySelector({ qualities = [], selected, onChange }) {
  if (!qualities.length) return null;
  return (
    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem' }}>
      <span style={{ color: 'var(--text-muted)' }}>Quality</span>
      <select
        aria-label="Video quality"
        className="ss-select"
        style={{ width: 'auto', padding: '5px 8px', fontSize: '0.82rem' }}
        value={selected}
        onChange={(e) => onChange(e.target.value)}
      >
        {qualities.map((q) => (
          <option key={q} value={q}>
            {q}
          </option>
        ))}
      </select>
    </label>
  );
}
