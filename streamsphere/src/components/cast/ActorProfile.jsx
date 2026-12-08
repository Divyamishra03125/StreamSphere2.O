import React from 'react';
import { Calendar, Film, Globe2, MapPin, Tv, X } from 'lucide-react';
import ActorAvatar from './ActorAvatar';

export default function ActorProfile({
  actor,
  moviesCount = 0,
  seriesCount = 0,
  externalMoviesCount = 0,
  externalSeriesCount = 0,
  onClear,
}) {
  if (!actor) return null;

  return (
    <section
      className="ss-glass-panel"
      style={{
        padding: '22px 24px',
        display: 'grid',
        gap: 14,
        background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.16), rgba(6, 182, 212, 0.08))',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 18,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 18, minWidth: 0, flex: '1 1 320px' }}>
          <ActorAvatar actor={actor} size={82} fontSize="1.5rem" />

          <div style={{ minWidth: 0 }}>
            <span className="ss-pill" style={{ marginBottom: 6 }}>
              {actor.knownForDepartment || 'Verified Actor'} Filmography
            </span>
            <h2 style={{ margin: '4px 0 8px', fontSize: 'clamp(1.35rem, 2.5vw, 1.85rem)' }}>
              {actor.name}
            </h2>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
              <span className="ss-badge">
                <Film size={13} /> {moviesCount} {moviesCount === 1 ? 'Movie' : 'Movies'} in Catalogue
              </span>
              <span className="ss-badge">
                <Tv size={13} /> {seriesCount} {seriesCount === 1 ? 'Web Series' : 'Web Series'} in Catalogue
              </span>
              {(externalMoviesCount > 0 || externalSeriesCount > 0) && (
                <span className="ss-badge" style={{ borderColor: 'rgba(6,182,212,0.4)' }}>
                  <Globe2 size={13} /> +{externalMoviesCount + externalSeriesCount} External TMDB Credits
                </span>
              )}
              {actor.birthday && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem' }}>
                  <Calendar size={13} /> Born {actor.birthday}
                </span>
              )}
              {actor.birthplace && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem' }}>
                  <MapPin size={13} /> {actor.birthplace}
                </span>
              )}
            </div>
          </div>
        </div>

        {onClear && (
          <button type="button" className="ss-btn ss-btn-ghost ss-btn-sm" onClick={onClear}>
            <X size={15} /> Change Actor
          </button>
        )}
      </div>

      {actor.biography && (
        <p
          style={{
            margin: 0,
            color: 'var(--text-secondary)',
            fontSize: '0.9rem',
            lineHeight: 1.6,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {actor.biography}
        </p>
      )}
    </section>
  );
}
