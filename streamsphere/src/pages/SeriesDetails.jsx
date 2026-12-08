import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  ExternalLink,
  Film,
  Layers,
  Plus,
  Check,
  ShieldCheck,
  Star,
  Tv,
  Users,
} from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { useWatchlist } from '../hooks/useWatchlist';
import { fetchSeriesSeasons } from '../services/seriesService';
import { resolveItemFromCatalogueOrCache } from '../services/catalogueService';
import { verdictService } from '../services/verdictService';
import { toActorId } from '../data/actors';
import PosterArtwork from '../components/movies/PosterArtwork';
import SeasonSelector from '../components/series/SeasonSelector';
import EpisodeCard from '../components/series/EpisodeCard';
import SeriesCard from '../components/series/SeriesCard';
import TrailerPlayer from '../components/player/TrailerPlayer';
import EmptyState from '../components/common/EmptyState';
import Loader from '../components/common/Loader';

export default function SeriesDetails() {
  const { id } = useParams();
  const { series, loading, enrichSeries } = useMovies();
  const { isInWatchlist, toggleWatchlist } = useWatchlist();

  const seriesItem = useMemo(
    () => resolveItemFromCatalogueOrCache(id, series),
    [series, id]
  );

  const [seasons, setSeasons] = useState([]);
  const [activeSeasonNumber, setActiveSeasonNumber] = useState(1);
  const [verdict, setVerdict] = useState(null);
  const [trailerTarget, setTrailerTarget] = useState(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [id]);

  useEffect(() => {
    if (!seriesItem) return;
    if (!seriesItem.posterUrl) {
      enrichSeries(seriesItem);
    }

    let cancelled = false;
    fetchSeriesSeasons(seriesItem.id).then((list) => {
      if (cancelled) return;
      const safeList = Array.isArray(list) ? list : [];
      setSeasons(safeList);
      setActiveSeasonNumber(safeList[0]?.seasonNumber || 1);
    });

    verdictService
      .getVerdict(seriesItem)
      .then((res) => {
        if (cancelled) return;
        if (res) {
          setVerdict(res);
          return null;
        }
        return verdictService.generateVerdict(seriesItem, series);
      })
      .then((generated) => {
        if (!cancelled && generated) setVerdict(generated);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [seriesItem, series, enrichSeries]);

  const activeSeason = useMemo(
    () => seasons.find((s) => s.seasonNumber === activeSeasonNumber) || seasons[0] || null,
    [seasons, activeSeasonNumber]
  );

  const similarSeries = useMemo(() => {
    if (!seriesItem) return [];
    const targetGenres = new Set(seriesItem.genres || []);
    return series
      .filter((s) => String(s.id) !== String(seriesItem.id))
      .map((s) => {
        const sharedGenres = (s.genres || []).filter((g) => targetGenres.has(g)).length;
        const sameLang = s.language === seriesItem.language ? 1.5 : 0;
        return { item: s, score: sharedGenres * 2 + sameLang };
      })
      .sort((a, b) => b.score - a.score || (b.item.rating || 0) - (a.item.rating || 0))
      .slice(0, 8)
      .map((entry) => entry.item);
  }, [series, seriesItem]);

  if (loading && !seriesItem) {
    return <Loader label="Loading web series details..." />;
  }

  if (!seriesItem) {
    return (
      <div className="ss-page ss-container">
        <EmptyState
          icon={Tv}
          title="Web series not found"
          description="This title may have been removed or moved. Return to browse all verified web series."
          action={
            <Link to="/web-series" className="ss-btn ss-btn-primary">
              Browse Web Series
            </Link>
          }
        />
      </div>
    );
  }

  const saved = isInWatchlist(seriesItem.id);
  const episodes = Array.isArray(activeSeason?.episodes) ? activeSeason.episodes : [];

  return (
    <div className="ss-page" style={{ display: 'grid', gap: 28 }}>
      <div className="ss-container" style={{ display: 'grid', gap: 28 }}>
        <div>
          <Link to="/web-series" className="ss-btn ss-btn-ghost ss-btn-sm">
            <ArrowLeft size={14} /> Back to Web Series
          </Link>
        </div>

        {/* Hero Section */}
        <section
          className="ss-panel"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: 28,
            alignItems: 'start',
            background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.16), rgba(6, 182, 212, 0.08), var(--bg-surface))',
          }}
        >
          <div style={{ maxWidth: 270, width: '100%', margin: '0 auto' }}>
            <div style={{ borderRadius: 16, overflow: 'hidden', border: '1px solid var(--border-subtle)', aspectRatio: '2 / 3' }}>
              <PosterArtwork movie={seriesItem} />
            </div>
          </div>

          <div style={{ display: 'grid', gap: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <span className="ss-badge ss-badge-purple">
                <Tv size={13} /> Web Series
              </span>
              <span className="ss-badge ss-badge-cyan">{seriesItem.language}</span>
              {seriesItem.status && <span className="ss-badge">{seriesItem.status}</span>}
              {seriesItem.rating && (
                <span className="ss-badge" style={{ background: 'rgba(250, 204, 21, 0.12)', color: '#FACC15' }}>
                  <Star size={12} fill="#FACC15" color="#FACC15" /> {seriesItem.rating} / 10
                  {seriesItem.ratingSource ? ` (${seriesItem.ratingSource})` : ''}
                </span>
              )}
              {seriesItem.tmdbId && <span className="ss-badge">TMDB #{seriesItem.tmdbId}</span>}
            </div>

            <div>
              <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: 'clamp(1.7rem, 3.4vw, 2.5rem)' }}>
                {seriesItem.title}
              </h1>
              {seriesItem.originalTitle && seriesItem.originalTitle !== seriesItem.title && (
                <small style={{ color: 'var(--text-muted)' }}>
                  Original Title: {seriesItem.originalTitle}
                </small>
              )}
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
              {seriesItem.releaseYear && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Calendar size={15} color="#06B6D4" /> {seriesItem.releaseYear}
                </span>
              )}
              {seriesItem.totalSeasons && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Layers size={15} color="#7C3AED" /> {seriesItem.totalSeasons}{' '}
                  {seriesItem.totalSeasons === 1 ? 'Season' : 'Seasons'}
                </span>
              )}
              {seriesItem.director && <span>Creator / Director: {seriesItem.director}</span>}
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {(seriesItem.genres || []).map((genre) => (
                <span key={genre} className="ss-badge">
                  {genre}
                </span>
              ))}
            </div>

            <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.68 }}>
              {seriesItem.description || 'Official synopsis is currently unavailable for this series.'}
            </p>

            {/* Primary Actions */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 4 }}>
              {(seriesItem.trailerUrl || seriesItem.trailerEmbedUrl) && (
                <button
                  type="button"
                  className="ss-btn ss-btn-primary"
                  onClick={() => setTrailerTarget(seriesItem)}
                >
                  <Film size={16} /> Watch Trailer
                </button>
              )}

              <button
                type="button"
                className={saved ? 'ss-btn ss-btn-secondary' : 'ss-btn ss-btn-ghost'}
                onClick={() => toggleWatchlist(seriesItem.id)}
              >
                {saved ? <Check size={16} /> : <Plus size={16} />}
                {saved ? 'In Watchlist' : 'Add to Watchlist'}
              </button>

              <Link to={`/sphere-verdict/${seriesItem.id}`} className="ss-btn ss-btn-ghost">
                <ShieldCheck size={16} /> Sphere Verdict
              </Link>

              <a
                href={seriesItem.legalWatchUrl || seriesItem.legalWatchSearchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="ss-btn ss-btn-ghost"
              >
                <ExternalLink size={16} /> Where to Watch
              </a>
            </div>
          </div>
        </section>

        {/* Cast Connections */}
        {seriesItem.cast?.length > 0 && (
          <section className="ss-panel" style={{ display: 'grid', gap: 12 }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} color="#06B6D4" /> Cast — Explore in Sphere Cast
            </h2>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {seriesItem.cast.map((actorName) => (
                <Link
                  key={actorName}
                  to={`/sphere-cast/actor/${toActorId(actorName)}`}
                  className="ss-btn ss-btn-sm ss-btn-secondary"
                >
                  {actorName}
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* Season & Episode Selection */}
        <section className="ss-panel" style={{ display: 'grid', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.25rem' }}>
                Seasons & Episodes
              </h2>
              <small style={{ color: 'var(--text-muted)' }}>
                Select a season to view verified episode metadata or official streaming options.
              </small>
            </div>
            {seriesItem.streamingProviders?.length > 0 && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {seriesItem.streamingProviders.map((provider) => (
                  <span key={provider} className="ss-badge ss-badge-cyan">
                    {provider}
                  </span>
                ))}
              </div>
            )}
          </div>

          <SeasonSelector
            seasons={seasons}
            activeSeasonNumber={activeSeasonNumber}
            onSelect={setActiveSeasonNumber}
          />

          {activeSeason && (
            <div style={{ display: 'grid', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <strong>
                  {activeSeason.seasonTitle || `Season ${activeSeason.seasonNumber}`}
                  {activeSeason.releaseYear ? ` (${activeSeason.releaseYear})` : ''}
                </strong>
                {activeSeason.overview && (
                  <small style={{ color: 'var(--text-muted)' }}>{activeSeason.overview}</small>
                )}
              </div>

              {episodes.length > 0 ? (
                <div style={{ display: 'grid', gap: 10 }}>
                  {episodes.map((ep) => (
                    <EpisodeCard
                      key={ep.id || `${activeSeason.seasonNumber}-${ep.episodeNumber}`}
                      episode={ep}
                      seriesLegalUrl={seriesItem.legalWatchUrl || seriesItem.legalWatchSearchUrl}
                      seriesTrailerUrl={seriesItem.trailerUrl}
                      onWatchTrailer={
                        seriesItem.trailerUrl ? () => setTrailerTarget(seriesItem) : undefined
                      }
                    />
                  ))}
                </div>
              ) : (
                <div
                  style={{
                    padding: '20px 18px',
                    borderRadius: 12,
                    border: '1px dashed var(--border-subtle)',
                    background: 'var(--bg-elevated)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}
                >
                  <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    Episode-level breakdown is not available locally for {activeSeason.seasonTitle || `Season ${activeSeason.seasonNumber}`} yet.
                    We avoid inventing placeholder episodes.
                  </p>
                  <a
                    href={seriesItem.legalWatchUrl || seriesItem.legalWatchSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="ss-btn ss-btn-sm ss-btn-secondary"
                  >
                    <ExternalLink size={14} /> Check Episodes on Official Platform
                  </a>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Spoiler-Free Verdict Summary */}
        {verdict && (
          <section className="ss-panel" style={{ display: 'grid', gap: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={18} color="#22C55E" /> Spoiler-Free Sphere Verdict
              </h2>
              <Link to={`/sphere-verdict/${seriesItem.id}`} className="ss-btn ss-btn-sm ss-btn-secondary">
                Open Full Verdict
              </Link>
            </div>
            <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
              {verdict.finalVerdict}
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <span className="ss-badge ss-badge-purple">Pacing: {verdict.episodePacing || verdict.pacing}</span>
              <span className="ss-badge ss-badge-cyan">Commitment: {verdict.viewingCommitment || 'Multi-episode'}</span>
              <span className="ss-badge">Status: {verdict.seriesStatus || seriesItem.status || 'Available'}</span>
            </div>
          </section>
        )}

        {/* Similar Web Series */}
        {similarSeries.length > 0 && (
          <section className="ss-section">
            <div className="ss-section-header">
              <h2 className="ss-section-title">
                <Tv size={20} color="#7C3AED" /> Similar Web Series
              </h2>
            </div>
            <div className="ss-row-scroll">
              {similarSeries.map((s) => (
                <SeriesCard key={s.id} series={s} onWatchTrailer={setTrailerTarget} />
              ))}
            </div>
          </section>
        )}
      </div>

      <TrailerPlayer movie={trailerTarget} onClose={() => setTrailerTarget(null)} />
    </div>
  );
}
