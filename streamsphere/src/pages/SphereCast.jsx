import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Users, Film, Tv, Sparkles, Loader2 } from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { buildActorDirectory } from '../data/actors';
import { getTitlesByActor } from '../utils/actorSearch';
import { isLiveModeConfigured } from '../services/api';
import {
  fetchActorFilmographyRemote,
  fetchActorsDirectory,
  getPopularActors,
  searchActorsRemoteOrLocal,
} from '../services/castService';
import ActorSearch from '../components/cast/ActorSearch';
import ActorProfile from '../components/cast/ActorProfile';
import ActorCard from '../components/cast/ActorCard';
import MovieCard from '../components/movies/MovieCard';
import SeriesCard from '../components/series/SeriesCard';
import TrailerPlayer from '../components/player/TrailerPlayer';
import EmptyState from '../components/common/EmptyState';

const TABS = [
  { id: 'ALL', label: 'All' },
  { id: 'MOVIE', label: 'Movies' },
  { id: 'SERIES', label: 'Web Series' },
];

export default function SphereCast() {
  const { actorId } = useParams();
  const navigate = useNavigate();
  const { allContent } = useMovies();

  const liveMode = isLiveModeConfigured();

  const [query, setQuery] = useState('');
  const [activeTab, setActiveTab] = useState('ALL');
  const [languageFilter, setLanguageFilter] = useState('All');
  const [sortBy, setSortBy] = useState('newest');
  const [trailerTarget, setTrailerTarget] = useState(null);

  const [directoryActors, setDirectoryActors] = useState(() => buildActorDirectory(allContent));
  const [remoteProfile, setRemoteProfile] = useState(null);
  const [remoteCredits, setRemoteCredits] = useState([]);
  const [remoteExternalCredits, setRemoteExternalCredits] = useState([]);
  const [remotePage, setRemotePage] = useState(0);
  const [remoteTotalPages, setRemoteTotalPages] = useState(0);
  const [loadingCredits, setLoadingCredits] = useState(false);

  const localDirectory = useMemo(() => buildActorDirectory(allContent), [allContent]);

  useEffect(() => {
    let active = true;
    if (!liveMode) {
      setDirectoryActors(localDirectory);
      return;
    }
    fetchActorsDirectory(allContent, 24)
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setDirectoryActors(list);
        }
      })
      .catch(() => {
        if (active) setDirectoryActors(localDirectory);
      });
    return () => {
      active = false;
    };
  }, [liveMode, localDirectory, allContent]);

  useEffect(() => {
    if (!liveMode || !actorId) {
      setRemoteProfile(null);
      setRemoteCredits([]);
      setRemoteExternalCredits([]);
      setRemotePage(0);
      setRemoteTotalPages(0);
      return;
    }

    let active = true;
    setLoadingCredits(true);
    fetchActorFilmographyRemote(actorId, {
      page: 0,
      size: 60,
      sort: sortBy,
      includeExternal: true,
    })
      .then((res) => {
        if (!active) return;
        setRemoteProfile(res.actor);
        setRemoteCredits(res.content);
        setRemoteExternalCredits(res.externalCredits || []);
        setRemotePage(res.page);
        setRemoteTotalPages(res.totalPages);
      })
      .catch(() => {
        if (!active) return;
        setRemoteProfile(null);
        setRemoteCredits([]);
        setRemoteExternalCredits([]);
      })
      .finally(() => {
        if (active) setLoadingCredits(false);
      });

    return () => {
      active = false;
    };
  }, [liveMode, actorId, sortBy]);

  const loadMoreRemoteCredits = useCallback(async () => {
    if (!actorId || loadingCredits || remotePage + 1 >= remoteTotalPages) return;
    setLoadingCredits(true);
    try {
      const next = await fetchActorFilmographyRemote(actorId, {
        page: remotePage + 1,
        size: 60,
        sort: sortBy,
        includeExternal: false,
      });
      setRemoteCredits((prev) => {
        const seen = new Set(prev.map((x) => `${x.contentType}:${x.id ?? x.title}`));
        const merged = [...prev];
        next.content.forEach((item) => {
          const key = `${item.contentType}:${item.id ?? item.title}`;
          if (!seen.has(key)) merged.push(item);
        });
        return merged;
      });
      setRemotePage(next.page);
      setRemoteTotalPages(next.totalPages);
    } finally {
      setLoadingCredits(false);
    }
  }, [actorId, loadingCredits, remotePage, remoteTotalPages, sortBy]);

  const popularActors = useMemo(
    () => getPopularActors(directoryActors.length > 0 ? directoryActors : localDirectory),
    [directoryActors, localDirectory]
  );

  const localSelectedActor = useMemo(() => {
    if (!actorId) return null;
    return localDirectory.find((a) => String(a.id) === String(actorId)) || null;
  }, [localDirectory, actorId]);

  const selectedActor = remoteProfile || localSelectedActor;

  const actorTitles = useMemo(() => {
    if (liveMode && remoteProfile) {
      return remoteCredits;
    }
    if (!localSelectedActor) return [];
    return getTitlesByActor(allContent, localSelectedActor.id);
  }, [liveMode, remoteProfile, remoteCredits, allContent, localSelectedActor]);

  const availableLanguages = useMemo(() => {
    const set = new Set();
    actorTitles.forEach((item) => {
      if (item.language) set.add(item.language);
    });
    return ['All', ...Array.from(set).sort()];
  }, [actorTitles]);

  const filteredTitles = useMemo(() => {
    const combined = activeTab === 'ALL'
      ? actorTitles
      : actorTitles.filter((item) => item.contentType === activeTab);

    const byLang = languageFilter === 'All'
      ? combined
      : combined.filter((item) => String(item.language || '').toLowerCase() === languageFilter.toLowerCase());

    return [...byLang].sort((a, b) => {
      if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
      if (sortBy === 'oldest') return (a.releaseYear || 9999) - (b.releaseYear || 9999);
      return (b.releaseYear || 0) - (a.releaseYear || 0);
    });
  }, [actorTitles, activeTab, languageFilter, sortBy]);

  const moviesCount = remoteProfile?.moviesInCatalogueCount
    ?? actorTitles.filter((t) => t.contentType !== 'SERIES').length;
  const seriesCount = remoteProfile?.seriesInCatalogueCount
    ?? actorTitles.filter((t) => t.contentType === 'SERIES').length;
  const totalCount = moviesCount + seriesCount;

  const filteredExternal = useMemo(() => {
    const base = activeTab === 'ALL'
      ? remoteExternalCredits
      : remoteExternalCredits.filter((item) => item.contentType === activeTab);
    return languageFilter === 'All'
      ? base
      : base.filter((item) => String(item.language || '').toLowerCase() === languageFilter.toLowerCase());
  }, [remoteExternalCredits, activeTab, languageFilter]);

  const handleSelectActor = (actor) => {
    const nextKey = actor.numericId ?? actor.slug ?? actor.id;
    setQuery(actor.name);
    setActiveTab('ALL');
    setLanguageFilter('All');
    navigate(`/sphere-cast/actor/${nextKey}`);
  };

  const handleRemoteSearch = useCallback(
    (term) => searchActorsRemoteOrLocal(allContent, term),
    [allContent]
  );

  return (
    <div className="ss-page ss-container" style={{ display: 'grid', gap: 26 }}>
      {/* Header & Search */}
      <section
        className="ss-glass-panel"
        style={{
          padding: '28px 26px',
          background:
            'radial-gradient(circle at top right, rgba(6, 182, 212, 0.14), transparent 55%), rgba(16, 18, 28, 0.78)',
        }}
      >
        <span className="ss-pill" style={{ marginBottom: 10 }}>
          <Users size={13} color="var(--accent-cyan)" /> Sphere Cast Explorer
        </span>
        <h1 style={{ margin: '6px 0 8px', fontSize: 'clamp(1.5rem, 3vw, 2.2rem)' }}>
          Your Favorite Stars. Their Cinematic World.
        </h1>
        <p style={{ margin: '0 0 18px', color: 'var(--text-secondary)', maxWidth: 680 }}>
          Search any single actor to browse their verified acting credits across Movies and Web
          Series — powered by StreamSphere PostgreSQL catalogue credits and TMDB person metadata.
        </p>

        <ActorSearch
          actors={directoryActors}
          value={query}
          onChange={setQuery}
          onSelectActor={handleSelectActor}
          onSearchRemote={liveMode ? handleRemoteSearch : undefined}
        />
      </section>

      {/* Popular Actors Directory */}
      {!selectedActor && !loadingCredits && (
        <section style={{ display: 'grid', gap: 14 }}>
          <h2 className="ss-section-title" style={{ marginBottom: 0 }}>
            <Sparkles size={20} color="var(--accent-cyan)" /> Popular Actors
          </h2>
          <div className="ss-grid-cards">
            {popularActors.map((actor) => (
              <ActorCard key={actor.id ?? actor.slug ?? actor.name} actor={actor} onSelect={handleSelectActor} />
            ))}
          </div>
        </section>
      )}

      {/* Loading Indicator */}
      {loadingCredits && !selectedActor && (
        <div className="ss-glass-panel" style={{ padding: 36, display: 'flex', alignItems: 'center', gap: 12 }}>
          <Loader2 size={20} color="var(--accent-cyan)" />
          <span>Loading verified actor filmography...</span>
        </div>
      )}

      {/* Selected Actor Profile & Filmography */}
      {selectedActor && (
        <>
          <ActorProfile
            actor={selectedActor}
            moviesCount={moviesCount}
            seriesCount={seriesCount}
            externalMoviesCount={remoteProfile?.externalMoviesCount || 0}
            externalSeriesCount={remoteProfile?.externalSeriesCount || 0}
            onClear={() => {
              setQuery('');
              navigate('/sphere-cast');
            }}
          />

          {/* Tabs + Filters */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 14,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} role="tablist" aria-label="Filmography filter">
              {TABS.map((tab) => {
                const count =
                  tab.id === 'ALL' ? totalCount : tab.id === 'MOVIE' ? moviesCount : seriesCount;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.id)}
                    className={`ss-btn ss-btn-sm ${active ? 'ss-btn-primary' : 'ss-btn-secondary'}`}
                  >
                    {tab.id === 'MOVIE' && <Film size={14} />}
                    {tab.id === 'SERIES' && <Tv size={14} />}
                    {tab.label} ({count})
                  </button>
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {availableLanguages.length > 2 && (
                <select
                  className="ss-select"
                  value={languageFilter}
                  onChange={(e) => setLanguageFilter(e.target.value)}
                  aria-label="Filter actor credits by language"
                  style={{ width: 150 }}
                >
                  {availableLanguages.map((lang) => (
                    <option key={lang} value={lang}>
                      {lang === 'All' ? 'All Languages' : lang}
                    </option>
                  ))}
                </select>
              )}

              <select
                className="ss-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort actor filmography"
                style={{ width: 160 }}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="rating">Highest Rated</option>
              </select>
            </div>
          </div>

          {loadingCredits && actorTitles.length === 0 ? (
            <div className="ss-glass-panel" style={{ padding: 30, display: 'flex', alignItems: 'center', gap: 12 }}>
              <Loader2 size={18} color="var(--accent-cyan)" />
              <span>Fetching filmography...</span>
            </div>
          ) : filteredTitles.length > 0 ? (
            <>
              <div className="ss-grid-cards">
                {filteredTitles.map((item) =>
                  item.contentType === 'SERIES' ? (
                    <SeriesCard key={`s-${item.id}`} series={item} onWatchTrailer={setTrailerTarget} />
                  ) : (
                    <MovieCard key={`m-${item.id}`} movie={item} onWatchTrailer={setTrailerTarget} />
                  )
                )}
              </div>

              {remotePage + 1 < remoteTotalPages && (
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <button
                    type="button"
                    className="ss-btn ss-btn-secondary"
                    onClick={loadMoreRemoteCredits}
                    disabled={loadingCredits}
                  >
                    {loadingCredits ? 'Loading more credits...' : 'Load More Filmography Credits'}
                  </button>
                </div>
              )}
            </>
          ) : (
            <EmptyState
              title="No matching credits in this category"
              description={`No ${activeTab === 'SERIES' ? 'web series' : 'movies'} found for ${selectedActor.name} matching your filter.`}
              action={
                <button
                  type="button"
                  className="ss-btn ss-btn-secondary"
                  onClick={() => {
                    setActiveTab('ALL');
                    setLanguageFilter('All');
                  }}
                >
                  Show All Credits
                </button>
              }
            />
          )}

          {filteredExternal.length > 0 && (
            <section style={{ display: 'grid', gap: 14, marginTop: 10 }}>
              <h3 className="ss-section-title" style={{ marginBottom: 0 }}>
                <Sparkles size={18} color="var(--accent-cyan)" /> Additional TMDB Filmography ({filteredExternal.length})
              </h3>
              <div className="ss-grid-cards">
                {filteredExternal.slice(0, 36).map((item) => (
                  <div key={`ext-${item.contentType}-${item.tmdbId || item.title}`} className="ss-glass-panel" style={{ padding: 12, display: 'grid', gap: 8 }}>
                    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                      {item.posterUrl ? (
                        <img
                          src={item.posterUrl}
                          alt={item.title}
                          style={{ width: 52, height: 74, objectFit: 'cover', borderRadius: 8, flexShrink: 0 }}
                        />
                      ) : (
                        <div style={{ width: 52, height: 74, borderRadius: 8, background: 'var(--bg-elevated)', display: 'grid', placeItems: 'center', fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                          TMDB
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{item.title}</div>
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                          {item.contentType === 'SERIES' ? 'Series' : 'Movie'} · {item.releaseYear || 'Year N/A'}
                        </div>
                        {item.characterName && (
                          <div style={{ fontSize: '0.75rem', color: 'var(--accent-cyan)', marginTop: 2 }}>
                            as {item.characterName}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      <TrailerPlayer movie={trailerTarget} onClose={() => setTrailerTarget(null)} />
    </div>
  );
}
