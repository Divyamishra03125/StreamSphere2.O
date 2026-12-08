import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Film,
  Info,
  Plus,
  Check,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Star,
} from 'lucide-react';
import AvailabilityBadge from './AvailabilityBadge';
import { useWatchlist } from '../../hooks/useWatchlist';
import { formatDuration } from '../../utils/formatters';
import { isDirectHtml5Playable } from '../../utils/videoSourceValidator';

export default function MovieHero({ slides = [], onWatchTrailer }) {
  const navigate = useNavigate();
  const { isInWatchlist, toggleWatchlist } = useWatchlist();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [bgStatus, setBgStatus] = useState({});

  useEffect(() => {
    if (paused || slides.length <= 1) return undefined;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReduced) return undefined;

    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % slides.length);
    }, 8000);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  if (!slides.length) return null;
  const movie = slides[index] || slides[0];
  const playable = isDirectHtml5Playable(movie.videoUrl || movie.fullMovieUrl);
  const hasTrailer = Boolean(movie.trailerEmbedUrl || movie.trailerUrl);
  const saved = isInWatchlist(movie.id);

  // Use verified backdropUrl for full-bleed background when it passes natural landscape ratio & resolution.
  const rawBackdrop = movie.backdropUrl || null;
  const backdropState = rawBackdrop ? bgStatus[rawBackdrop] : 'portrait';
  const useFullBleedBackdrop = Boolean(rawBackdrop) && backdropState !== 'reject';

  const handleBackdropLoad = (e) => {
    const img = e.currentTarget;
    const ok =
      img.naturalWidth >= 600 &&
      img.naturalHeight >= 300 &&
      img.naturalWidth / img.naturalHeight >= 1.28;
    if (!ok && rawBackdrop) {
      setBgStatus((prev) => ({ ...prev, [rawBackdrop]: 'reject' }));
    }
  };

  return (
    <section
      className="ss-hero"
      tabIndex={0}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onKeyDown={(e) => {
        if (slides.length <= 1) return;
        if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % slides.length);
        if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + slides.length) % slides.length);
      }}
      aria-label="Featured Movie Carousel"
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={movie.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28 }}
          style={{ position: 'absolute', inset: 0 }}
        >
          {useFullBleedBackdrop ? (
            <img
              src={rawBackdrop}
              alt={`${movie.title} backdrop`}
              referrerPolicy="no-referrer"
              className="ss-hero-bg"
              onLoad={handleBackdropLoad}
              onError={() => setBgStatus((prev) => ({ ...prev, [rawBackdrop]: 'reject' }))}
            />
          ) : null}
          <div className="ss-hero-scrim" />
        </motion.div>
      </AnimatePresence>

      <div className="ss-hero-content">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span className="ss-badge ss-badge-purple">
            <Sparkles size={12} /> Featured Movie
          </span>
          <AvailabilityBadge movie={movie} />
          <span className="ss-badge ss-badge-cyan">{movie.language}</span>
          <span className="ss-badge">
            {movie.releaseYear} · {formatDuration(movie.duration)}
          </span>
          {movie.rating && (
            <span className="ss-badge">
              <Star size={11} fill="#FACC15" color="#FACC15" /> {movie.rating}
            </span>
          )}
        </div>

        <h1 className="ss-hero-title">{movie.title}</h1>
        {movie.description && <p className="ss-hero-desc">{movie.description}</p>}

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {playable ? (
            <button
              type="button"
              className="ss-btn ss-btn-primary"
              onClick={() => navigate(`/watch/${movie.id}`)}
            >
              <Play size={16} fill="currentColor" /> Play Movie
            </button>
          ) : hasTrailer && onWatchTrailer ? (
            <button
              type="button"
              className="ss-btn ss-btn-primary"
              onClick={() => onWatchTrailer(movie)}
            >
              <Film size={16} /> Watch Trailer
            </button>
          ) : null}

          {playable && hasTrailer && onWatchTrailer && (
            <button type="button" className="ss-btn" onClick={() => onWatchTrailer(movie)}>
              <Film size={16} /> Watch Trailer
            </button>
          )}

          <Link to={`/movie/${movie.id}`} className="ss-btn">
            <Info size={16} /> More Information
          </Link>

          <button type="button" className="ss-btn" onClick={() => toggleWatchlist(movie.id)}>
            {saved ? <Check size={16} /> : <Plus size={16} />}
            {saved ? 'In Watchlist' : 'Add to Watchlist'}
          </button>
        </div>

        {slides.length > 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 22 }}>
            <button
              type="button"
              className="ss-btn ss-icon-btn ss-btn-sm"
              aria-label="Previous featured movie"
              onClick={() => {
                setPaused(true);
                setIndex((i) => (i - 1 + slides.length) % slides.length);
              }}
            >
              <ChevronLeft size={16} />
            </button>

            <div style={{ display: 'flex', gap: 6 }}>
              {slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  aria-label={`Go to ${s.title}`}
                  onClick={() => {
                    setPaused(true);
                    setIndex(idx);
                  }}
                  style={{
                    width: idx === index ? 26 : 8,
                    height: 8,
                    borderRadius: 999,
                    border: 0,
                    padding: 0,
                    background:
                      idx === index
                        ? 'var(--gradient-primary)'
                        : 'rgba(255,255,255,0.28)',
                    transition: 'all 220ms ease',
                  }}
                />
              ))}
            </div>

            <button
              type="button"
              className="ss-btn ss-icon-btn ss-btn-sm"
              aria-label="Next featured movie"
              onClick={() => {
                setPaused(true);
                setIndex((i) => (i + 1) % slides.length);
              }}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {!useFullBleedBackdrop && movie.posterUrl && (
        <div className="ss-hero-poster-card">
          <img
            src={movie.posterUrl}
            alt={movie.title}
            referrerPolicy="no-referrer"
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        </div>
      )}
    </section>
  );
}
