import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { History, Play, Trash2 } from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { useHistoryContext } from '../context/HistoryContext';
import { formatRelativeDate, formatTimeSeconds } from '../utils/formatters';
import PosterArtwork from '../components/movies/PosterArtwork';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';

export default function WatchHistory() {
  const { movies } = useMovies();
  const { history, removeHistoryItem, clearHistory } = useHistoryContext();
  const [confirmClear, setConfirmClear] = useState(false);

  const items = history
    .map((entry) => {
      const movie = movies.find((m) => m.id === entry.movieId);
      return movie ? { ...entry, movie } : null;
    })
    .filter(Boolean);

  return (
    <div className="ss-container" style={{ paddingTop: 28 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 14,
          marginBottom: 22,
        }}
      >
        <div>
          <span className="ss-badge ss-badge-cyan">
            <History size={12} /> {items.length} Observed Sessions
          </span>
          <h1 className="ss-h1" style={{ margin: '10px 0 4px' }}>Viewing History</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Playback progress recorded directly by the StreamSphere video player.
          </p>
        </div>

        {items.length > 0 && (
          <button type="button" className="ss-btn ss-btn-danger ss-btn-sm" onClick={() => setConfirmClear(true)}>
            <Trash2 size={14} /> Clear History
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={History}
          title="No playback history recorded yet"
          description="Play any supported open-cinema film or test clip on StreamSphere to resume seamlessly across sessions."
          action={
            <Link to="/movies?availability=FULL_MOVIE" className="ss-btn ss-btn-primary">
              Browse Playable Movies
            </Link>
          }
        />
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {items.map((item) => (
            <div
              key={item.movieId}
              className="ss-panel"
              style={{
                padding: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 240, flex: 1 }}>
                <Link to={`/movie/${item.movie.id}`} style={{ width: 64, aspectRatio: '2 / 3', borderRadius: 8, overflow: 'hidden', flexShrink: 0 }}>
                  <PosterArtwork movie={item.movie} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </Link>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                    <Link to={`/movie/${item.movie.id}`}>
                      <strong>{item.movie.title}</strong>
                    </Link>
                    {item.completed && <span className="ss-badge ss-badge-success">Completed</span>}
                  </div>
                  <small style={{ color: 'var(--text-muted)' }}>
                    Watched {formatRelativeDate(item.lastWatchedAt)} · {formatTimeSeconds(item.positionSeconds)} /{' '}
                    {formatTimeSeconds(item.durationSeconds)} ({item.completionPct}%)
                  </small>
                  <div style={{ height: 5, borderRadius: 999, background: 'rgba(255,255,255,0.08)', marginTop: 8, maxWidth: 320 }}>
                    <div style={{ width: `${item.completionPct}%`, height: '100%', borderRadius: 999, background: 'var(--gradient-primary)' }} />
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8 }}>
                <Link to={`/watch/${item.movie.id}`} className="ss-btn ss-btn-primary ss-btn-sm">
                  <Play size={13} fill="currentColor" /> Resume
                </Link>
                <button
                  type="button"
                  className="ss-btn ss-btn-sm ss-btn-ghost"
                  onClick={() => removeHistoryItem(item.movie.id)}
                  aria-label="Remove history entry"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={confirmClear} onClose={() => setConfirmClear(false)} title="Clear Viewing History?" maxWidth={420}>
        <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
          This will erase your saved resume positions and viewing history from this browser.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="ss-btn ss-btn-sm" onClick={() => setConfirmClear(false)}>Cancel</button>
          <button
            type="button"
            className="ss-btn ss-btn-danger ss-btn-sm"
            onClick={() => {
              clearHistory();
              setConfirmClear(false);
            }}
          >
            Clear History
          </button>
        </div>
      </Modal>
    </div>
  );
}
