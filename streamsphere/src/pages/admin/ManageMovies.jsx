import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Edit, Trash2, Eye, PlusCircle } from 'lucide-react';
import { useMovies } from '../../hooks/useMovies';
import { formatAvailabilityLabel } from '../../utils/formatters';
import MovieSearch from '../../components/movies/MovieSearch';
import Modal from '../../components/common/Modal';

export default function ManageMovies() {
  const { movies, removeMovie } = useMovies();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return movies;
    return movies.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.language.toLowerCase().includes(q) ||
        (m.genres || []).join(' ').toLowerCase().includes(q)
    );
  }, [movies, query]);

  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const slice = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <h1 className="ss-h1" style={{ fontSize: '1.7rem' }}>Manage Movies ({filtered.length})</h1>
        <Link to="/admin/movies/add" className="ss-btn ss-btn-primary ss-btn-sm">
          <PlusCircle size={15} /> Add Movie
        </Link>
      </div>

      <MovieSearch value={query} onChange={(v) => { setQuery(v); setPage(1); }} />

      <div className="ss-panel" style={{ padding: 0, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid var(--border-default)', textAlign: 'left', color: 'var(--text-muted)' }}>
              <th style={{ padding: '12px 14px' }}>Title</th>
              <th style={{ padding: '12px 14px' }}>Language</th>
              <th style={{ padding: '12px 14px' }}>Year</th>
              <th style={{ padding: '12px 14px' }}>Genres</th>
              <th style={{ padding: '12px 14px' }}>Availability</th>
              <th style={{ padding: '12px 14px' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {slice.map((m) => {
              const avail = formatAvailabilityLabel(m);
              return (
                <tr key={m.id} style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                  <td style={{ padding: '11px 14px', fontWeight: 600 }}>{m.title}</td>
                  <td style={{ padding: '11px 14px' }}>{m.language}</td>
                  <td style={{ padding: '11px 14px' }}>{m.releaseYear || '—'}</td>
                  <td style={{ padding: '11px 14px', color: 'var(--text-muted)' }}>{(m.genres || []).slice(0, 2).join(', ')}</td>
                  <td style={{ padding: '11px 14px' }}>
                    <span className={`ss-badge ${avail.badgeClass}`}>{avail.label}</span>
                  </td>
                  <td style={{ padding: '11px 14px', display: 'flex', gap: 6 }}>
                    <Link to={`/movie/${m.id}`} className="ss-btn ss-btn-sm ss-btn-ghost" title="View">
                      <Eye size={14} />
                    </Link>
                    <Link to={`/admin/movies/edit/${m.id}`} className="ss-btn ss-btn-sm ss-btn-ghost" title="Edit">
                      <Edit size={14} />
                    </Link>
                    <button
                      type="button"
                      className="ss-btn ss-btn-sm ss-btn-ghost"
                      title="Delete"
                      onClick={() => setDeleteTarget(m)}
                    >
                      <Trash2 size={14} color="#EF4444" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <small style={{ color: 'var(--text-muted)' }}>Page {page} of {totalPages}</small>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="ss-btn ss-btn-sm" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
            Previous
          </button>
          <button type="button" className="ss-btn ss-btn-sm" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)}>
            Next
          </button>
        </div>
      </div>

      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete Movie?" maxWidth={420}>
        <p style={{ color: 'var(--text-secondary)', marginTop: 0 }}>
          Remove <strong>{deleteTarget?.title}</strong> from the catalogue?
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="ss-btn ss-btn-sm" onClick={() => setDeleteTarget(null)}>Cancel</button>
          <button
            type="button"
            className="ss-btn ss-btn-danger ss-btn-sm"
            onClick={() => {
              removeMovie(deleteTarget.id);
              setDeleteTarget(null);
            }}
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}
