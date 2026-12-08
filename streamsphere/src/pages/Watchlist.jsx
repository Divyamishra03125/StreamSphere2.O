import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Trash2, Shield } from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { useWatchlist } from '../hooks/useWatchlist';
import { GENRES, LANGUAGES } from '../data/genres';
import { getAvailableVerdict } from '../services/verdictService';
import { deduplicateCatalogueItems } from '../services/catalogueService';
import { getCachedDynamicItems } from '../services/tmdbService';
import MovieSearch from '../components/movies/MovieSearch';
import MovieCard from '../components/movies/MovieCard';
import SeriesCard from '../components/series/SeriesCard';
import TrailerPlayer from '../components/player/TrailerPlayer';
import EmptyState from '../components/common/EmptyState';
import Modal from '../components/common/Modal';

export default function Watchlist() {
  const { allContent } = useMovies();
  const { watchlistIds, remoteWatchlistItems, clearWatchlist } = useWatchlist();

  const [contentType, setContentType] = useState('ALL');
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('All');
  const [genre, setGenre] = useState('All');
  const [sortBy, setSortBy] = useState('saved');
  const [confirmClear, setConfirmClear] = useState(false);
  const [trailerItem, setTrailerItem] = useState(null);

  const savedAll = useMemo(() => {
    const pool = deduplicateCatalogueItems([
      ...(remoteWatchlistItems || []),
      ...allContent,
      ...getCachedDynamicItems(),
    ]);
    return pool.filter((m) => watchlistIds.some((id) => String(id) === String(m.id)));
  }, [allContent, remoteWatchlistItems, watchlistIds]);

  const savedFiltered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = savedAll.filter((m) => {
      if (contentType !== 'ALL' && (m.contentType || 'MOVIE') !== contentType) return false;
      if (language !== 'All' && m.language !== language) return false;
      if (genre !== 'All' && !(m.genres || []).includes(genre)) return false;
      if (q && !m.title.toLowerCase().includes(q)) return false;
      return true;
    });

    if (sortBy === 'rating') list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    if (sortBy === 'alphabetical') list.sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === 'latest') list.sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0));
    return list;
  }, [savedAll, contentType, query, language, genre, sortBy]);

  const savedMoviesCount = savedAll.filter((m) => (m.contentType || 'MOVIE') === 'MOVIE').length;
  const savedSeriesCount = savedAll.filter((m) => m.contentType === 'SERIES').length;

  return (
    <div className="ss-container" style={{ paddingTop: 28 }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 14,
          marginBottom: 20,
        }}
      >
        <div>
          <span className="ss-badge ss-badge-purple">
            <Bookmark size={12} /> {watchlistIds.length} Saved Titles
          </span>
          <h1 className="ss-h1" style={{ margin: '10px 0 4px' }}>Your Watchlist</h1>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            Keep track of saved movies and web series, open spoiler-free verdicts, or launch official platforms.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div className="ss-segment" role="tablist" aria-label="Filter watchlist by type">
            <button
              type="button"
              role="tab"
              aria-selected={contentType === 'ALL'}
              className={contentType === 'ALL' ? 'active' : ''}
              onClick={() => setContentType('ALL')}
            >
              All ({savedAll.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={contentType === 'MOVIE'}
              className={contentType === 'MOVIE' ? 'active' : ''}
              onClick={() => setContentType('MOVIE')}
            >
              Movies ({savedMoviesCount})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={contentType === 'SERIES'}
              className={contentType === 'SERIES' ? 'active' : ''}
              onClick={() => setContentType('SERIES')}
            >
              Web Series ({savedSeriesCount})
            </button>
          </div>

          {watchlistIds.length > 0 && (
            <button type="button" className="ss-btn ss-btn-danger ss-btn-sm" onClick={() => setConfirmClear(true)}>
              <Trash2 size={14} /> Clear Watchlist
            </button>
          )}
        </div>
      </div>

      {watchlistIds.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Your next favorite watch is waiting."
          description="Save Bollywood hits, regional cinema, or gripping web series here so they are ready anytime."
          action={
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link to="/movies" className="ss-btn ss-btn-primary">
                Browse Movies
              </Link>
              <Link to="/web-series" className="ss-btn ss-btn-secondary">
                Browse Web Series
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
            <MovieSearch value={query} onChange={setQuery} placeholder="Search saved movies & series..." />
            <select className="ss-select" style={{ width: 'auto' }} value={language} onChange={(e) => setLanguage(e.target.value)}>
              <option value="All">All Languages</option>
              {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
            <select className="ss-select" style={{ width: 'auto' }} value={genre} onChange={(e) => setGenre(e.target.value)}>
              <option value="All">All Genres</option>
              {GENRES.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
            </select>
            <select className="ss-select" style={{ width: 'auto' }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
              <option value="saved">Recently Saved</option>
              <option value="rating">Highest Rated</option>
              <option value="latest">Latest Release</option>
              <option value="alphabetical">A–Z</option>
            </select>
          </div>

          {savedFiltered.length === 0 ? (
            <EmptyState
              icon={Bookmark}
              title="No matching saved titles"
              description="Try switching between All, Movies, and Web Series or clearing your filters."
            />
          ) : (
            <div className="ss-grid">
              {savedFiltered.map((item) => {
                const isSeries = item.contentType === 'SERIES';
                const hasVerdict = Boolean(getAvailableVerdict(item));
                return (
                  <div key={item.id} style={{ display: 'grid', gap: 6 }}>
                    {isSeries ? (
                      <SeriesCard series={item} showTypeBadge onWatchTrailer={setTrailerItem} />
                    ) : (
                      <MovieCard movie={item} showTypeBadge onWatchTrailer={setTrailerItem} />
                    )}
                    {hasVerdict && (
                      <Link to={`/sphere-verdict/${item.id}`} className="ss-btn ss-btn-sm">
                        <Shield size={12} /> Sphere Verdict
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      <Modal open={confirmClear} onClose={() => setConfirmClear(false)} title="Clear Watchlist?" maxWidth={420}>
        <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
          This will remove all {watchlistIds.length} saved titles from your watchlist.
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="ss-btn ss-btn-sm" onClick={() => setConfirmClear(false)}>Cancel</button>
          <button
            type="button"
            className="ss-btn ss-btn-danger ss-btn-sm"
            onClick={() => {
              clearWatchlist();
              setConfirmClear(false);
            }}
          >
            Yes, Clear All
          </button>
        </div>
      </Modal>

      <TrailerPlayer movie={trailerItem} onClose={() => setTrailerItem(null)} />
    </div>
  );
}
