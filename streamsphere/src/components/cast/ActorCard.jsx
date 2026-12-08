import React from 'react';
import { Link } from 'react-router-dom';
import ActorAvatar from './ActorAvatar';

export default function ActorCard({ actor, onSelect, selected = false }) {
  const targetSlug = actor.numericId ?? actor.slug ?? actor.id;

  const content = (
    <div
      className="ss-glass-panel"
      style={{
        padding: 14,
        borderColor: selected ? 'var(--accent-cyan)' : undefined,
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        cursor: 'pointer',
        height: '100%',
      }}
    >
      <ActorAvatar actor={actor} size={52} fontSize="0.98rem" />

      <div style={{ minWidth: 0, flex: 1 }}>
        <div
          style={{
            fontWeight: 600,
            fontSize: '0.96rem',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {actor.name}
        </div>
        <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
          {actor.titleCount > 0
            ? `${actor.titleCount} ${actor.titleCount === 1 ? 'credit' : 'credits'}`
            : actor.knownForDepartment || 'Artist'}
          {actor.movieCount > 0 || actor.seriesCount > 0
            ? ` · ${actor.movieCount}M / ${actor.seriesCount}S`
            : ''}
        </div>
      </div>
    </div>
  );

  if (onSelect) {
    return (
      <button
        type="button"
        onClick={() => onSelect(actor)}
        style={{ background: 'none', border: 'none', padding: 0, textAlign: 'left', width: '100%' }}
      >
        {content}
      </button>
    );
  }

  return (
    <Link to={`/sphere-cast/actor/${targetSlug}`} style={{ display: 'block', height: '100%' }}>
      {content}
    </Link>
  );
}
