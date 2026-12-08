import React from 'react';
import { RotateCcw } from 'lucide-react';
import { GENRES, LANGUAGES } from '../../data/genres';
import { MOODS } from '../../data/moods';

export default function MovieFilters({ filters, onChange, onClear }) {
  return (
    <aside className="ss-panel" style={{ display: 'grid', gap: 14 }} aria-label="Movie Filters">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <strong style={{ fontSize: '1.02rem' }}>Filters</strong>
        <button type="button" className="ss-btn ss-btn-ghost ss-btn-sm" onClick={onClear}>
          <RotateCcw size={13} /> Clear
        </button>
      </div>

      <label>
        <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }}>Language</small>
        <select
          className="ss-select"
          value={filters.language}
          onChange={(e) => onChange('language', e.target.value)}
        >
          <option value="All">All Languages</option>
          {LANGUAGES.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </label>

      <label>
        <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }}>Genre</small>
        <select
          className="ss-select"
          value={filters.genre}
          onChange={(e) => onChange('genre', e.target.value)}
        >
          <option value="All">All Genres</option>
          {GENRES.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }}>Mood</small>
        <select
          className="ss-select"
          value={filters.mood}
          onChange={(e) => onChange('mood', e.target.value)}
        >
          <option value="All">All Moods</option>
          {MOODS.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
      </label>

      <label>
        <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }}>Release Period</small>
        <select
          className="ss-select"
          value={filters.yearRange}
          onChange={(e) => onChange('yearRange', e.target.value)}
        >
          <option value="All">All Years</option>
          <option value="2020+">2020 – Present</option>
          <option value="2010-2019">2010 – 2019</option>
          <option value="2000-2009">2000 – 2009</option>
          <option value="classic">Before 2000</option>
        </select>
      </label>

      <label>
        <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }}>Runtime</small>
        <select
          className="ss-select"
          value={filters.runtime}
          onChange={(e) => onChange('runtime', e.target.value)}
        >
          <option value="All">Any Runtime</option>
          <option value="short">Short (&lt; 90 min)</option>
          <option value="medium">Standard (90 – 150 min)</option>
          <option value="long">Epic (&gt; 150 min)</option>
        </select>
      </label>

      <label>
        <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }}>Minimum Rating</small>
        <select
          className="ss-select"
          value={filters.minRating}
          onChange={(e) => onChange('minRating', e.target.value)}
        >
          <option value="0">Any Rating</option>
          <option value="6.5">6.5+</option>
          <option value="7.5">7.5+</option>
          <option value="8.0">8.0+</option>
          <option value="8.5">8.5+</option>
        </select>
      </label>

      <label>
        <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }}>Availability</small>
        <select
          className="ss-select"
          value={filters.availability}
          onChange={(e) => onChange('availability', e.target.value)}
        >
          <option value="All">All Availability</option>
          <option value="FULL_MOVIE">Watch Now (Full Movie)</option>
          <option value="TRAILER_ONLY">Trailer Available</option>
          <option value="CATALOG_ONLY">Catalogue Only</option>
        </select>
      </label>

      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={filters.familyOnly}
          onChange={(e) => onChange('familyOnly', e.target.checked)}
        />
        <span>Family Suitable (U / Family)</span>
      </label>
    </aside>
  );
}
