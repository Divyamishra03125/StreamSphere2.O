import React from 'react';

export default function SeasonSelector({ seasons = [], activeSeasonNumber, onSelect }) {
  if (!seasons.length) return null;

  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} role="tablist" aria-label="Seasons">
      {seasons.map((season) => {
        const active = season.seasonNumber === activeSeasonNumber;
        return (
          <button
            key={season.id}
            type="button"
            role="tab"
            aria-selected={active}
            className={`ss-btn ss-btn-sm ${active ? 'ss-btn-primary' : ''}`}
            onClick={() => onSelect(season.seasonNumber)}
          >
            Season {season.seasonNumber}
            {season.releaseYear ? ` (${season.releaseYear})` : ''}
          </button>
        );
      })}
    </div>
  );
}
