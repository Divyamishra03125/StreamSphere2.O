import React from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';
import { APP_TAGLINE } from '../../utils/constants';
import { useMovies } from '../../hooks/useMovies';

export default function Footer() {
  const { movies, series } = useMovies();
  const hindiMoviesCount = movies.filter((m) => m.language === 'Hindi').length;

  return (
    <footer className="ss-footer">
      <div className="ss-container">
        <div className="ss-footer-grid">
          <div>
            <Logo variant="full" size={30} />
            <p style={{ margin: '10px 0 8px', color: 'var(--text-secondary)', fontWeight: 600 }}>
              {APP_TAGLINE}
            </p>
            <p style={{ margin: 0, maxWidth: 420, lineHeight: 1.6 }}>
              AI-powered movie and web series discovery platform featuring Sphere Cast, Sphere Verdict,
              Sphere AI, and legal Sphere Connect viewing discovery.
            </p>
          </div>

          <div>
            <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: 10 }}>
              Explore &amp; Intelligence
            </strong>
            <div style={{ display: 'grid', gap: 8 }}>
              <Link to="/">Home</Link>
              <Link to="/movies">Movies</Link>
              <Link to="/web-series">Web Series</Link>
              <Link to="/sphere-ai">Sphere AI</Link>
              <Link to="/sphere-cast">Sphere Cast</Link>
              <Link to="/sphere-verdict">Sphere Verdict</Link>
            </div>
          </div>

          <div>
            <strong style={{ color: 'var(--text-primary)', display: 'block', marginBottom: 10 }}>
              Platform
            </strong>
            <div style={{ display: 'grid', gap: 8 }}>
              <Link to="/sphere-connect">Sphere Connect</Link>
              <Link to="/watchlist">Watchlist</Link>
              <Link to="/history">Viewing History</Link>
              <Link to="/about">About &amp; Attribution</Link>
              <Link to="/profile">Account Profile</Link>
              <Link to="/admin/login">Admin Login</Link>
            </div>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid var(--border-subtle)',
            paddingTop: 18,
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            gap: 12,
            fontSize: '0.82rem',
          }}
        >
          <span>
            © {new Date().getFullYear()} StreamSphere · Academic Final-Year Frontend Project ·{' '}
            {movies.length} movies ({hindiMoviesCount} Hindi) &amp; {series.length} web series
          </span>
          <span>
            Open cinema streams via Blender Open Movies &amp; Internet Archive · Metadata enrichment structured
            for TMDB API proxy &amp; Spring Boot (not endorsed or certified by TMDB)
          </span>
        </div>
      </div>
    </footer>
  );
}
