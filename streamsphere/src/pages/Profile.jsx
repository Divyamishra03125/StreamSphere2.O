import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { User, LogOut, Bookmark, History, Clock, Sparkles, Film, Tv, Users, Shield, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../hooks/useAuth';
import { useWatchlist } from '../hooks/useWatchlist';
import { useHistoryContext } from '../context/HistoryContext';
import { GENRES, LANGUAGES } from '../data/genres';
import { getInitials } from '../utils/formatters';
import AccountSecurity from '../components/profile/AccountSecurity';

export default function Profile() {
  const {
    user,
    preferences,
    aiHistory,
    updateProfile,
    updatePreferences,
    setAiHistory,
    logout,
  } = useAuth();
  const { watchlistIds } = useWatchlist();
  const { history, clearHistory } = useHistoryContext();

  const [editingName, setEditingName] = useState(user?.name || '');
  const [editing, setEditing] = useState(false);

  const totalWatchMins = Math.round(
    history.reduce((sum, item) => sum + (item.positionSeconds || 0), 0) / 60
  );

  const togglePref = (key, val) => {
    const arr = preferences[key] || [];
    const next = arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
    updatePreferences({ [key]: next });
  };

  return (
    <div className="ss-container" style={{ paddingTop: 28, maxWidth: 1080 }}>
      <section className="ss-panel" style={{ marginBottom: 22 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <div
              style={{
                width: 60,
                height: 60,
                borderRadius: '50%',
                background: 'var(--gradient-primary)',
                display: 'grid',
                placeItems: 'center',
                fontSize: '1.25rem',
                fontWeight: 800,
              }}
            >
              {getInitials(user?.name)}
            </div>
            <div>
              {editing ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    updateProfile({ name: editingName.trim() || user?.name });
                    setEditing(false);
                  }}
                  style={{ display: 'flex', gap: 8 }}
                >
                  <input className="ss-input" value={editingName} onChange={(e) => setEditingName(e.target.value)} />
                  <button type="submit" className="ss-btn ss-btn-primary ss-btn-sm">Save</button>
                </form>
              ) : (
                <h1 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.6rem' }}>
                  {user?.name || 'Guest Viewer'}
                </h1>
              )}
              <small style={{ color: 'var(--text-muted)' }}>
                {user?.email || 'Local Demo Mode'} {user?.isDemoProfile ? '· Demo Profile' : ''}
              </small>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="ss-btn ss-btn-sm" onClick={() => setEditing((v) => !v)}>
              <User size={14} /> {editing ? 'Cancel' : 'Edit Profile'}
            </button>
            <button type="button" className="ss-btn ss-btn-danger ss-btn-sm" onClick={logout}>
              <LogOut size={14} /> Logout
            </button>
          </div>
        </div>
      </section>

      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 14,
          marginBottom: 24,
        }}
      >
        <div className="ss-panel" style={{ padding: 18 }}>
          <History size={18} color="#06B6D4" />
          <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 6 }}>{history.length}</div>
          <small style={{ color: 'var(--text-muted)' }}>Movies Watched</small>
        </div>
        <div className="ss-panel" style={{ padding: 18 }}>
          <Bookmark size={18} color="#7C3AED" />
          <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 6 }}>{watchlistIds.length}</div>
          <small style={{ color: 'var(--text-muted)' }}>Watchlist Saved</small>
        </div>
        <div className="ss-panel" style={{ padding: 18 }}>
          <Clock size={18} color="#22C55E" />
          <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 6 }}>{totalWatchMins}m</div>
          <small style={{ color: 'var(--text-muted)' }}>Observed Watch Time</small>
        </div>
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 20 }}>
        <section className="ss-panel" style={{ display: 'grid', gap: 16 }}>
          <h2 className="ss-h2" style={{ fontSize: '1.15rem' }}>Discovery Preferences</h2>

          <div>
            <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 8 }}>
              Preferred Languages
            </small>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {LANGUAGES.map((l) => (
                <button
                  key={l}
                  type="button"
                  className={`ss-btn ss-btn-sm ${(preferences.preferredLanguages || []).includes(l) ? 'ss-btn-primary' : ''}`}
                  onClick={() => togglePref('preferredLanguages', l)}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div>
            <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 8 }}>
              Favorite Genres
            </small>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {GENRES.slice(0, 10).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`ss-btn ss-btn-sm ${(preferences.preferredGenres || []).includes(g.id) ? 'ss-btn-primary' : ''}`}
                  onClick={() => togglePref('preferredGenres', g.id)}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="ss-panel" style={{ display: 'grid', gap: 12, alignContent: 'start' }}>
          <h2 className="ss-h2" style={{ fontSize: '1.15rem' }}>Cinema Intelligence &amp; Library</h2>

          <Link to="/watchlist" className="ss-btn ss-btn-sm" style={{ justifyContent: 'space-between' }}>
            <span><Bookmark size={14} /> Manage Watchlist</span>
            <span>{watchlistIds.length}</span>
          </Link>
          <Link to="/history" className="ss-btn ss-btn-sm" style={{ justifyContent: 'space-between' }}>
            <span><History size={14} /> Viewing History</span>
            <span>{history.length}</span>
          </Link>
          <Link to="/sphere-ai" className="ss-btn ss-btn-sm" style={{ justifyContent: 'space-between' }}>
            <span><Sparkles size={14} /> Sphere AI History</span>
            <span>{aiHistory.length} msgs</span>
          </Link>
          <Link to="/movies" className="ss-btn ss-btn-sm" style={{ justifyContent: 'flex-start' }}>
            <Film size={14} /> Browse Movies
          </Link>
          <Link to="/web-series" className="ss-btn ss-btn-sm" style={{ justifyContent: 'flex-start' }}>
            <Tv size={14} /> Browse Web Series
          </Link>
          <Link to="/sphere-cast" className="ss-btn ss-btn-sm" style={{ justifyContent: 'flex-start' }}>
            <Users size={14} /> Sphere Cast
          </Link>
          <Link to="/sphere-verdict" className="ss-btn ss-btn-sm" style={{ justifyContent: 'flex-start' }}>
            <Shield size={14} /> Sphere Verdict
          </Link>

          <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
            <button type="button" className="ss-btn ss-btn-danger ss-btn-sm" onClick={clearHistory}>
              <Trash2 size={13} /> Clear Watch History
            </button>
            <button
              type="button"
              className="ss-btn ss-btn-danger ss-btn-sm"
              onClick={() => {
                setAiHistory([]);
                toast.success('AI history cleared');
              }}
            >
              <Trash2 size={13} /> Clear AI History
            </button>
          </div>
        </section>
      </div>

      <AccountSecurity />
    </div>
  );
}
