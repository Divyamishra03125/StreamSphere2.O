import React from 'react';
import { Link } from 'react-router-dom';
import { APP_TAGLINE } from '../utils/constants';

export default function About() {
  return (
    <div className="ss-container" style={{ paddingTop: 32, maxWidth: 920 }}>
      <section className="ss-panel" style={{ display: 'grid', gap: 16 }}>
        <span className="ss-badge ss-badge-purple" style={{ justifySelf: 'start' }}>
          {APP_TAGLINE}
        </span>
        <h1 className="ss-h1">About StreamSphere</h1>
        <p style={{ color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
          StreamSphere is an AI-powered movie and web series discovery platform designed to help
          viewers explore Hindi, regional, and international cinema and episodic series, explore favorite actors
          via Sphere Cast, evaluate titles without spoilers via Sphere Verdict, and locate legal streaming platforms
          via Sphere Connect.
        </p>

        <h2 className="ss-h2" style={{ fontSize: '1.2rem', marginTop: 8 }}>Content Attribution &amp; Licensing</h2>
        <ul style={{ color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0, paddingLeft: 20 }}>
          <li>Open-license animated films provided courtesy of the Blender Foundation Open Movie projects.</li>
          <li>Public-domain classic cinema streams sourced from the Internet Archive feature films collection.</li>
          <li>Official trailers embedded via YouTube official channels and links.</li>
          <li>
            Live entertainment metadata, watch providers, and poster enrichment structured for TMDB API proxy &amp;
            Spring Boot backend integration. This product uses TMDB-compatible architecture but is not endorsed or
            certified by TMDB.
          </li>
        </ul>

        <div style={{ display: 'flex', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
          <Link to="/movies" className="ss-btn ss-btn-primary">Browse Movies</Link>
          <Link to="/web-series" className="ss-btn ss-btn-secondary">Browse Web Series</Link>
          <Link to="/sphere-cast" className="ss-btn">Try Sphere Cast</Link>
          <Link to="/sphere-verdict" className="ss-btn">Try Sphere Verdict</Link>
        </div>
      </section>
    </div>
  );
}
