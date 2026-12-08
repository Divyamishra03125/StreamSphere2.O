import React from 'react';
import MovieCard from './MovieCard';
import { SkeletonCard } from '../common/Skeleton';

export default function MovieGrid({
  movies = [],
  loading = false,
  variant = 'portrait',
  onWatchTrailer,
  onRemoveHistory,
}) {
  if (loading) {
    return (
      <div className="ss-grid">
        {Array.from({ length: 12 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    );
  }

  return (
    <div className="ss-grid">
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
  );
}
