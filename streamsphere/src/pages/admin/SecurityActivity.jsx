import React, { useEffect, useState } from 'react';
import { ScrollText, RefreshCw } from 'lucide-react';
import { fetchAdminAuditLogs } from '../../services/authService';
import { isLiveModeConfigured } from '../../services/api';

function formatDate(v) {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString();
}

export default function SecurityActivity() {
  const [logs, setLogs] = useState([]);
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLogs = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminAuditLogs();
      setLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load security activity.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, []);

  const filtered = actionFilter
    ? logs.filter((l) => l.action === actionFilter)
    : logs;

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 className="ss-h1" style={{ fontSize: '1.7rem', marginBottom: 4 }}>
            Security Activity &amp; Audit Logs
          </h1>
          <small style={{ color: 'var(--text-muted)' }}>
            Immutable audit trail of recovery submissions, approvals, rejections, cancellations, password resets, and security question updates
          </small>
        </div>
        <button type="button" className="ss-btn ss-btn-ghost ss-btn-sm" onClick={loadLogs} disabled={loading}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {!isLiveModeConfigured() && (
        <section className="ss-panel" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Connect to the Spring Boot backend (`VITE_APP_MODE=live`) to view live audit logs.
        </section>
      )}

      {error && (
        <section className="ss-panel" style={{ color: '#FCA5A5', borderColor: 'rgba(239,68,68,0.35)' }}>
          {error}
        </section>
      )}

      <section className="ss-panel" style={{ display: 'grid', gap: 14 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            { value: '', label: 'All Events' },
            { value: 'RECOVERY_REQUEST_SUBMITTED', label: 'Submitted' },
            { value: 'RECOVERY_REQUEST_APPROVED', label: 'Approved' },
            { value: 'RECOVERY_REQUEST_REJECTED', label: 'Rejected' },
            { value: 'RECOVERY_REQUEST_CANCELLED', label: 'Cancelled' },
            { value: 'PASSWORD_RESET_COMPLETED', label: 'Resets Completed' },
            { value: 'SECURITY_QUESTIONS_UPDATED', label: 'Questions Updated' },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => setActionFilter(opt.value)}
              className={actionFilter === opt.value ? 'ss-btn ss-btn-primary ss-btn-sm' : 'ss-btn ss-btn-ghost ss-btn-sm'}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>Loading audit logs...</p>
        ) : filtered.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-muted)' }}>
            <ScrollText size={16} /> No audit records found for this filter.
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                  <th style={{ padding: '10px 8px' }}>Time</th>
                  <th style={{ padding: '10px 8px' }}>Actor / Admin</th>
                  <th style={{ padding: '10px 8px' }}>Action</th>
                  <th style={{ padding: '10px 8px' }}>Target</th>
                  <th style={{ padding: '10px 8px' }}>Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((log) => (
                  <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <td style={{ padding: '10px 8px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                      {formatDate(log.createdAt)}
                    </td>
                    <td style={{ padding: '10px 8px', color: 'var(--cyan-bright)' }}>{log.adminEmail}</td>
                    <td style={{ padding: '10px 8px', fontWeight: 600 }}>{log.action}</td>
                    <td style={{ padding: '10px 8px', color: 'var(--text-secondary)' }}>
                      {log.targetType} #{log.targetId}
                    </td>
                    <td style={{ padding: '10px 8px', color: 'var(--text-muted)' }}>{log.details || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
