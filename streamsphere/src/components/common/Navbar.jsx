import React, { useEffect, useMemo, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Search,
  Bookmark,
  User,
  Menu,
  X,
  LogOut,
  ShieldCheck,
  History,
  Sparkles,
  Film,
  Users,
  Shield,
  Tv,
  Compass,
  Home,
} from 'lucide-react';
import Logo from './Logo';
import Modal from './Modal';
import { useAuth } from '../../hooks/useAuth';
import { useWatchlist } from '../../hooks/useWatchlist';
import { useMovies } from '../../hooks/useMovies';
import { buildActorDirectory } from '../../data/actors';
import { searchActors } from '../../utils/actorSearch';
import { searchCatalogueRemoteOrLocal } from '../../services/catalogueService';
import { useDebounce } from '../../hooks/useDebounce';
import { getInitials } from '../../utils/formatters';

const NAV_LINKS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/movies', label: 'Movies', icon: Film },
  { to: '/web-series', label: 'Web Series', icon: Tv },
  { to: '/sphere-ai', label: 'Sphere AI', icon: Sparkles },
  { to: '/sphere-cast', label: 'Sphere Cast', icon: Users },
  { to: '/sphere-verdict', label: 'Sphere Verdict', icon: Shield },
  { to: '/sphere-connect', label: 'Sphere Connect', icon: Compass },
  { to: '/watchlist', label: 'Watchlist', icon: Bookmark },
];

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout, recentSearches, addSearchTerm, clearRecentSearches } = useAuth();
  const { watchlistIds } = useWatchlist();
  const { movies, series, allContent } = useMovies();
  const navigate = useNavigate();
  const location = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [dynamicMatches, setDynamicMatches] = useState([]);
  const [remoteActorMatches, setRemoteActorMatches] = useState([]);
  const [searchingRemote, setSearchingRemote] = useState(false);
  const debouncedSearch = useDebounce(searchInput, 220);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [location.pathname]);

  const isHeroPage = location.pathname === '/' && !scrolled;

  const actorsDirectory = useMemo(() => buildActorDirectory(allContent), [allContent]);

  const trimmedQuery = searchInput.trim().toLowerCase();

  useEffect(() => {
    const clean = debouncedSearch.trim();
    if (!searchOpen || clean.length < 2) {
      setDynamicMatches([]);
      setRemoteActorMatches([]);
      setSearchingRemote(false);
      return undefined;
    }
    const controller = new AbortController();
    let cancelled = false;
    setSearchingRemote(true);
    searchCatalogueRemoteOrLocal(allContent, clean, { limit: 6, signal: controller.signal })
      .then((res) => {
        if (cancelled) return;
        setDynamicMatches([...(res.movies || []), ...(res.series || [])]);
        setRemoteActorMatches(res.actors || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setSearchingRemote(false);
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [debouncedSearch, searchOpen, allContent]);

  const movieMatches = useMemo(() => {
    if (!trimmedQuery) return [];
    const remoteMovies = dynamicMatches.filter((d) => d.contentType !== 'SERIES');
    const localMovies = movies.filter((m) => m.title.toLowerCase().includes(trimmedQuery));
    const seen = new Set();
    return [...remoteMovies, ...localMovies]
      .filter((m) => {
        const k = String(m.id);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 5);
  }, [movies, dynamicMatches, trimmedQuery]);

  const seriesMatches = useMemo(() => {
    if (!trimmedQuery) return [];
    const remoteSeries = dynamicMatches.filter((d) => d.contentType === 'SERIES');
    const localSeries = series.filter((s) => s.title.toLowerCase().includes(trimmedQuery));
    const seen = new Set();
    return [...remoteSeries, ...localSeries]
      .filter((s) => {
        const k = String(s.id);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      })
      .slice(0, 5);
  }, [series, dynamicMatches, trimmedQuery]);

  const actorMatches = useMemo(() => {
    if (!trimmedQuery) return [];
    if (remoteActorMatches.length > 0) return remoteActorMatches.slice(0, 5);
    return searchActors(actorsDirectory, trimmedQuery).slice(0, 4);
  }, [actorsDirectory, remoteActorMatches, trimmedQuery]);

  const submitSearch = (q) => {
    const query = (q ?? searchInput).trim();
    if (!query) return;
    addSearchTerm(query);
    setSearchOpen(false);
    setSearchInput('');
    navigate(`/search?q=${encodeURIComponent(query)}`);
  };

  return (
    <>
      <header className={`ss-navbar ${isHeroPage ? 'ss-navbar-transparent' : 'ss-navbar-solid'}`}>
        <div className="ss-container ss-navbar-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
            <button
              type="button"
              className="ss-btn ss-btn-sm ss-btn-ghost ss-mobile-menu-btn"
              aria-label="Open navigation menu"
              onClick={() => setMobileOpen(true)}
            >
              <Menu size={20} />
            </button>

            <Link to="/" aria-label="StreamSphere Home" style={{ flexShrink: 0 }}>
              <Logo variant="full" size={28} />
            </Link>

            <nav className="ss-desktop-nav" aria-label="Main Navigation">
              {NAV_LINKS.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) => `ss-nav-link${isActive ? ' active' : ''}`}
                >
                  <Icon size={14} className="ss-nav-icon" />
                  <span>{label}</span>
                  {to === '/watchlist' && watchlistIds.length > 0 && (
                    <span className="ss-badge ss-badge-purple" style={{ padding: '1px 6px', fontSize: '0.68rem' }}>
                      {watchlistIds.length}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="ss-nav-actions" style={{ flexShrink: 0 }}>
            <button
              type="button"
              className="ss-btn ss-btn-sm ss-btn-ghost"
              onClick={() => setSearchOpen(true)}
              aria-label="Global search"
            >
              <Search size={17} />
            </button>

            {isAuthenticated ? (
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  className="ss-btn ss-btn-sm"
                  onClick={() => setUserMenuOpen((o) => !o)}
                  aria-expanded={userMenuOpen}
                  aria-haspopup="menu"
                >
                  <span
                    style={{
                      width: 24,
                      height: 24,
                      borderRadius: '50%',
                      background: 'var(--gradient-primary)',
                      display: 'grid',
                      placeItems: 'center',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                    }}
                  >
                    {getInitials(user?.name)}
                  </span>
                  <span>{user?.name}</span>
                </button>

                {userMenuOpen && (
                  <div
                    role="menu"
                    style={{
                      position: 'absolute',
                      right: 0,
                      top: 'calc(100% + 8px)',
                      width: 220,
                      background: 'var(--bg-modal)',
                      border: '1px solid var(--border-default)',
                      borderRadius: 14,
                      padding: 8,
                      boxShadow: 'var(--shadow-card)',
                      display: 'grid',
                      gap: 4,
                      zIndex: 60,
                    }}
                  >
                    <Link to="/profile" className="ss-nav-link" role="menuitem">
                      <User size={15} /> Profile
                    </Link>
                    <Link to="/history" className="ss-nav-link" role="menuitem">
                      <History size={15} /> Viewing History
                    </Link>
                    {isAdmin && (
                      <Link to="/admin/dashboard" className="ss-nav-link" role="menuitem">
                        <ShieldCheck size={15} /> Admin Studio
                      </Link>
                    )}
                    <button
                      type="button"
                      className="ss-nav-link"
                      role="menuitem"
                      style={{ border: 0, background: 'transparent', textAlign: 'left', color: '#fca5a5' }}
                      onClick={logout}
                    >
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display: 'flex', gap: 6 }}>
                <Link to="/login" className="ss-btn ss-btn-sm">
                  Sign In
                </Link>
                <Link to="/admin/login" className="ss-btn ss-btn-sm ss-desktop-nav" title="Admin Portal Login">
                  <ShieldCheck size={14} /> Admin
                </Link>
                <Link to="/register" className="ss-btn ss-btn-primary ss-btn-sm ss-desktop-nav">
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="ss-modal-backdrop" onClick={() => setMobileOpen(false)} style={{ justifyItems: 'start', padding: 0 }}>
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: 'min(300px, 85vw)',
              height: '100vh',
              background: 'var(--bg-secondary)',
              borderRight: '1px solid var(--border-default)',
              padding: 20,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <Logo variant="full" size={28} />
              <button type="button" className="ss-btn ss-icon-btn ss-btn-sm" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                <X size={16} />
              </button>
            </div>
            {NAV_LINKS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) => `ss-nav-link${isActive ? ' active' : ''}`}
              >
                <Icon size={16} /> {label}
              </NavLink>
            ))}
            <NavLink to="/history" className={({ isActive }) => `ss-nav-link${isActive ? ' active' : ''}`}>
              <History size={16} /> Viewing History
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={({ isActive }) => `ss-nav-link${isActive ? ' active' : ''}`}>
                <ShieldCheck size={16} /> Admin Studio
              </NavLink>
            )}
            {!isAuthenticated && (
              <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Link to="/login" className="ss-btn ss-btn-sm" style={{ flex: 1 }}>Sign In</Link>
                  <Link to="/register" className="ss-btn ss-btn-primary ss-btn-sm" style={{ flex: 1 }}>Sign Up</Link>
                </div>
                <Link to="/admin/login" className="ss-btn ss-btn-sm">
                  <ShieldCheck size={14} /> Admin Portal Login
                </Link>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Global Search Overlay (Movies, Web Series, Actors) */}
      <Modal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        title="Search StreamSphere"
        subtitle="Find movies, web series, actors, directors, or languages"
        maxWidth={660}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitSearch();
          }}
          style={{ display: 'flex', gap: 10, marginBottom: 16 }}
        >
          <input
            autoFocus
            type="search"
            className="ss-input"
            placeholder="Search movies, web series, actors, or languages..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="ss-btn ss-btn-primary">
            Search
          </button>
        </form>

        {searchingRemote && (
          <div style={{ marginBottom: 10, fontSize: '0.82rem', color: 'var(--cyan-bright)' }}>
            Searching extended movie &amp; series discovery...
          </div>
        )}

        {(movieMatches.length > 0 || seriesMatches.length > 0 || actorMatches.length > 0) && (
          <div style={{ display: 'grid', gap: 12, marginBottom: 16 }}>
            {movieMatches.length > 0 && (
              <div style={{ display: 'grid', gap: 6 }}>
                <small style={{ color: 'var(--text-muted)' }}>Movies</small>
                {movieMatches.map((m) => (
                  <Link
                    key={m.id}
                    to={`/movie/${m.id}`}
                    onClick={() => setSearchOpen(false)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span>
                      <strong>{m.title}</strong>{' '}
                      <small style={{ color: 'var(--text-muted)' }}>
                        ({m.releaseYear || '—'}) · {m.language}
                      </small>
                    </span>
                    <span className="ss-badge ss-badge-purple">Movie</span>
                  </Link>
                ))}
              </div>
            )}

            {seriesMatches.length > 0 && (
              <div style={{ display: 'grid', gap: 6 }}>
                <small style={{ color: 'var(--text-muted)' }}>Web Series</small>
                {seriesMatches.map((s) => (
                  <Link
                    key={s.id}
                    to={`/web-series/${s.id}`}
                    onClick={() => setSearchOpen(false)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '8px 12px',
                      borderRadius: 10,
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-subtle)',
                    }}
                  >
                    <span>
                      <strong>{s.title}</strong>{' '}
                      <small style={{ color: 'var(--text-muted)' }}>
                        ({s.releaseYear || '—'}) · {s.language}
                      </small>
                    </span>
                    <span className="ss-badge ss-badge-cyan">Web Series</span>
                  </Link>
                ))}
              </div>
            )}

            {actorMatches.length > 0 && (
              <div style={{ display: 'grid', gap: 6 }}>
                <small style={{ color: 'var(--text-muted)' }}>Actors</small>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {actorMatches.map((actor) => (
                    <Link
                      key={actor.id}
                      to={`/sphere-cast/actor/${actor.id}`}
                      onClick={() => setSearchOpen(false)}
                      className="ss-btn ss-btn-sm ss-btn-secondary"
                    >
                      <Users size={13} /> {actor.name} ({actor.totalCount})
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {recentSearches.length > 0 && (
          <div style={{ marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
              <small style={{ color: 'var(--text-muted)' }}>Recent Searches</small>
              <button
                type="button"
                className="ss-btn ss-btn-ghost ss-btn-sm"
                style={{ padding: '2px 6px' }}
                onClick={clearRecentSearches}
              >
                Clear
              </button>
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {recentSearches.map((term) => (
                <button key={term} type="button" className="ss-btn ss-btn-sm" onClick={() => submitSearch(term)}>
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <small style={{ color: 'var(--text-muted)', display: 'block', marginBottom: 8 }}>
            Suggested Searches
          </small>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {['Drishyam', 'Mirzapur', 'Shah Rukh Khan', 'Pankaj Tripathi', 'Dark', 'Panchayat'].map((sug) => (
              <button key={sug} type="button" className="ss-btn ss-btn-sm ss-btn-ghost" onClick={() => submitSearch(sug)}>
                {sug}
              </button>
            ))}
          </div>
        </div>
      </Modal>
    </>
  );
}
