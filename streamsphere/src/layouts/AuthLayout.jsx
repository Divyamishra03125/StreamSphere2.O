import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import Logo from '../components/common/Logo';
import { APP_TAGLINE } from '../utils/constants';
import { useMovies } from '../hooks/useMovies';
import PosterArtwork from '../components/movies/PosterArtwork';

export default function AuthLayout() {
  const { movies } = useMovies();
  const showcase = movies.filter((m) => m.posterUrl).slice(0, 6);

  return (
    <div
      className="ss-auth-split"
      style={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: '1.05fr 1fr',
      }}
    >
      <aside
        className="ss-auth-collage"
        style={{
          position: 'relative',
          padding: 40,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          background: 'var(--bg-secondary)',
          borderRight: '1px solid var(--border-subtle)',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 12,
            padding: 18,
            opacity: 0.25,
            filter: 'saturate(1.1)',
          }}
        >
          {showcase.map((m) => (
            <div key={m.id} style={{ borderRadius: 12, overflow: 'hidden' }}>
              <PosterArtwork movie={m} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          ))}
        </div>

        <div style={{ position: 'relative', zIndex: 2 }}>
          <Link to="/">
            <Logo variant="full" size={34} />
          </Link>
        </div>

        <div style={{ position: 'relative', zIndex: 2, maxWidth: 460 }}>
          <span className="ss-badge ss-badge-purple" style={{ marginBottom: 14 }}>
            {APP_TAGLINE}
          </span>
          <h2 className="ss-h1" style={{ marginBottom: 12 }}>
            Collaborative Movie Discovery Made Effortless.
          </h2>
          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.65 }}>
            Build your personal watchlist, ask Sphere AI in English, Hindi, or Hinglish, and vote on one
            movie with friends in Sphere Together.
          </p>
        </div>
      </aside>

      <main style={{ display: 'grid', placeItems: 'center', padding: '32px 20px' }}>
        <div style={{ width: 'min(440px, 100%)' }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}
