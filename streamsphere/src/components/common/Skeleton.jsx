import React from 'react';

export function SkeletonCard() {
  return (
    <div className="ss-card" aria-hidden="true">
      <div className="ss-skeleton" style={{ aspectRatio: '2 / 3', width: '100%', borderRadius: 0 }} />
      <div className="ss-card-body">
        <div className="ss-skeleton" style={{ height: 16, width: '82%' }} />
        <div className="ss-skeleton" style={{ height: 12, width: '58%', marginTop: 4 }} />
      </div>
    </div>
  );
}

export function SkeletonHero() {
  return (
    <div
      className="ss-skeleton"
      style={{ height: 480, width: '100%', marginTop: 16, borderRadius: 'var(--radius-container)' }}
      aria-hidden="true"
    />
  );
}

export function SkeletonList({ rows = 4 }) {
  return (
    <div style={{ display: 'grid', gap: 12 }} aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="ss-skeleton" style={{ height: 64, width: '100%' }} />
      ))}
    </div>
  );
}

export default SkeletonCard;
