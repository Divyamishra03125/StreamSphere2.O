import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Film,
  PlusCircle,
  Upload,
  Users,
  BarChart3,
  ArrowLeft,
  ShieldAlert,
  ShieldCheck,
  KeyRound,
  ScrollText,
  LogOut,
} from 'lucide-react';
import Logo from '../components/common/Logo';
import { useAuth } from '../hooks/useAuth';
import { isLiveModeConfigured } from '../services/api';
import { fetchRecoveryStats } from '../services/authService';

const ADMIN_LINKS = [
  { to: '/admin/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'User Management', icon: Users },
  { to: '/admin/movies', label: 'Movie Management', icon: Film },
  { to: '/admin/movies/add', label: 'Add Title / Series', icon: PlusCircle },
  { to: '/admin/import', label: 'Catalogue Management', icon: Upload },
  { to: '/admin/recovery-requests', label: 'Recovery Requests', icon: KeyRound, showPending: true },
  { to: '/admin/security-activity', label: 'Security Activity', icon: ScrollText },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [pendingCount, setPendingCount] = useState(0);
  const liveMode = isLiveModeConfigured();

  useEffect(() => {
    let cancelled = false;
    if (!liveMode) return undefined;

    const refreshStats = async () => {
      try {
        const stats = await fetchRecoveryStats();
        if (!cancelled && stats) {
          setPendingCount(Number(stats.pending || 0));
        }
      } catch {
        // Ignore transient fetch errors
      }
    };

    refreshStats();
    const timer = setInterval(refreshStats, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [liveMode]);

  const handleLogout = () => {
    logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div
      className="ss-admin-shell"
      style={{
        minHeight: '100vh',
        display: 'grid',
        gridTemplateColumns: '260px 1fr',
      }}
    >
      <aside
        style={{
          background: 'var(--bg-secondary)',
          borderRight: '1px solid var(--border-subtle)',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <Link to="/">
          <Logo variant="full" size={28} />
        </Link>

        <div className={liveMode ? 'ss-badge ss-badge-cyan' : 'ss-badge ss-badge-warning'} style={{ justifyContent: 'center' }}>
          {liveMode ? <ShieldCheck size={13} /> : <ShieldAlert size={12} />}
          {liveMode ? 'Admin Studio · Live' : 'Demo Admin Studio'}
        </div>

        {user && (
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', padding: '0 4px' }}>
            Signed in as <strong style={{ color: 'var(--text-secondary)' }}>{user.email}</strong>
          </div>
        )}

        <nav style={{ display: 'grid', gap: 4 }} aria-label="Admin Navigation">
          {ADMIN_LINKS.map(({ to, label, icon: Icon, end, showPending }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `ss-nav-link${isActive ? ' active' : ''}`}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <Icon size={16} /> {label}
              </span>
              {showPending && pendingCount > 0 && (
                <span
                  style={{
                    background: 'rgba(245, 158, 11, 0.2)',
                    border: '1px solid rgba(245, 158, 11, 0.45)',
                    color: '#FCD34D',
                    borderRadius: 999,
                    padding: '1px 7px',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                  }}
                >
                  {pendingCount}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div style={{ marginTop: 'auto', display: 'grid', gap: 8 }}>
          <Link to="/" className="ss-btn ss-btn-sm" style={{ width: '100%' }}>
            <ArrowLeft size={14} /> Return to StreamSphere
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="ss-btn ss-btn-sm"
            style={{ width: '100%', color: '#FCA5A5', borderColor: 'rgba(239, 68, 68, 0.3)' }}
          >
            <LogOut size={14} /> Logout
          </button>
        </div>
      </aside>

      <main style={{ padding: '24px clamp(16px, 3vw, 36px)' }}>
        {!liveMode && (
          <div
            style={{
              marginBottom: 20,
              padding: '10px 14px',
              borderRadius: 10,
              background: 'rgba(245, 158, 11, 0.1)',
              border: '1px solid rgba(245, 158, 11, 0.28)',
              fontSize: '0.84rem',
              color: '#fde68a',
            }}
          >
            Demo-only Admin Interface: Local edits persist in browser storage. Real authorization is enforced by Spring Security on `/api/admin/**`.
          </div>
        )}
        <Outlet context={{ refreshPendingCount: () => fetchRecoveryStats().then((s) => setPendingCount(Number(s?.pending || 0))).catch(() => {}) }} />
      </main>
    </div>
  );
}
