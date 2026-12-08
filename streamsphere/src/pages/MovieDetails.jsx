import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import {
  Play,
  Film,
  Plus,
  Check,
  Heart,
  Share2,
  ExternalLink,
  Clock,
  Calendar,
  Languages,
  Star,
  Shield,
  Info,
  Users,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { useWatchlist } from '../hooks/useWatchlist';
import { useAuth } from '../hooks/useAuth';
import { formatDuration } from '../utils/formatters';
import { resolvePlaybackMode } from '../services/streamingService';
import { getMovieViewingSummary, getSupportedProviders } from '../services/providerService';
import { getAvailableVerdict } from '../services/verdictService';
import { resolveItemFromCatalogueOrCache } from '../services/catalogueService';
import { toActorId } from '../data/actors';
import PosterArtwork from '../components/movies/PosterArtwork';
import AvailabilityBadge from '../components/movies/AvailabilityBadge';
import MovieGrid from '../components/movies/MovieGrid';
import TrailerPlayer from '../components/player/TrailerPlayer';
import EmptyState from '../components/common/EmptyState';

export default function MovieDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { movies, enrichMovie } = useMovies();
  const { isInWatchlist, toggleWatchlist } = useWatchlist();
  const { likes, toggleLike } = useAuth();

  const [trailerOpen, setTrailerOpen] = useState(false);

  const movie = useMemo(() => resolveItemFromCatalogueOrCache(id, movies), [movies, id]);

  useEffect(() => {
    if (movie && !movie.posterUrl) {
      enrichMovie(movie);
    }
  }, [movie, enrichMovie]);

  const availableVerdict = useMemo(
    () => (movie ? getAvailableVerdict(movie) : null),
    [movie]
  );

  const relatedMovies = useMemo(() => {
    if (!movie) return [];
    return movies
      .filter(
        (m) =>
          m.id !== movie.id &&
          (m.genres.some((g) => movie.genres.includes(g)) || m.language === movie.language)
      )
      .sort((a, b) => {
        const aSameLang = a.language === movie.language ? 1 : 0;
        const bSameLang = b.language === movie.language ? 1 : 0;
        return bSameLang - aSameLang || (b.rating || 0) - (a.rating || 0);
      })
      .slice(0, 6);
  }, [movie, movies]);

  if (!movie) {
    return (
      <div className="ss-container" style={{ paddingTop: 48 }}>
        <EmptyState
          title="Movie Not Found"
          description="We could not locate this movie in the StreamSphere catalogue."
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
  const providers = getSupportedProviders();
  const saved = isInWatchlist(movie.id);
  const liked = likes.includes(movie.id);
  const hasTrailer = Boolean(movie.trailerEmbedUrl || movie.trailerUrl || movie.trailerSearchUrl);

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title: movie.title, url: window.location.href });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Movie link copied to clipboard');
      }
    } catch {
      toast.success('Share link ready');
    }
  };

  return (
    <div className="ss-container" style={{ paddingTop: 24 }}>
      {/* Cinematic Hero Details Card */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="ss-panel"
        style={{
          position: 'relative',
          overflow: 'hidden',
          padding: 'clamp(22px, 4vw, 46px)',
          background: 'var(--bg-elevated)',
        }}
      >
        {(movie.backdropUrl || movie.posterUrl) && (
          <div style={{ position: 'absolute', inset: 0, opacity: 0.16, pointerEvents: 'none' }}>
            <img
              src={movie.backdropUrl || movie.posterUrl}
              alt=""
              referrerPolicy="no-referrer"
              style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'blur(4px)' }}
            />
            <div style={{ position: 'absolute', inset: 0, background: 'var(--gradient-hero)' }} />
          </div>
        )}

        <div
          className="ss-details-grid"
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'grid',
            gridTemplateColumns: '280px 1fr',
            gap: 32,
            alignItems: 'start',
          }}
        >
          <div
            className="ss-details-poster"
            style={{
              width: '100%',
              aspectRatio: '2 / 3',
              borderRadius: 14,
              overflow: 'hidden',
              border: '1px solid var(--border-default)',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <PosterArtwork movie={movie} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
              <AvailabilityBadge movie={movie} />
              <span className="ss-badge ss-badge-cyan">
                <Languages size={12} /> {movie.language}
              </span>
              {movie.ageRating && <span className="ss-badge">{movie.ageRating}</span>}
              {(movie.genres || []).map((g) => (
                <span key={g} className="ss-badge ss-badge-purple">
                  {g}
                </span>
              ))}
            </div>

            <h1 className="ss-h1" style={{ marginBottom: 6 }}>
              {movie.title}
            </h1>
            {movie.originalTitle && movie.originalTitle !== movie.title && (
              <div style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginBottom: 10 }}>
                Original Title: {movie.originalTitle}
              </div>
            )}

            <div
              style={{
                display: 'flex',
                gap: 18,
                flexWrap: 'wrap',
                color: 'var(--text-secondary)',
                fontSize: '0.94rem',
                margin: '12px 0 18px',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Calendar size={15} color="#06B6D4" /> {movie.releaseYear || 'Year N/A'}
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Clock size={15} color="#06B6D4" /> {formatDuration(movie.duration)}
              </span>
              {movie.rating !== null && movie.rating !== undefined && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <Star size={15} fill="#FACC15" color="#FACC15" /> {movie.rating} / 10
                  {movie.ratingSource ? ` (${movie.ratingSource})` : ''}
                </span>
              )}
              {movie.tmdbId && (
                <span className="ss-badge">TMDB #{movie.tmdbId}</span>
              )}
            </div>

            <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, fontSize: '1.02rem', marginBottom: 22 }}>
              {movie.description || 'Official synopsis is currently unavailable for this title.'}
            </p>

            {/* Primary Actions */}
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 16 }}>
              {playback.playable ? (
                <button
                  type="button"
                  className="ss-btn ss-btn-primary"
                  onClick={() => navigate(`/watch/${movie.id}`)}
                >
                  <Play size={16} fill="currentColor" /> Play Movie
                </button>
              ) : null}

              {hasTrailer && (
                <button
                  type="button"
                  className={`ss-btn ${playback.playable ? 'ss-btn-secondary' : 'ss-btn-primary'}`}
                  onClick={() => setTrailerOpen(true)}
                >
                  <Film size={16} /> Watch Trailer
                </button>
              )}

              <button type="button" className="ss-btn" onClick={() => toggleWatchlist(movie.id)}>
                {saved ? <Check size={16} /> : <Plus size={16} />}
                {saved ? 'In Watchlist' : 'Add to Watchlist'}
              </button>

              <button type="button" className="ss-btn" onClick={() => toggleLike(movie.id)}>
                <Heart
                  size={16}
                  fill={liked ? '#EC4899' : 'none'}
                  color={liked ? '#EC4899' : '#F8FAFC'}
                />
                {liked ? 'Liked' : 'Like'}
              </button>

              <button type="button" className="ss-btn" onClick={handleShare}>
                <Share2 size={16} /> Share
              </button>

              {viewing.url && (
                <a
                  href={viewing.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ss-btn"
                >
                  <ExternalLink size={16} /> {viewing.actionLabel}
                </a>
              )}
            </div>

            {!playback.playable && (
              <p
                style={{
                  margin: '0 0 20px',
                  fontSize: '0.86rem',
                  color: 'var(--text-muted)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                }}
              >
                <Info size={14} color="#06B6D4" />
                <span>
                  Full-length playback is not available on StreamSphere. Explore trailers or legal viewing
                  options.
                </span>
              </p>
            )}

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                gap: 16,
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 18,
              }}
            >
              <div>
                <small style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Director</small>
                <strong>{movie.director || 'Not specified'}</strong>
              </div>
              <div>
                <small style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>Cast</small>
                <span>{movie.cast?.length ? movie.cast.join(', ') : 'Cast details pending'}</span>
              </div>
              <div>
                <small style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                  Available Languages
                </small>
                <span>{(movie.availableLanguages || [movie.language]).join(', ')}</span>
              </div>
              <div>
                <small style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
                  Subtitles &amp; License
                </small>
                <span>
                  {movie.subtitles?.length
                    ? movie.subtitles.map((s) => s.label).join(', ')
                    : movie.licenseInformation || 'Metadata entry'}
                </span>
              </div>
            </div>

            {movie.contentAdvisories?.length > 0 && (
              <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                <Shield size={14} color="#A78BFA" />
                <span>Content Advisory: {movie.contentAdvisories.join(', ')}</span>
              </div>
            )}
          </div>
        </div>
      </motion.section>

      {/* Cinema Intelligence Discovery Strip (Cast & Verdict) */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 18,
          marginTop: 24,
        }}
      >
        {/* 1. Cast Filmography Links (hidden if cast empty) */}
        {movie.cast?.length > 0 && (
          <div className="ss-panel" style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
            <h2 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} color="#7C3AED" /> Explore Cast in Sphere Cast
            </h2>
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              Click any actor to explore all their movies and web series in Sphere Cast:
            </p>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {movie.cast.slice(0, 6).map((actorName) => (
                <Link
                  key={actorName}
                  to={`/sphere-cast/actor/${toActorId(actorName)}`}
                  className="ss-badge ss-badge-cyan"
                >
                  {actorName}
                </Link>
              ))}
            </div>
            <Link to="/sphere-cast" className="ss-btn ss-btn-sm" style={{ justifySelf: 'start' }}>
              Search Actors in Sphere Cast <ArrowRight size={13} />
            </Link>
          </div>
        )}

        {/* 3. Sphere Verdict (spoiler-free insight + link to full verdict) */}
        <div className="ss-panel" style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} color="#22C55E" /> Sphere Verdict
          </h2>
          {availableVerdict ? (
            <>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <span className="ss-badge ss-badge-success">Spoiler-Free</span>
                <span className="ss-badge">{availableVerdict.pacing}</span>
              </div>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                {availableVerdict.finalVerdict}
              </p>
            </>
          ) : (
            <p style={{ margin: 0, fontSize: '0.86rem', color: 'var(--text-muted)' }}>
              Get spoiler-free storytelling, pacing, and audience suitability insights for {movie.title}.
            </p>
          )}
          <Link to={`/sphere-verdict/${movie.id}`} className="ss-btn ss-btn-sm" style={{ justifySelf: 'start' }}>
            Open Complete Verdict <ArrowRight size={13} />
          </Link>
        </div>

        {/* 4. Where to Watch */}
        <div className="ss-panel" style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ExternalLink size={18} color="#06B6D4" /> Where to Watch
          </h2>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.86rem' }}>
            {viewing.isSearchOnly
              ? 'Playback occurs outside StreamSphere on licensed partner platforms:'
              : 'Available through verified streaming partners:'}
          </p>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {providers.slice(0, 5).map((prov) => (
              <a
                key={prov.id}
                href={prov.url}
                target="_blank"
                rel="noopener noreferrer"
                className="ss-btn ss-btn-sm"
              >
                {prov.name}
              </a>
            ))}
          </div>
          {viewing.url && (
            <a
              href={viewing.url}
              target="_blank"
              rel="noopener noreferrer"
              className="ss-btn ss-btn-primary ss-btn-sm"
              style={{ justifySelf: 'start' }}
            >
              <ExternalLink size={14} /> {viewing.actionLabel}
            </a>
          )}
        </div>
      </section>

      {relatedMovies.length > 0 && (
        <section className="ss-section">
          <h2 className="ss-section-title" style={{ marginBottom: 16 }}>
            Similar &amp; Related Movies
          </h2>
          <MovieGrid movies={relatedMovies} onWatchTrailer={() => setTrailerOpen(true)} />
        </section>
      )}

      {trailerOpen && <TrailerPlayer movie={movie} onClose={() => setTrailerOpen(false)} />}
    </div>
  );
}
