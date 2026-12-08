import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Users, Loader2, RefreshCw } from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { useDebounce } from '../hooks/useDebounce';
import { LANGUAGES, GENRES } from '../data/genres';
import { buildActorDirectory } from '../data/actors';
import { searchActors } from '../utils/actorSearch';
import { searchHybridCatalogue } from '../services/catalogueService';
import MovieSearch from '../components/movies/MovieSearch';
import MovieCard from '../components/movies/MovieCard';
import SeriesCard from '../components/series/SeriesCard';
import TrailerPlayer from '../components/player/TrailerPlayer';
import EmptyState from '../components/common/EmptyState';

const PAGE_SIZE = 24;

export default function Search() {
  const { allContent } = useMovies();
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [contentType, setContentType] = useState('ALL');
  const [language, setLanguage] = useState('All');
  const [genre, setGenre] = useState('All');
  const [sortBy, setSortBy] = useState('relevance');
  const [trailerItem, setTrailerItem] = useState(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [dynamicPool, setDynamicPool] = useState([]);
  const [remoteActors, setRemoteActors] = useState([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const [remoteError, setRemoteError] = useState('');
  const [retryToken, setRetryToken] = useState(0);

  const debounced = useDebounce(query, 240);
  const actorsDirectory = useMemo(() => buildActorDirectory(allContent), [allContent]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [debounced, contentType, language, genre, sortBy]);

  useEffect(() => {
    const clean = debounced.trim();
    if (clean.length < 2) {
      setDynamicPool([]);
      setRemoteActors([]);
      setSearchingRemote(false);
      setRemoteError('');
      return undefined;
    }

    let cancelled = false;
    setSearchingRemote(true);
    setRemoteError('');

    searchHybridCatalogue(clean, allContent, { contentType, includeRemote: true })
      .then((res) => {
        if (cancelled) return;
        setDynamicPool(res.remoteNormalized?.length ? res.remoteNormalized : (res.dynamicMatches || []));
        setRemoteActors(res.remoteActors || []);
      })
      .catch(() => {
        if (!cancelled) setRemoteError('Dynamic metadata lookup is currently offline; showing permanent catalogue matches.');
      })
      .finally(() => {
        if (!cancelled) setSearchingRemote(false);
      });

    return () => {
      cancelled = true;
    };
  }, [debounced, allContent, contentType, retryToken]);

  const matchingActors = useMemo(() => {
    if (!debounced.trim()) return [];
    if (remoteActors.length > 0) return remoteActors.slice(0, 8);
    return searchActors(actorsDirectory, debounced).slice(0, 8);
  }, [actorsDirectory, remoteActors, debounced]);

  const results = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    const combined = [...dynamicPool, ...allContent];
    const dynamicIds = new Set(dynamicPool.map((d) => String(d.id)));
    const seen = new Set();

    const list = combined.filter((m) => {
      if (!m || seen.has(String(m.id))) return false;
      seen.add(String(m.id));
      if (contentType !== 'ALL' && (m.contentType || 'MOVIE') !== contentType) return false;
      if (language !== 'All' && m.language !== language) return false;
      if (genre !== 'All' && !(m.genres || []).includes(genre)) return false;
      if (!q) return true;
      if (dynamicIds.has(String(m.id))) return true;
      const hay = `${m.title} ${m.originalTitle || ''} ${m.language} ${(m.genres || []).join(' ')} ${m.director || ''} ${(m.cast || []).join(' ')} ${m.releaseYear || ''}`.toLowerCase();
      return hay.includes(q);
    });

    list.sort((a, b) => {
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      if (sortBy === 'latest') return (b.releaseYear || 0) - (a.releaseYear || 0);
      if (sortBy === 'alphabetical') return a.title.localeCompare(b.title);
      return (b.popularity || 0) - (a.popularity || 0);
    });
    return list;
  }, [allContent, dynamicPool, contentType, debounced, language, genre, sortBy]);

  const visibleResults = useMemo(() => results.slice(0, visibleCount), [results, visibleCount]);

  return (
    <div className="ss-container" style={{ paddingTop: 28 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end', marginBottom: 16 }}>
        <div>
          <h1 className="ss-h1" style={{ marginBottom: 8 }}>Dynamic Global Search</h1>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            {debounced
              ? `Showing matches for "${debounced}" across permanent catalogue & dynamic discovery`
              : `Search across ${allContent.length} verified movies & web series`}
          </p>
        </div>

        <div className="ss-segment" role="group" aria-label="Filter search scope">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'MOVIE', label: 'Movies' },
            { id: 'SERIES', label: 'Web Series' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={contentType === opt.id ? 'active' : ''}
              onClick={() => setContentType(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 20 }}>
        <MovieSearch
          value={query}
          onChange={(val) => {
            setQuery(val);
            setSearchParams(val.trim() ? { q: val } : {}, { replace: true });
          }}
        />
        <select className="ss-select" style={{ width: 'auto' }} value={language} onChange={(e) => setLanguage(e.target.value)}>
          <option value="All">All Languages</option>
          {LANGUAGES.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
        <select className="ss-select" style={{ width: 'auto' }} value={genre} onChange={(e) => setGenre(e.target.value)}>
          <option value="All">All Genres</option>
          {GENRES.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
        </select>
        <select className="ss-select" style={{ width: 'auto' }} value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="relevance">Relevance</option>
          <option value="rating">Highest Rated</option>
          <option value="latest">Latest</option>
          <option value="alphabetical">A–Z</option>
        </select>
      </div>

      {matchingActors.length > 0 && (
        <section className="ss-panel" style={{ padding: 14, marginBottom: 18 }}>
          <small style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 8 }}>
            Matching Actors in Sphere Cast:
          </small>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {matchingActors.map((actor) => (
              <Link
                key={actor.id ?? actor.slug ?? actor.name}
                to={`/sphere-cast/actor/${actor.numericId ?? actor.slug ?? actor.id}`}
                className="ss-btn ss-btn-sm ss-btn-secondary"
              >
                <Users size={13} /> {actor.name} ({actor.titleCount ?? actor.totalCount ?? 0})
              </Link>
            ))}
          </div>
        </section>
      )}

      <div style={{ marginBottom: 14, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        <span>
          {results.length} matching titles
          {dynamicPool.length > 0 ? ` (including ${dynamicPool.length} dynamically retrieved)` : ''}
        </span>
        {searchingRemote && (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--cyan-bright)' }}>
            <Loader2 size={14} className="ss-spin" /> Checking extended discovery...
          </span>
        )}
        {remoteError && (
          <button
            type="button"
            className="ss-btn ss-btn-ghost ss-btn-sm"
            onClick={() => setRetryToken((t) => t + 1)}
          >
            <RefreshCw size={13} /> Retry Remote Search
          </button>
        )}
      </div>

      {results.length === 0 ? (
        <EmptyState
          title="No matches found"
          description="Try another title, director, actor, or explore our verified Hindi, regional, and web series catalogue."
          action={
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button type="button" className="ss-btn ss-btn-primary" onClick={() => setQuery('')}>
                Reset Search
              </button>
              <Link to="/sphere-ai" className="ss-btn">
                Ask Sphere AI
              </Link>
            </div>
          }
        />
      ) : (
        <>
          <div className="ss-grid">
            {visibleResults.map((item) =>
              item.contentType === 'SERIES' ? (
                <SeriesCard key={item.id} series={item} showTypeBadge onWatchTrailer={setTrailerItem} />
              ) : (
                <MovieCard key={item.id} movie={item} showTypeBadge onWatchTrailer={setTrailerItem} />
              )
            )}
          </div>

          {visibleCount < results.length && (
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 22 }}>
              <button
                type="button"
                className="ss-btn ss-btn-secondary"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
              >
                Load More Results ({results.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </>
      )}

      <TrailerPlayer movie={trailerItem} onClose={() => setTrailerItem(null)} />
    </div>
  );
}
