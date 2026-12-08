import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Film, Plus, Check, Info, Tv, Star } from 'lucide-react';
import PosterArtwork from '../movies/PosterArtwork';
import AvailabilityBadge from '../movies/AvailabilityBadge';
import { useWatchlist } from '../../hooks/useWatchlist';

export default function SeriesCard({
  series,
  showTypeBadge = false,
  onWatchTrailer,
}) {
  const navigate = useNavigate();
  const { isInWatchlist, toggleWatchlist } = useWatchlist();
  const saved = isInWatchlist(series.id);
  const hasTrailer = Boolean(series.trailerEmbedUrl || series.trailerUrl);

  return (
    <article className="ss-card">
      <div className="ss-card-poster">
        <Link to={`/web-series/${series.id}`} aria-label={`View details for ${series.title}`}>
          <PosterArtwork movie={series} />
        </Link>

        <div className="ss-card-top-badges">
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {showTypeBadge && (
              <span className="ss-badge ss-badge-purple">
                <Tv size={10} /> Series
              </span>
            )}
            <AvailabilityBadge movie={series} />
          </div>

          {series.rating !== null && series.rating !== undefined && (
            <span className="ss-badge" style={{ background: 'rgba(8, 9, 16, 0.86)' }}>
              <Star size={11} fill="#FACC15" color="#FACC15" />
              {series.rating}
            </span>
          )}
        </div>

        <div className="ss-card-overlay">
          <strong style={{ fontSize: '0.94rem', lineHeight: 1.25 }}>{series.title}</strong>
          <small style={{ color: 'var(--text-secondary)' }}>
            {series.releaseYear || '—'} · {series.language}
            {series.totalSeasons ? ` · ${series.totalSeasons} ${series.totalSeasons === 1 ? 'Season' : 'Seasons'}` : ''}
          </small>

          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            <button
              type="button"
              className="ss-btn ss-btn-primary ss-btn-sm"
              style={{ flex: 1 }}
              onClick={() => navigate(`/web-series/${series.id}`)}
            >
              <Info size={13} /> View Details
            </button>

            {hasTrailer && onWatchTrailer && (
              <button
                type="button"
                className="ss-btn ss-btn-sm"
                title="Watch Trailer"
                onClick={() => onWatchTrailer(series)}
              >
                <Film size={13} />
              </button>
            )}

            <button
              type="button"
              className="ss-btn ss-btn-sm"
              aria-label={saved ? 'Remove from Watchlist' : 'Add to Watchlist'}
              onClick={() => toggleWatchlist(series.id)}
            >
              {saved ? <Check size={13} /> : <Plus size={13} />}
            </button>
          </div>
        </div>
      </div>

      <div className="ss-card-body">
        <Link to={`/web-series/${series.id}`}>
          <h3 className="ss-card-title" title={series.title}>
            {series.title}
          </h3>
        </Link>

        <div className="ss-card-meta">
          <span>{series.releaseYear || '—'}</span>
          <span>·</span>
          <span style={{ color: 'var(--cyan-bright)' }}>{series.language}</span>
          {series.totalSeasons && (
            <>
              <span>·</span>
              <span>{series.totalSeasons} {series.totalSeasons === 1 ? 'Season' : 'Seasons'}</span>
            </>
          )}
        </div>

        <div style={{ fontSize: '0.75rem', color: 'var(--text-disabled)' }}>
          {(series.genres || []).slice(0, 2).join(' · ')}
        </div>
      </div>
    </article>
  );
}
