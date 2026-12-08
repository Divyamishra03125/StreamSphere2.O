import React from 'react';
import { Link } from 'react-router-dom';
import { Play, Film, Plus, Check, ArrowRight, Star } from 'lucide-react';
import PosterArtwork from '../movies/PosterArtwork';
import AvailabilityBadge from '../movies/AvailabilityBadge';
import { useWatchlist } from '../../hooks/useWatchlist';
import { formatDuration } from '../../utils/formatters';
import { isDirectHtml5Playable } from '../../utils/videoSourceValidator';

export default function RecommendationCard({ item, onWatchTrailer }) {
  const movie = item.movie;
  const { isInWatchlist, toggleWatchlist } = useWatchlist();
  const saved = isInWatchlist(movie.id);
  const isSeries = movie.contentType === 'SERIES';
  const detailsUrl = isSeries ? `/web-series/${movie.id}` : `/movie/${movie.id}`;
  const playable = !isSeries && isDirectHtml5Playable(movie.videoUrl || movie.fullMovieUrl);
  const hasTrailer = Boolean(movie.trailerEmbedUrl || movie.trailerUrl);

  return (
    <div
      className="ss-card-surface"
      style={{
        display: 'grid',
        gridTemplateColumns: '92px 1fr',
        gap: 14,
        padding: 12,
      }}
    >
      <Link
        to={detailsUrl}
        style={{ borderRadius: 10, overflow: 'hidden', aspectRatio: '2 / 3' }}
      >
        <PosterArtwork movie={movie} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
      </Link>

      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 8, minWidth: 0 }}>
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              <span className={`ss-badge ${isSeries ? 'ss-badge-cyan' : 'ss-badge-purple'}`}>
                {isSeries ? 'Web Series' : 'Movie'}
              </span>
              <AvailabilityBadge movie={movie} />
            </div>
            {movie.rating && (
              <span className="ss-badge">
                <Star size={11} fill="#FACC15" color="#FACC15" /> {movie.rating}
              </span>
            )}
          </div>

          <Link to={detailsUrl}>
            <strong style={{ display: 'block', fontSize: '0.98rem', marginBottom: 2 }}>{movie.title}</strong>
          </Link>
          <small style={{ color: 'var(--text-muted)' }}>
            {movie.releaseYear || '—'} ·{' '}
            {isSeries
              ? `${movie.totalSeasons || 1} Season${(movie.totalSeasons || 1) === 1 ? '' : 's'}`
              : formatDuration(movie.duration)}{' '}
            · {movie.language} · {(movie.genres || []).slice(0, 2).join(', ')}
          </small>

          <p style={{ margin: '6px 0 0', fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
            {item.explanation}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {playable && (
            <Link to={`/watch/${movie.id}`} className="ss-btn ss-btn-primary ss-btn-sm">
              <Play size={13} fill="currentColor" /> Play Movie
            </Link>
          )}
          {hasTrailer && onWatchTrailer && (
            <button
              type="button"
              className={`ss-btn ${playable ? '' : 'ss-btn-primary'} ss-btn-sm`}
              onClick={() => onWatchTrailer(movie)}
            >
              <Film size={13} /> Watch Trailer
            </button>
          )}
          <Link to={detailsUrl} className="ss-btn ss-btn-sm">
            Details <ArrowRight size={13} />
          </Link>
          <Link to={`/sphere-connect/${movie.id}`} className="ss-btn ss-btn-sm ss-btn-secondary">
            Where to Watch
          </Link>
          <button
            type="button"
            className="ss-btn ss-btn-sm"
            onClick={() => toggleWatchlist(movie.id)}
            aria-label={saved ? 'In Watchlist' : 'Add to Watchlist'}
          >
            {saved ? <Check size={13} /> : <Plus size={13} />}
          </button>
        </div>
      </div>
    </div>
  );
}
