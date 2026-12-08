import React from 'react';
import { GENRES, LANGUAGES } from '../../data/genres';
import { REGIONS } from '../../data/providers';

export default function ProviderFilters({
  region,
  setRegion,
  accessFilter,
  setAccessFilter,
  language,
  setLanguage,
  genre,
  setGenre,
}) {
  return (
    <div
      className="ss-panel"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
        gap: 12,
      }}
    >
      <label>
        <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }}>Region</small>
        <select className="ss-select" value={region} onChange={(e) => setRegion(e.target.value)}>
          {REGIONS.map((r) => (
            <option key={r.code} value={r.code}>
              {r.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }}>Viewing Option</small>
        <select
          className="ss-select"
          value={accessFilter}
          onChange={(e) => setAccessFilter(e.target.value)}
        >
          <option value="all">All Legal Options</option>
          <option value="free">Free / Open Cinema</option>
          <option value="subscription">Subscription / External Search</option>
          <option value="rental">Rental / Purchase Search</option>
        </select>
      </label>

      <label>
        <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }}>Language</small>
        <select className="ss-select" value={language} onChange={(e) => setLanguage(e.target.value)}>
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
        <select className="ss-select" value={genre} onChange={(e) => setGenre(e.target.value)}>
          <option value="All">All Genres</option>
          {GENRES.map((g) => (
            <option key={g.id} value={g.id}>
              {g.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
