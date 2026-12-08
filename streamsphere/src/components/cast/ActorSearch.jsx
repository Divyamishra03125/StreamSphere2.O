import React, { useEffect, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import ActorAvatar from './ActorAvatar';

export default function ActorSearch({
  actors = [],
  value = '',
  onChange,
  onSelectActor,
  onSearchRemote,
}) {
  const [open, setOpen] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    const trimmed = String(value || '').trim();
    if (!trimmed) {
      setSuggestions(actors.slice(0, 8));
      return;
    }

    const qLower = trimmed.toLowerCase();
    const localMatches = actors
      .filter((a) => (a.name || '').toLowerCase().includes(qLower))
      .slice(0, 10);
    setSuggestions(localMatches);

    if (!onSearchRemote) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const remote = await onSearchRemote(trimmed);
        if (!cancelled && Array.isArray(remote)) {
          setSuggestions(remote.slice(0, 12));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value, actors, onSearchRemote]);

  return (
    <div ref={wrapRef} style={{ position: 'relative', maxWidth: 560, width: '100%' }}>
      <div
        className="ss-glass-panel"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 14px',
          borderRadius: 12,
        }}
      >
        <Search size={18} color="var(--accent-cyan)" />
        <input
          type="text"
          className="ss-input"
          value={value}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            onChange?.(e.target.value);
            setOpen(true);
          }}
          placeholder="Search an actor (e.g., Shah Rukh Khan, SRK, Salman Khan, Tom Hanks)..."
          aria-label="Search actor name"
          style={{
            border: 'none',
            background: 'transparent',
            padding: '4px 0',
            boxShadow: 'none',
          }}
        />
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange?.('');
              setOpen(false);
            }}
            aria-label="Clear actor search"
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              padding: 4,
            }}
          >
            <X size={16} />
          </button>
        )}
      </div>

      {open && (suggestions.length > 0 || loading) && (
        <div
          className="ss-glass-panel"
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            left: 0,
            right: 0,
            zIndex: 50,
            padding: 8,
            maxHeight: 360,
            overflowY: 'auto',
            display: 'grid',
            gap: 4,
          }}
        >
          {loading && suggestions.length === 0 ? (
            <div style={{ padding: '10px 12px', color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
              Searching verified actors...
            </div>
          ) : (
            suggestions.map((actor) => (
              <button
                key={actor.id ?? actor.slug ?? actor.name}
                type="button"
                onClick={() => {
                  onSelectActor?.(actor);
                  setOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '8px 10px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--text-primary)',
                  cursor: 'pointer',
                  textAlign: 'left',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <ActorAvatar actor={actor} size={34} fontSize="0.74rem" />
                  <span style={{ display: 'grid', minWidth: 0 }}>
                    <strong style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {actor.name}
                    </strong>
                    {actor.knownForDepartment && (
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                        {actor.knownForDepartment}
                        {actor.sourceLayer === 'TMDB_EXTERNAL' ? ' · TMDB' : ''}
                      </span>
                    )}
                  </span>
                </span>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                  {actor.titleCount > 0 ? `${actor.titleCount} titles` : 'View profile'}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
