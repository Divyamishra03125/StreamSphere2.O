import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, User, CheckCircle2, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { fetchAdminUsers } from '../../services/authService';
import { isLiveModeConfigured } from '../../services/api';

function formatDate(v) {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString();
}

export default function ManageUsers() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadUsers = async () => {
    if (!isLiveModeConfigured()) return;
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminUsers();
      setUsers(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load StreamSphere user accounts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 className="ss-h1" style={{ fontSize: '1.7rem', marginBottom: 4 }}>User Management</h1>
          <small style={{ color: 'var(--text-muted)' }}>
            Accounts stored in PostgreSQL without exposing password hashes or security question answers
          </small>
        </div>
        {isLiveModeConfigured() && (
          <button type="button" className="ss-btn ss-btn-ghost ss-btn-sm" onClick={loadUsers} disabled={loading}>
            <RefreshCw size={14} /> Refresh
          </button>
        )}
      </div>

      {error && (
        <section className="ss-panel" style={{ color: '#FCA5A5', borderColor: 'rgba(239,68,68,0.35)' }}>
          {error}
        </section>
      )}

      {isLiveModeConfigured() ? (
        <section className="ss-panel">
          {loading ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>Loading registered users...</p>
          ) : users.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', margin: 0 }}>No user accounts found.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.88rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '10px 8px' }}>ID</th>
                    <th style={{ padding: '10px 8px' }}>Full Name</th>
                    <th style={{ padding: '10px 8px' }}>Email</th>
                    <th style={{ padding: '10px 8px' }}>Role</th>
                    <th style={{ padding: '10px 8px' }}>Security Questions</th>
                    <th style={{ padding: '10px 8px' }}>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                      <td style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>#{u.id}</td>
                      <td style={{ padding: '12px 8px', fontWeight: 600 }}>{u.fullName}</td>
                      <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>{u.email}</td>
                      <td style={{ padding: '12px 8px' }}>
                        <span className={u.role === 'ADMIN' ? 'ss-badge ss-badge-purple' : 'ss-badge ss-badge-cyan'}>
                          {u.role === 'ADMIN' ? <ShieldCheck size={12} /> : <User size={12} />} {u.role}
                        </span>
                      </td>
                      <td style={{ padding: '12px 8px' }}>
                        {u.securityQuestionsConfigured ? (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#22C55E', fontSize: '0.82rem' }}>
                            <CheckCircle2 size={14} /> Configured
                          </span>
                        ) : (
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#FCD34D', fontSize: '0.82rem' }}>
                            <AlertTriangle size={14} /> Setup Pending
                          </span>
                        )}
                      </td>
                      <td style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>{formatDate(u.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <section className="ss-panel">
          <h2 className="ss-h2" style={{ fontSize: '1.12rem', marginBottom: 10 }}>Current Session Profile</h2>
          {user ? (
            <div style={{ color: 'var(--text-secondary)' }}>
              {user.name} ({user.email}) · Role: {user.role || 'USER'}
            </div>
          ) : (
            <div style={{ color: 'var(--text-muted)' }}>
              No user currently signed in.
            </div>
          )}
        </section>
      )}
    </div>
  );
}
