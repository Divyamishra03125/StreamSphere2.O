import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Tv, ExternalLink, Play } from 'lucide-react';
import { useMovies } from '../hooks/useMovies';
import { getMovieViewingSummary, getSupportedProviders } from '../services/providerService';
import ProviderCard from '../components/connect/ProviderCard';
import ProviderFilters from '../components/connect/ProviderFilters';
import PosterArtwork from '../components/movies/PosterArtwork';
import AvailabilityBadge from '../components/movies/AvailabilityBadge';
import { formatDuration } from '../utils/formatters';
import { isDirectHtml5Playable } from '../utils/videoSourceValidator';

export default function SphereConnect() {
  const { allContent } = useMovies();
  const providers = getSupportedProviders();

  const [selectedProviders, setSelectedProviders] = useState([]);
  const [region, setRegion] = useState('IN');
  const [accessFilter, setAccessFilter] = useState('all');
  const [contentType, setContentType] = useState('ALL');
  const [language, setLanguage] = useState('All');
  const [genre, setGenre] = useState('All');

  const toggleProvider = (id) => {
    setSelectedProviders((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  const results = useMemo(() => {
    return allContent
      .filter((m) => {
        if (contentType !== 'ALL' && (m.contentType || 'MOVIE') !== contentType) return false;
        if (language !== 'All' && m.language !== language) return false;
        if (genre !== 'All' && !(m.genres || []).includes(genre)) return false;
        const isFree = Boolean(m.videoUrl);
        if (accessFilter === 'free' && !isFree) return false;
        if (accessFilter === 'subscription' && isFree) return false;
        if (selectedProviders.includes('internet-archive') && !m.legalWatchUrl?.includes('archive.org')) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        const mediaA = a.videoUrl ? 3 : a.posterUrl ? 2 : 0;
        const mediaB = b.videoUrl ? 3 : b.posterUrl ? 2 : 0;
        return mediaB - mediaA || (b.rating || 0) - (a.rating || 0);
      })
      .slice(0, 24);
  }, [allContent, contentType, language, genre, accessFilter, selectedProviders]);

  return (
    <div className="ss-container" style={{ paddingTop: 28 }}>
      <div style={{ marginBottom: 24, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14, alignItems: 'flex-end' }}>
        <div>
          <span className="ss-badge ss-badge-cyan">
            <Tv size={12} /> Sphere Connect · Legal OTT Discovery
          </span>
          <h1 className="ss-h1" style={{ margin: '10px 0 6px' }}>
            Cross-Platform Entertainment Discovery
          </h1>
          <p style={{ margin: 0, color: 'var(--text-muted)', maxWidth: 740 }}>
            Find legal viewing options across supported OTT platforms and open-cinema archives for both movies and web series.
          </p>
        </div>

        <div className="ss-segment" role="group" aria-label="Filter content type">
          {[
            { id: 'ALL', label: 'All' },
            { id: 'MOVIE', label: 'Movies' },
            { id: 'SERIES', label: 'Web Series' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={contentType === opt.id ? 'active' : ''}
              onClick={() => setContentType(opt.id)}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Supported Providers */}
      <section style={{ marginBottom: 20 }}>
        <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 10 }}>
          Filter or jump to your preferred streaming platforms:
        </small>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
            gap: 10,
          }}
        >
          {providers.map((p) => (
            <ProviderCard
              key={p.id}
              provider={p}
              selected={selectedProviders.includes(p.id)}
              onToggle={toggleProvider}
            />
          ))}
        </div>
      </section>

      <div style={{ marginBottom: 24 }}>
        <ProviderFilters
          region={region}
          setRegion={setRegion}
          accessFilter={accessFilter}
          setAccessFilter={setAccessFilter}
          language={language}
          setLanguage={setLanguage}
          genre={genre}
          setGenre={setGenre}
        />
      </div>

      <div style={{ marginBottom: 14, color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Showing {results.length} titles for Region: <strong style={{ color: '#F8FAFC' }}>{region}</strong>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
          gap: 16,
        }}
      >
        {results.map((item) => {
          const isSeries = item.contentType === 'SERIES';
          const detailsUrl = isSeries ? `/web-series/${item.id}` : `/movie/${item.id}`;
          const viewing = getMovieViewingSummary(item);
          const playable = !isSeries && isDirectHtml5Playable(item.videoUrl || item.fullMovieUrl);
          return (
            <article
              key={item.id}
              className="ss-panel"
              style={{
                padding: 14,
                display: 'grid',
                gridTemplateColumns: '84px 1fr',
                gap: 14,
                alignItems: 'center',
              }}
            >
              <Link to={detailsUrl} style={{ borderRadius: 10, overflow: 'hidden', aspectRatio: '2 / 3' }}>
                <PosterArtwork movie={item} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </Link>

              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 6 }}>
                  <span className={`ss-badge ${isSeries ? 'ss-badge-cyan' : 'ss-badge-purple'}`}>
                    {isSeries ? 'Series' : 'Movie'}
                  </span>
                  <AvailabilityBadge movie={item} />
                </div>
                <Link to={detailsUrl}>
                  <strong style={{ display: 'block', marginBottom: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.title}
                  </strong>
                </Link>
                <small style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 10 }}>
                  {item.language} · {item.releaseYear} ·{' '}
                  {isSeries
                    ? `${item.totalSeasons || 1} Season${(item.totalSeasons || 1) === 1 ? '' : 's'}`
                    : formatDuration(item.duration)}
                </small>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {playable ? (
                    <Link to={`/watch/${item.id}`} className="ss-btn ss-btn-primary ss-btn-sm">
                      <Play size={13} fill="currentColor" /> Play Now
                    </Link>
                  ) : null}
                  {viewing.url && (
                    <a
                      href={viewing.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ss-btn ss-btn-sm"
                    >
                      <ExternalLink size={13} /> {viewing.actionLabel}
                    </a>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
