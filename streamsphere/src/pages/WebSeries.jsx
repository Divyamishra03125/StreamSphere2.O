import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Tv, Flame, Sparkles, Award, Globe, RotateCcw, Search, Play, Film, Info } from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { GENRES, SERIES_LANGUAGES } from '../data/genres';
import { filterCatalogueItems, sortCatalogueItems } from '../utils/contentFilters';
import SeriesCard from '../components/series/SeriesCard';
import PosterArtwork from '../components/movies/PosterArtwork';
import TrailerPlayer from '../components/player/TrailerPlayer';
import EmptyState from '../components/common/EmptyState';

const INDIAN_LANGUAGES = new Set(['Hindi', 'Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Marathi', 'Bengali']);
const REGIONAL_LANGUAGES = new Set(['Tamil', 'Telugu', 'Malayalam', 'Kannada', 'Marathi', 'Bengali']);
const INTERNATIONAL_LANGUAGES = new Set(['English', 'Korean', 'German', 'Spanish', 'Japanese', 'French']);
const PAGE_SIZE = 24;

export default function WebSeries() {
  const { series, enrichSeries } = useMovies();
  const [searchParams, setSearchParams] = useSearchParams();
  const [trailerTarget, setTrailerTarget] = useState(null);
  const [page, setPage] = useState(1);
  const [extraVisible, setExtraVisible] = useState(0);

  const [filters, setFilters] = useState({
    query: searchParams.get('q') || '',
    language: searchParams.get('language') || 'All',
    genre: searchParams.get('genre') || 'All',
    status: searchParams.get('status') || 'All',
    minRating: searchParams.get('minRating') || '0',
    sortBy: searchParams.get('sort') || 'popularity',
  });

  useEffect(() => {
    const patch = {};
    if (filters.query.trim()) patch.q = filters.query.trim();
    if (filters.language !== 'All') patch.language = filters.language;
    if (filters.genre !== 'All') patch.genre = filters.genre;
    if (filters.status !== 'All') patch.status = filters.status;
    if (filters.minRating !== '0') patch.minRating = filters.minRating;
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
      status: 'All',
      minRating: '0',
      sortBy: 'popularity',
    });

  const isFiltered =
    Boolean(filters.query.trim()) ||
    filters.language !== 'All' ||
    filters.genre !== 'All' ||
    filters.status !== 'All' ||
    filters.minRating !== '0';

  const featuredSeries = useMemo(() => {
    const sorted = [...series].sort(
      (a, b) => (Boolean(b.posterUrl) - Boolean(a.posterUrl)) * 4 + ((b.rating || 0) - (a.rating || 0))
    );
    return sorted[0] || null;
  }, [series]);

  useEffect(() => {
    if (featuredSeries && !featuredSeries.posterUrl) {
      enrichSeries(featuredSeries);
    }
  }, [featuredSeries, enrichSeries]);

  const filteredSeries = useMemo(() => {
    const filtered = filterCatalogueItems(series, {
      query: filters.query,
      language: filters.language,
      genre: filters.genre,
      status: filters.status,
      minRating: Number(filters.minRating) || 0,
    });
    return sortCatalogueItems(filtered, filters.sortBy);
  }, [series, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredSeries.length / PAGE_SIZE));
  const pagedSeries = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredSeries.slice(start, start + PAGE_SIZE + extraVisible);
  }, [filteredSeries, page, extraVisible]);
  const hasMoreOnPage = (page - 1) * PAGE_SIZE + pagedSeries.length < filteredSeries.length;

  const sections = useMemo(() => {
    const byPopularity = sortCatalogueItems(series, 'popularity');
    return [
      {
        id: 'indian',
        title: 'Popular Indian Web Series',
        icon: Tv,
        items: byPopularity.filter((s) => INDIAN_LANGUAGES.has(s.language)).slice(0, 14),
      },
      {
        id: 'international',
        title: 'International Web Series',
        icon: Globe,
        items: byPopularity.filter((s) => INTERNATIONAL_LANGUAGES.has(s.language)).slice(0, 14),
      },
      {
        id: 'crime',
        title: 'Crime & Thriller Series',
        icon: Flame,
        items: byPopularity.filter((s) => s.genres?.some((g) => ['Crime', 'Thriller', 'Mystery'].includes(g))).slice(0, 14),
      },
      {
        id: 'comedy',
        title: 'Comedy Series',
        icon: Sparkles,
        items: byPopularity.filter((s) => s.genres?.includes('Comedy')).slice(0, 14),
      },
      {
        id: 'drama',
        title: 'Drama Series',
        icon: Tv,
        items: byPopularity.filter((s) => s.genres?.includes('Drama')).slice(0, 14),
      },
      {
        id: 'regional',
        title: 'Regional Web Series',
        icon: Globe,
        items: byPopularity.filter((s) => REGIONAL_LANGUAGES.has(s.language)).slice(0, 14),
      },
      {
        id: 'top-rated',
        title: 'Top-Rated Series',
        icon: Award,
        items: [...series]
          .filter((s) => (s.rating || 0) >= 8.0)
          .sort((a, b) => (b.rating || 0) - (a.rating || 0))
          .slice(0, 14),
      },
    ].filter((sec) => sec.items.length > 0);
  }, [series]);

  return (
    <div className="ss-page ss-container" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 28 }}>
      {/* Hero Banner */}
      {featuredSeries && (
        <section
          className="ss-panel"
          style={{
            padding: 0,
            overflow: 'hidden',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            alignItems: 'center',
            background: 'linear-gradient(120deg, rgba(124, 58, 237, 0.2), rgba(6, 182, 212, 0.12), var(--bg-surface))',
          }}
        >
          <div style={{ padding: '28px 28px', display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="ss-badge ss-badge-purple">
                <Tv size={13} /> Web Series Hub · {series.length} Series
              </span>
              <span className="ss-badge ss-badge-cyan">{featuredSeries.language}</span>
              {featuredSeries.status && <span className="ss-badge">{featuredSeries.status}</span>}
              {featuredSeries.totalSeasons && (
                <span className="ss-badge">{featuredSeries.totalSeasons} Seasons</span>
              )}
            </div>

            <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'clamp(1.7rem, 3.2vw, 2.4rem)' }}>
              {featuredSeries.title}
            </h1>

            <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {featuredSeries.description}
            </p>

            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              <Link to={`/web-series/${featuredSeries.id}`} className="ss-btn ss-btn-primary">
                <Info size={16} /> Explore Seasons &amp; Verdict
              </Link>
              {featuredSeries.trailerUrl && (
                <button
                  type="button"
                  className="ss-btn ss-btn-secondary"
                  onClick={() => setTrailerTarget(featuredSeries)}
                >
                  <Film size={16} /> Watch Trailer
                </button>
              )}
              {featuredSeries.legalWatchUrl && (
                <a
                  href={featuredSeries.legalWatchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ss-btn ss-btn-ghost"
                >
                  <Play size={16} /> Official Platform
                </a>
              )}
            </div>
          </div>

          <div style={{ padding: 20, maxWidth: 260, margin: '0 auto', width: '100%' }}>
            <div style={{ borderRadius: 14, overflow: 'hidden', border: '1px solid var(--border-subtle)', aspectRatio: '2 / 3' }}>
              <PosterArtwork movie={featuredSeries} />
            </div>
          </div>
        </section>
      )}

      {/* Search & Filter Controls */}
      <section className="ss-panel" style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
              Browse Web Series ({filteredSeries.length})
            </h2>
            <small style={{ color: 'var(--text-muted)' }}>
              Indian &amp; international series with season breakdowns, verified language origins, and official streaming links.
            </small>
          </div>
          {isFiltered && (
            <button type="button" className="ss-btn ss-btn-ghost ss-btn-sm" onClick={resetFilters}>
              <RotateCcw size={14} /> Reset Filters
            </button>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
            gap: 10,
            alignItems: 'center',
          }}
        >
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              color="#94A3B8"
              style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}
            />
            <input
              type="search"
              className="ss-input"
              style={{ paddingLeft: 36 }}
              placeholder="Search series, actor, genre..."
              value={filters.query}
              onChange={(e) => updateFilter('query', e.target.value)}
            />
          </div>

          <select
            className="ss-select"
            aria-label="Filter by language"
            value={filters.language}
            onChange={(e) => updateFilter('language', e.target.value)}
          >
            <option value="All">All Languages</option>
            {SERIES_LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          <select
            className="ss-select"
            aria-label="Filter by genre"
            value={filters.genre}
            onChange={(e) => updateFilter('genre', e.target.value)}
          >
            <option value="All">All Genres</option>
            {GENRES.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>

          <select
            className="ss-select"
            aria-label="Filter by status"
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="All">All Statuses</option>
            <option value="Completed">Completed</option>
            <option value="Ongoing">Ongoing</option>
          </select>

          <select
            className="ss-select"
            aria-label="Sort web series"
            value={filters.sortBy}
            onChange={(e) => updateFilter('sortBy', e.target.value)}
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="rating">Sort: Highest Rated</option>
            <option value="newest">Sort: Newest Release</option>
            <option value="seasons">Sort: Most Seasons</option>
            <option value="title">Sort: Alphabetical</option>
          </select>
        </div>
      </section>

      {/* Category Rows (shown when not filtering/searching) */}
      {!isFiltered &&
        sections.map((section) => {
          const Icon = section.icon;
          return (
            <section key={section.id} className="ss-section">
              <div className="ss-section-header">
                <h2 className="ss-section-title">
                  <Icon size={20} color="#06B6D4" />
                  <span>{section.title}</span>
                  <span className="ss-badge ss-badge-cyan">{section.items.length}</span>
                </h2>
              </div>
              <div className="ss-row-scroll">
                {section.items.map((item) => (
                  <SeriesCard key={item.id} series={item} onWatchTrailer={setTrailerTarget} />
                ))}
              </div>
            </section>
          );
        })}

      {/* Paginated Grid */}
      <section className="ss-section">
        <div className="ss-section-header">
          <h2 className="ss-section-title">
            <Tv size={20} color="#7C3AED" />
            <span>{isFiltered ? 'Matching Web Series' : 'Complete Web Series Catalogue'}</span>
          </h2>
          <small style={{ color: 'var(--text-muted)' }}>
            Showing {pagedSeries.length} of {filteredSeries.length} · Page {page} / {totalPages}
          </small>
        </div>

        {filteredSeries.length === 0 ? (
          <EmptyState
            icon={Tv}
            title="No matching web series"
            description="Try adjusting your language, genre, or status filters to discover more web series."
            action={
              <button type="button" className="ss-btn ss-btn-primary" onClick={resetFilters}>
                Reset Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="ss-grid">
              {pagedSeries.map((item) => (
                <SeriesCard key={item.id} series={item} onWatchTrailer={setTrailerTarget} />
              ))}
            </div>

            {filteredSeries.length > PAGE_SIZE && (
              <div style={{ display: 'flex', justifyContent: 'center', gap: 10, alignItems: 'center', flexWrap: 'wrap', paddingTop: 18 }}>
                {hasMoreOnPage && (
                  <button
                    type="button"
                    className="ss-btn ss-btn-secondary ss-btn-sm"
                    onClick={() => setExtraVisible((c) => c + PAGE_SIZE)}
                  >
                    Load More Series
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
          </>
        )}
      </section>

      <TrailerPlayer movie={trailerTarget} onClose={() => setTrailerTarget(null)} />
    </div>
  );
}
