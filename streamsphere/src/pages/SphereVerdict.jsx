import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ShieldCheck, Sparkles, Search, RotateCcw, ArrowRight } from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { isLiveModeConfigured } from '../services/api';
import { searchCatalogueRemoteOrLocal } from '../services/catalogueService';
import { fetchPopularVerdicts, getAvailableVerdict, getPopularVerdictIds, verdictService } from '../services/verdictService';
import { formatDuration } from '../utils/formatters';
import PosterArtwork from '../components/movies/PosterArtwork';
import VerdictCard from '../components/verdict/VerdictCard';
import MovieCard from '../components/movies/MovieCard';
import SeriesCard from '../components/series/SeriesCard';
import EmptyState from '../components/common/EmptyState';
import ErrorState from '../components/common/ErrorState';

export default function SphereVerdict() {
  const { movieId } = useParams();
  const { allContent } = useMovies();
  const liveMode = isLiveModeConfigured();

  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(movieId || '');
  const [selectedRemoteItem, setSelectedRemoteItem] = useState(null);
  const [popularRemoteItems, setPopularRemoteItems] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [verdict, setVerdict] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const loadedKeyRef = React.useRef('');

  useEffect(() => {
    if (movieId) setSelectedId(movieId);
  }, [movieId]);

  useEffect(() => {
    if (!liveMode) return;
    let active = true;
    fetchPopularVerdicts(18).then((items) => {
      if (!active || !Array.isArray(items)) return;
      const mapped = items.map((item) => ({
        id: item.contentId,
        contentType: item.contentType || 'MOVIE',
        title: item.title,
        language: item.originalLanguage,
        releaseYear: item.releaseYear,
        rating: item.rating,
        ratingSource: item.ratingSource,
        posterUrl: item.posterPath,
        backdropUrl: item.backdropPath,
        description: item.overview || '',
        genres: item.genres || [],
        verdict: item.verdict || null,
      }));
      setPopularRemoteItems(mapped);
    });
    return () => {
      active = false;
    };
  }, [liveMode]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchResults([]);
      return;
    }
    if (!liveMode) {
      const qLower = trimmed.toLowerCase();
      setSearchResults(
        allContent
          .filter(
            (m) =>
              m.title.toLowerCase().includes(qLower) ||
              (m.genres || []).some((g) => g.toLowerCase().includes(qLower))
          )
          .slice(0, 12)
      );
      return;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const res = await searchCatalogueRemoteOrLocal(allContent, trimmed, { limit: 12 });
        if (!cancelled) {
          setSearchResults([...(res.movies || []), ...(res.series || [])].slice(0, 12));
        }
      } catch {
        // Fallback to local
      }
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, liveMode, allContent]);

  const localSelectedItem = useMemo(
    () => allContent.find((m) => String(m.id) === String(selectedId)) || null,
    [allContent, selectedId]
  );

  const selectedItem = localSelectedItem
    || popularRemoteItems.find((m) => String(m.id) === String(selectedId))
    || (selectedRemoteItem && String(selectedRemoteItem.id) === String(selectedId) ? selectedRemoteItem : null);

  const loadVerdict = async (target, refresh = false) => {
    if (!target) {
      setVerdict(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = refresh
        ? await verdictService.generateVerdict(target, true)
        : await verdictService.getVerdict(target);
      setVerdict(data);
    } catch {
      setError('Could not load a spoiler-free verdict for this title right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!selectedId) {
      loadedKeyRef.current = '';
      setVerdict(null);
      return;
    }
    if (!selectedItem && liveMode) {
      const key = `remote:${selectedId}`;
      if (loadedKeyRef.current === key) return;
      loadedKeyRef.current = key;
      loadVerdict({ id: Number(selectedId) || selectedId, title: `Title #${selectedId}` });
      return;
    }
    if (selectedItem) {
      const key = `item:${selectedItem.id}`;
      if (loadedKeyRef.current === key) return;
      loadedKeyRef.current = key;
      loadVerdict(selectedItem);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, localSelectedItem]);

  const popularTitles = useMemo(() => {
    if (popularRemoteItems.length > 0) return popularRemoteItems;
    const ids = new Set(getPopularVerdictIds().map(String));
    const matches = allContent.filter((m) => ids.has(String(m.id)) || Boolean(getAvailableVerdict(m)));
    return matches.slice(0, 18);
  }, [popularRemoteItems, allContent]);

  const handleSelectTitle = (item) => {
    setSelectedRemoteItem(item);
    setSelectedId(String(item.id));
    setQuery('');
  };

  return (
    <div className="ss-page ss-container" style={{ display: 'grid', gap: 26 }}>
      {/* Header & Search */}
      <section
        className="ss-glass-panel"
        style={{
          padding: '26px',
          background:
            'radial-gradient(circle at top left, rgba(124, 58, 237, 0.18), transparent 55%), rgba(16, 18, 28, 0.78)',
        }}
      >
        <span className="ss-pill" style={{ marginBottom: 10 }}>
          <ShieldCheck size={13} color="var(--accent-cyan)" /> Sphere Verdict
        </span>
        <h1 style={{ margin: '6px 0 8px', fontSize: 'clamp(1.5rem, 3vw, 2.2rem)' }}>
          Spoiler-Free Movie &amp; Series Intelligence.
        </h1>
        <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)', maxWidth: 680 }}>
          Know the storytelling, tone, pacing and viewing commitment of any movie or web series before
          investing your time — strictly without ending spoilers.
        </p>

        <div style={{ position: 'relative', maxWidth: 540 }}>
          <div
            className="ss-glass-panel"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 14px',
              borderRadius: 12,
            }}
          >
            <Search size={18} color="var(--accent-cyan)" />
            <input
              type="text"
              className="ss-input"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any movie or web series for a verdict..."
              aria-label="Search title for Sphere Verdict"
              style={{ border: 'none', background: 'transparent', padding: '4px 0', boxShadow: 'none' }}
            />
          </div>

          {searchResults.length > 0 && (
            <div
              className="ss-glass-panel"
              style={{
                position: 'absolute',
                top: 'calc(100% + 6px)',
                left: 0,
                right: 0,
                zIndex: 50,
                padding: 8,
                display: 'grid',
                gap: 4,
                maxHeight: 340,
                overflowY: 'auto',
              }}
            >
              {searchResults.map((item) => (
                <button
                  key={`${item.contentType || 'C'}-${item.id}`}
                  type="button"
                  onClick={() => handleSelectTitle(item)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '9px 10px',
                    borderRadius: 8,
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--text-primary)',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span>
                    <strong>{item.title}</strong>{' '}
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      ({item.releaseYear || '—'} · {item.contentType === 'SERIES' ? 'Web Series' : 'Movie'})
                    </span>
                  </span>
                  <ArrowRight size={14} color="var(--accent-cyan)" />
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Active Verdict */}
      {selectedId ? (
        <section style={{ display: 'grid', gap: 18 }}>
          {selectedItem && (
            <div
              className="ss-glass-panel"
              style={{
                padding: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 18,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', minWidth: 0 }}>
                <PosterArtwork
                  movie={selectedItem}
                  style={{ width: 72, height: 108, borderRadius: 10, objectFit: 'cover', flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                    <span className={`ss-badge ${selectedItem.contentType === 'SERIES' ? 'ss-badge-cyan' : 'ss-badge-purple'}`}>
                      {selectedItem.contentType === 'SERIES' ? 'Web Series Verdict' : 'Movie Verdict'}
                    </span>
                    <span className="ss-badge">{selectedItem.language}</span>
                  </div>
                  <h2 style={{ margin: '0 0 4px', fontSize: '1.4rem' }}>{selectedItem.title}</h2>
                  <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    {selectedItem.releaseYear} ·{' '}
                    {selectedItem.contentType === 'SERIES'
                      ? `${selectedItem.totalSeasons || 1} Seasons`
                      : formatDuration(selectedItem.duration)}{' '}
                    · {(selectedItem.genres || []).join(', ')}
                  </p>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="ss-btn ss-btn-secondary ss-btn-sm"
                  onClick={() => loadVerdict(selectedItem, true)}
                  disabled={loading}
                >
                  <RotateCcw size={14} /> Regenerate Verdict
                </button>
                <Link
                  to={selectedItem.contentType === 'SERIES' ? `/web-series/${selectedItem.id}` : `/movie/${selectedItem.id}`}
                  className="ss-btn ss-btn-primary ss-btn-sm"
                >
                  Open Details
                </Link>
              </div>
            </div>
          )}

          {error ? (
            <ErrorState message={error} onRetry={() => loadVerdict(selectedItem || { id: selectedId }, true)} />
          ) : loading ? (
            <div className="ss-glass-panel" style={{ padding: 36, textAlign: 'center', color: 'var(--text-secondary)' }}>
              Analyzing spoiler-free metadata for Verdict...
            </div>
          ) : verdict ? (
            <VerdictCard verdict={verdict} isSeries={selectedItem?.contentType === 'SERIES'} />
          ) : (
            <EmptyState
              title="No verdict ready yet"
              description="Click Regenerate Verdict or select a popular title below."
            />
          )}
        </section>
      ) : null}

      {/* Popular Verdicts Grid */}
      <section style={{ display: 'grid', gap: 14 }}>
        <h2 className="ss-section-title" style={{ marginBottom: 0 }}>
          <Sparkles size={20} color="var(--accent-cyan)" /> Popular Movies &amp; Series Verdicts
        </h2>
        <div className="ss-grid">
          {popularTitles.map((item) =>
            item.contentType === 'SERIES' ? (
              <SeriesCard key={`v-s-${item.id}`} series={item} />
            ) : (
              <MovieCard key={`v-m-${item.id}`} movie={item} />
            )
          )}
        </div>
      </section>
    </div>
  );
}
