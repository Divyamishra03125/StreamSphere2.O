import React from 'react';
import { Subtitles } from 'lucide-react';

export default function SubtitleSelector({ tracks = [], selected, onChange }) {
  return (
    <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem' }}>
      <Subtitles size={14} color="#94A3B8" />
      <select
        aria-label="Subtitle track"
        className="ss-select"
        style={{ width: 'auto', padding: '5px 8px', fontSize: '0.82rem' }}
        value={selected}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="off">Subtitles: Off</option>
        {tracks.map((t) => (
          <option key={t.label} value={t.label}>
            {t.label}
          </option>
        ))}
      </select>
    </label>
  );
}
