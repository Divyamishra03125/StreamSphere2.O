import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play, Film, Plus, Check, Info, Star, Trash2 } from 'lucide-react';
import PosterArtwork from './PosterArtwork';
import AvailabilityBadge from './AvailabilityBadge';
import { useWatchlist } from '../../hooks/useWatchlist';
import { useHistoryContext } from '../../context/HistoryContext';
import { formatDuration } from '../../utils/formatters';
import { isDirectHtml5Playable } from '../../utils/videoSourceValidator';

export default function MovieCard({
  movie,
  variant = 'portrait',
  showTypeBadge = false,
  onWatchTrailer,
  onRemoveHistory,
}) {
  const navigate = useNavigate();
  const { isInWatchlist, toggleWatchlist } = useWatchlist();
  const { getProgressForMovie } = useHistoryContext();

  const saved = isInWatchlist(movie.id);
  const progressItem = getProgressForMovie(movie.id);
  const playable = isDirectHtml5Playable(movie.videoUrl || movie.fullMovieUrl);
  const hasTrailer = Boolean(movie.trailerEmbedUrl || movie.trailerUrl);
  const isLandscape = variant === 'landscape';

  const remainingMin = progressItem
    ? Math.max(1, Math.round((progressItem.durationSeconds - progressItem.positionSeconds) / 60))
    : null;

  return (
    <article className="ss-card">
      <div className={isLandscape ? 'ss-card-landscape' : 'ss-card-poster'}>
        <Link to={`/movie/${movie.id}`} aria-label={`View details for ${movie.title}`}>
          <PosterArtwork movie={movie} landscape={isLandscape} />
        </Link>

        <div className="ss-card-top-badges">
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {showTypeBadge && (
              <span className="ss-badge ss-badge-purple" style={{ fontSize: '0.68rem' }}>
                Movie
              </span>
            )}
            <AvailabilityBadge movie={movie} />
          </div>
          {movie.rating !== null && movie.rating !== undefined && (
            <span className="ss-badge" style={{ background: 'rgba(8, 9, 16, 0.86)' }}>
              <Star size={11} fill="#FACC15" color="#FACC15" />
              {movie.rating}
            </span>
          )}
        </div>

        <div className="ss-card-overlay">
          <strong style={{ fontSize: '0.94rem', lineHeight: 1.25 }}>{movie.title}</strong>
          <small style={{ color: 'var(--text-secondary)' }}>
            {movie.releaseYear || '—'} · {movie.language}
            {movie.duration ? ` · ${formatDuration(movie.duration)}` : ''}
          </small>

          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            {playable ? (
              <button
                type="button"
                className="ss-btn ss-btn-primary ss-btn-sm"
                style={{ flex: 1 }}
                onClick={() => navigate(`/watch/${movie.id}`)}
              >
                <Play size={13} fill="currentColor" />
                {progressItem ? 'Resume' : 'Play'}
              </button>
            ) : hasTrailer && onWatchTrailer ? (
              <button
                type="button"
                className="ss-btn ss-btn-primary ss-btn-sm"
                style={{ flex: 1 }}
                onClick={() => onWatchTrailer(movie)}
              >
                <Film size={13} /> Trailer
              </button>
            ) : (
              <button
                type="button"
                className="ss-btn ss-btn-secondary ss-btn-sm"
                style={{ flex: 1 }}
                onClick={() => navigate(`/movie/${movie.id}`)}
              >
                <Info size={13} /> Details
              </button>
            )}

            <button
              type="button"
              className="ss-btn ss-btn-sm"
              aria-label={saved ? 'Remove from Watchlist' : 'Add to Watchlist'}
              title={saved ? 'In Watchlist' : 'Add to Watchlist'}
              onClick={() => toggleWatchlist(movie.id)}
            >
              {saved ? <Check size={13} /> : <Plus size={13} />}
            </button>

            <button
              type="button"
              className="ss-btn ss-btn-sm"
              aria-label={`More info for ${movie.title}`}
              title="View Details"
              onClick={() => navigate(`/movie/${movie.id}`)}
            >
              <Info size={13} />
            </button>
          </div>
        </div>

        {progressItem && (
          <div
            style={{
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: 0,
              height: 4,
              background: 'rgba(255,255,255,0.2)',
            }}
          >
            <div
              style={{
                width: `${Math.max(progressItem.completionPct, 8)}%`,
                height: '100%',
                background: 'var(--purple-primary)',
              }}
            />
          </div>
        )}
      </div>

      <div className="ss-card-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
          <Link to={`/movie/${movie.id}`} style={{ minWidth: 0, flex: 1 }}>
            <h3 className="ss-card-title" title={movie.title}>
              {movie.title}
            </h3>
          </Link>
          {onRemoveHistory && (
            <button
              type="button"
              className="ss-btn ss-btn-ghost ss-btn-sm"
              style={{ padding: '2px 6px' }}
              aria-label={`Remove ${movie.title} from Continue Watching`}
              onClick={() => onRemoveHistory(movie.id)}
            >
              <Trash2 size={13} color="#94A3B8" />
            </button>
          )}
        </div>

        <div className="ss-card-meta">
          <span>{movie.releaseYear || '—'}</span>
          <span>·</span>
          <span style={{ color: 'var(--cyan-bright)' }}>{movie.language}</span>
          {remainingMin ? (
            <>
              <span>·</span>
              <span>{remainingMin}m left</span>
            </>
          ) : movie.duration ? (
            <>
              <span>·</span>
              <span>{formatDuration(movie.duration)}</span>
            </>
          ) : null}
        </div>

        <div style={{ fontSize: '0.75rem', color: 'var(--text-disabled)' }}>
          {(movie.genres || []).slice(0, 2).join(' · ')}
        </div>
        {movie.intelligenceTags?.length > 0 && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginTop: 2 }}>
            {movie.intelligenceTags.map((tag) => (
              <span key={tag} className="ss-badge" style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}
