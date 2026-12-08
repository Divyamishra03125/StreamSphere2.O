import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import MovieCard from './MovieCard';

export default function MovieCarousel({
  title,
  icon: Icon,
  movies = [],
  variant = 'portrait',
  viewAllTo,
  onWatchTrailer,
  onRemoveHistory,
  badge,
}) {
  const rowRef = useRef(null);

  if (!movies || movies.length === 0) return null;

  const scrollRow = (dir) => {
    if (!rowRef.current) return;
    const distance = Math.max(320, rowRef.current.clientWidth * 0.72);
    rowRef.current.scrollBy({ left: dir * distance, behavior: 'smooth' });
  };

  return (
    <section className="ss-section">
      <div className="ss-section-header">
        <h2 className="ss-section-title">
          {Icon && <Icon size={20} color="#7C3AED" />}
          <span>{title}</span>
          {badge && <span className="ss-badge ss-badge-cyan">{badge}</span>}
        </h2>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {viewAllTo && (
            <Link to={viewAllTo} className="ss-btn ss-btn-sm ss-btn-ghost">
              View All <ArrowRight size={14} />
            </Link>
          )}
          <button
            type="button"
            className="ss-btn ss-icon-btn"
            aria-label={`Scroll ${title} left`}
            onClick={() => scrollRow(-1)}
          >
            <ChevronLeft size={17} />
          </button>
          <button
            type="button"
            className="ss-btn ss-icon-btn"
            aria-label={`Scroll ${title} right`}
            onClick={() => scrollRow(1)}
          >
            <ChevronRight size={17} />
          </button>
        </div>
      </div>

      <div
        className={variant === 'landscape' ? 'ss-row-scroll-wide' : 'ss-row-scroll'}
        ref={rowRef}
      >
        {movies.map((m) => (
          <MovieCard
            key={m.id}
            movie={m}
            variant={variant}
            onWatchTrailer={onWatchTrailer}
            onRemoveHistory={onRemoveHistory}
          />
        ))}
      </div>
    </section>
  );
}
