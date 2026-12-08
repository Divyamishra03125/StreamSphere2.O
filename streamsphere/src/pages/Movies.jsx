import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Film, Flame, Globe, Award, Clock, RotateCcw, Search, SlidersHorizontal, Sparkles, Heart, Ghost } from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { filterCatalogueItems, sortCatalogueItems } from '../utils/contentFilters';
import MovieCarousel from '../components/movies/MovieCarousel';
import MovieFilters from '../components/movies/MovieFilters';
import MovieGrid from '../components/movies/MovieGrid';
import TrailerPlayer from '../components/player/TrailerPlayer';
import EmptyState from '../components/common/EmptyState';

const SOUTH_INDIAN_LANGUAGES = new Set(['Telugu', 'Tamil', 'Malayalam', 'Kannada']);
const PAGE_SIZE = 24;

export default function Movies() {
  const { movies, loading } = useMovies();
  const [searchParams, setSearchParams] = useSearchParams();
  const [trailerTarget, setTrailerTarget] = useState(null);
  const [page, setPage] = useState(1);
  const [extraVisible, setExtraVisible] = useState(0);
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  const [filters, setFilters] = useState({
    query: searchParams.get('q') || '',
    language: searchParams.get('language') || 'All',
    genre: searchParams.get('genre') || 'All',
    mood: searchParams.get('mood') || 'All',
    yearRange: searchParams.get('yearRange') || 'All',
    runtime: searchParams.get('runtime') || 'All',
    minRating: searchParams.get('minRating') || '0',
    availability: searchParams.get('availability') || 'All',
    familyOnly: searchParams.get('family') === 'true',
    sortBy: searchParams.get('sort') || 'popularity',
  });

  useEffect(() => {
    const patch = {};
    if (filters.query.trim()) patch.q = filters.query.trim();
    if (filters.language !== 'All') patch.language = filters.language;
    if (filters.genre !== 'All') patch.genre = filters.genre;
    if (filters.mood !== 'All') patch.mood = filters.mood;
    if (filters.yearRange !== 'All') patch.yearRange = filters.yearRange;
    if (filters.runtime !== 'All') patch.runtime = filters.runtime;
    if (filters.minRating !== '0') patch.minRating = filters.minRating;
    if (filters.availability !== 'All') patch.availability = filters.availability;
    if (filters.familyOnly) patch.family = 'true';
    if (filters.sortBy !== 'popularity') patch.sort = filters.sortBy;
    setSearchParams(patch, { replace: true });
    setPage(1);
    setExtraVisible(0);
  }, [filters, setSearchParams]);

  const updateFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const resetFilters = () =>
    setFilters({
      query: '',
      language: 'All',
      genre: 'All',
      mood: 'All',
      yearRange: 'All',
      runtime: 'All',
      minRating: '0',
      availability: 'All',
      familyOnly: false,
      sortBy: 'popularity',
    });

  const isFiltered =
    Boolean(filters.query.trim()) ||
    filters.language !== 'All' ||
    filters.genre !== 'All' ||
    filters.mood !== 'All' ||
    filters.yearRange !== 'All' ||
    filters.runtime !== 'All' ||
    filters.minRating !== '0' ||
    filters.availability !== 'All' ||
    filters.familyOnly;

  const filteredMovies = useMemo(() => {
    const filtered = filterCatalogueItems(movies, {
      ...filters,
      minRating: Number(filters.minRating) || 0,
    });
    return sortCatalogueItems(filtered, filters.sortBy);
  }, [movies, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredMovies.length / PAGE_SIZE));
  const pagedMovies = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    const end = start + PAGE_SIZE + extraVisible;
    return filteredMovies.slice(start, end);
  }, [filteredMovies, page, extraVisible]);

  const hasMoreOnPage = (page - 1) * PAGE_SIZE + pagedMovies.length < filteredMovies.length;

  const carousels = useMemo(() => {
    const byPopularity = sortCatalogueItems(movies, 'popularity');
    return [
      {
        title: 'Popular Movies',
        icon: Flame,
        items: byPopularity.slice(0, 14),
      },
      {
        title: 'Bollywood Movies',
        icon: Film,
        items: byPopularity.filter((m) => m.language === 'Hindi').slice(0, 14),
      },
      {
        title: 'South Indian Movies',
        icon: Globe,
        items: byPopularity.filter((m) => SOUTH_INDIAN_LANGUAGES.has(m.language)).slice(0, 14),
      },
      {
        title: 'Hollywood Movies',
        icon: Globe,
        items: byPopularity.filter((m) => m.language === 'English').slice(0, 14),
      },
      {
        title: 'Classic Movies',
        icon: Clock,
        items: byPopularity.filter((m) => (m.releaseYear || 2025) <= 2005).slice(0, 14),
      },
      {
        title: 'Latest Movies',
        icon: Sparkles,
        items: [...movies]
          .filter((m) => (m.releaseYear || 0) >= 2022)
          .sort((a, b) => (b.releaseYear || 0) - (a.releaseYear || 0))
          .slice(0, 14),
      },
      {
        title: 'Top-Rated Movies',
        icon: Award,
        items: [...movies]
          .filter((m) => (m.rating || 0) >= 8.0)
          .sort((a, b) => (b.rating || 0) - (a.rating || 0))
          .slice(0, 14),
      },
      {
        title: 'Hidden Gems',
        icon: Sparkles,
        items: byPopularity
          .filter((m) => (m.rating || 0) >= 7.5 && (m.popularity || 75) < 88)
          .slice(0, 14),
      },
      {
        title: 'Action Movies',
        icon: Flame,
        items: byPopularity.filter((m) => m.genres?.includes('Action')).slice(0, 14),
      },
      {
        title: 'Comedy Movies',
        icon: Sparkles,
        items: byPopularity.filter((m) => m.genres?.includes('Comedy')).slice(0, 14),
      },
      {
        title: 'Suspense & Thriller Movies',
        icon: Flame,
        items: byPopularity.filter((m) => m.genres?.some((g) => ['Thriller', 'Mystery', 'Crime'].includes(g))).slice(0, 14),
      },
      {
        title: 'Romantic Movies',
        icon: Heart,
        items: byPopularity.filter((m) => m.genres?.includes('Romance')).slice(0, 14),
      },
      {
        title: 'Horror Movies',
        icon: Ghost,
        items: byPopularity.filter((m) => m.genres?.includes('Horror')).slice(0, 14),
      },
    ].filter((c) => c.items.length > 0);
  }, [movies]);

  return (
    <div className="ss-page ss-container" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 28 }}>
      {/* Header */}
      <section
        className="ss-panel"
        style={{
          display: 'grid',
          gap: 14,
          background: 'linear-gradient(125deg, rgba(124, 58, 237, 0.16), rgba(6, 182, 212, 0.08), var(--bg-surface))',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <span className="ss-badge ss-badge-purple" style={{ marginBottom: 8 }}>
              <Film size={13} /> Movies Catalogue
            </span>
            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)' }}>
              Discover Movies Across Languages &amp; Eras
            </h1>
            <p style={{ margin: '6px 0 0', color: 'var(--text-secondary)' }}>
              Browse verified Bollywood, South Indian, Hollywood, regional, and world cinema with spoiler-free insights and legal viewing links.
            </p>
          </div>
          <span className="ss-badge ss-badge-cyan">{movies.length} Verified Movies</span>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search
              size={15}
              color="#94A3B8"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="search"
              className="ss-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search movies, actors, directors, genres..."
              value={filters.query}
              onChange={(e) => updateFilter('query', e.target.value)}
            />
          </div>

          <select
            className="ss-select"
            style={{ width: 'auto', minWidth: 190 }}
            aria-label="Sort movies"
            value={filters.sortBy}
            onChange={(e) => updateFilter('sortBy', e.target.value)}
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="newest">Sort: Newest Release</option>
            <option value="oldest">Sort: Classic First</option>
            <option value="title">Sort: Alphabetical</option>
            <option value="runtime">Sort: Shortest Runtime</option>
          </select>

          <button
            type="button"
            className="ss-btn ss-btn-ghost ss-mobile-filter-btn"
            onClick={() => setShowFiltersMobile((v) => !v)}
          >
            <SlidersHorizontal size={15} /> {showFiltersMobile ? 'Hide Filters' : 'Filters'}
          </button>

          {isFiltered && (
            <button type="button" className="ss-btn ss-btn-ghost ss-btn-sm" onClick={resetFilters}>
              <RotateCcw size={14} /> Reset Filters
            </button>
          )}
        </div>
      </section>

      {/* Curated Movie Carousels when unfiltered */}
      {!isFiltered &&
        carousels.map((section) => (
          <MovieCarousel
            key={section.title}
            title={section.title}
            icon={section.icon}
            movies={section.items}
            onWatchTrailer={setTrailerTarget}
          />
        ))}

      {/* Filter Sidebar + Paginated Movies Grid */}
      <section className="ss-explore-layout">
        <div className={showFiltersMobile ? '' : 'ss-filters-desktop'}>
          <MovieFilters filters={filters} onChange={updateFilter} onClear={resetFilters} />
        </div>

        <div style={{ display: 'grid', gap: 18, alignContent: 'start' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>
              {isFiltered ? `Filtered Movies (${filteredMovies.length})` : `All Movies (${filteredMovies.length})`}
            </h2>
            <small style={{ color: 'var(--text-muted)' }}>
              Showing {pagedMovies.length} of {filteredMovies.length} · Page {page} of {totalPages}
            </small>
          </div>

          {filteredMovies.length === 0 && !loading ? (
            <EmptyState
              icon={Film}
              title="No matching movies found"
              description="Try clearing a filter or searching with a broader title, language, or actor name."
              action={
                <button type="button" className="ss-btn ss-btn-primary" onClick={resetFilters}>
                  Reset Filters
                </button>
              }
            />
          ) : (
            <MovieGrid movies={pagedMovies} loading={loading} onWatchTrailer={setTrailerTarget} />
          )}

          {filteredMovies.length > PAGE_SIZE && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, alignItems: 'center', flexWrap: 'wrap', paddingTop: 8 }}>
              {hasMoreOnPage && (
                <button
                  type="button"
                  className="ss-btn ss-btn-secondary ss-btn-sm"
                  onClick={() => setExtraVisible((c) => c + PAGE_SIZE)}
                >
                  Load More Movies
                </button>
              )}
              <button
                type="button"
                className="ss-btn ss-btn-ghost ss-btn-sm"
                disabled={page <= 1}
                onClick={() => {
                  setExtraVisible(0);
                  setPage((p) => Math.max(1, p - 1));
                }}
              >
                Previous
              </button>
              <span style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                className="ss-btn ss-btn-ghost ss-btn-sm"
                disabled={page >= totalPages}
                onClick={() => {
                  setExtraVisible(0);
                  setPage((p) => Math.min(totalPages, p + 1));
                }}
              >
                Next
              </button>
            </div>
          )}
        </div>
      </section>

      <TrailerPlayer movie={trailerTarget} onClose={() => setTrailerTarget(null)} />
    </div>
  );
}
