import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Film } from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { useHistoryContext } from '../context/HistoryContext';
import { resolvePlaybackMode } from '../services/streamingService';
import { getMovieViewingSummary } from '../services/providerService';
import VideoPlayer from '../components/player/VideoPlayer';
import EmptyState from '../components/common/EmptyState';

export default function WatchMovie() {
  const { id } = useParams();
  const { movies } = useMovies();
  const { getProgressForMovie, recordPlayback } = useHistoryContext();

  const movie = useMemo(() => movies.find((m) => String(m.id) === String(id)), [movies, id]);

  if (!movie) {
    return (
      <div className="ss-container" style={{ paddingTop: 48 }}>
        <EmptyState
          title="Movie Not Found"
          description="The requested playback route does not match any catalogue entry."
          action={
            <Link to="/movies" className="ss-btn ss-btn-primary">
              Browse Movies
            </Link>
          }
        />
      </div>
    );
  }

  const playback = resolvePlaybackMode(movie);
  const viewing = getMovieViewingSummary(movie);
  const savedProgress = getProgressForMovie(movie.id);

  return (
    <div className="ss-container" style={{ paddingTop: 24 }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link to={`/movie/${movie.id}`} className="ss-btn ss-btn-sm">
            <ArrowLeft size={15} /> Back to Movie
          </Link>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.35rem', fontFamily: 'var(--font-display)' }}>
              {movie.title}
            </h1>
            <small style={{ color: 'var(--text-muted)' }}>
              {movie.language} · {(movie.genres || []).join(', ')}
              {movie.licenseInformation ? ` · ${movie.licenseInformation}` : ''}
            </small>
          </div>
        </div>
      </div>

      {playback.playable ? (
        <VideoPlayer
          movie={movie}
          initialTime={savedProgress?.positionSeconds || 0}
          onProgress={(pos, dur) => recordPlayback(movie.id, pos, dur)}
        />
      ) : (
        <div className="ss-panel" style={{ textAlign: 'center', padding: 48 }}>
          <Film size={40} color="#06B6D4" style={{ margin: '0 auto 12px' }} />
          <h2 style={{ margin: '0 0 8px' }}>Full-Length Stream Unavailable</h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: 520, margin: '0 auto 20px' }}>
            Full-length playback is not available on StreamSphere for this title. Return to the movie details
            page to watch the official trailer or find legal viewing providers.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <Link to={`/movie/${movie.id}`} className="ss-btn ss-btn-primary">
              Go to Movie Details
            </Link>
            {viewing.url && (
              <a href={viewing.url} target="_blank" rel="noopener noreferrer" className="ss-btn">
                <ExternalLink size={15} /> {viewing.actionLabel}
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
