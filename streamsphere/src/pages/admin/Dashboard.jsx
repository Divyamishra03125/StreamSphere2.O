import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Database,
  Film,
  KeyRound,
  MessageSquare,
  Play,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  Tv,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useMovies } from '../../hooks/useMovies';
import { fetchRecoveryStats } from '../../services/authService';
import { api, isLiveModeConfigured } from '../../services/api';

export default function Dashboard() {
  const { movies } = useMovies();
  const [recoveryStats, setRecoveryStats] = useState(null);
  const [liveStats, setLiveStats] = useState(null);
  const [qualityReport, setQualityReport] = useState(null);
  const [retrying, setRetrying] = useState(false);

  const liveMode = isLiveModeConfigured();

  const loadAdminMetrics = useCallback(() => {
    if (!liveMode) return;
    fetchRecoveryStats().then(setRecoveryStats).catch(() => {});
    api.get('/admin/stats').then((r) => setLiveStats(r.data?.data || r.data)).catch(() => {});
    api.get('/admin/catalogue/metadata-quality').then((r) => setQualityReport(r.data?.data || r.data)).catch(() => {});
  }, [liveMode]);

  useEffect(() => {
    loadAdminMetrics();
  }, [loadAdminMetrics]);

  const stats = useMemo(() => {
    const playable = movies.filter((m) => m.playable).length;
    const languages = new Set(movies.map((m) => m.language).filter(Boolean)).size;
    return {
      totalMovies: liveStats?.totalMovies ?? movies.length,
      totalSeries: liveStats?.totalSeries ?? 0,
      totalActors: liveStats?.totalActors ?? 0,
      totalActingCredits: liveStats?.totalActingCredits ?? 0,
      totalUsers: liveStats?.totalUsers ?? 0,
      totalWatchlistItems: liveStats?.totalWatchlistItems ?? 0,
      totalAiConversations: liveStats?.totalAiConversations ?? 0,
      playable,
      languages,
      missingPostersCount: liveStats?.missingPostersCount ?? 0,
      missingSynopsesCount: liveStats?.missingSynopsesCount ?? 0,
      pendingRecovery: liveStats?.pendingRecoveryRequests ?? recoveryStats?.pending ?? 0,
    };
  }, [movies, liveStats, recoveryStats]);

  const handleRetryEnrichment = async () => {
    setRetrying(true);
    try {
      const res = await api.post('/admin/catalogue/retry-enrichment', null, { params: { limit: 25 } });
      const payload = res.data?.data || res.data;
      toast.success(payload?.message || 'Metadata quality check & retry completed.');
      loadAdminMetrics();
    } catch {
      toast.error('Failed to run metadata enrichment retry.');
    } finally {
      setRetrying(false);
    }
  };

  const statCards = [
    { label: 'Total Movies', value: stats.totalMovies, icon: Film, color: '#A78BFA' },
    { label: 'Web Series', value: stats.totalSeries, icon: Tv, color: '#06B6D4' },
    { label: 'Verified Actors', value: stats.totalActors, icon: Users, color: '#67E8F9' },
    { label: 'Acting Credits', value: stats.totalActingCredits, icon: Database, color: '#C4B5FD' },
    { label: 'Registered Users', value: stats.totalUsers, icon: ShieldCheck, color: '#34D399' },
    { label: 'AI Conversations', value: stats.totalAiConversations, icon: MessageSquare, color: '#60A5FA' },
    { label: 'Playable Local Assets', value: stats.playable, icon: Play, color: '#34D399' },
    { label: 'Pending Recovery Requests', value: stats.pendingRecovery, icon: KeyRound, color: '#FCD34D' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="ss-h1" style={{ fontSize: '1.8rem', marginBottom: 4 }}>Admin Dashboard</h1>
          <p className="ss-muted" style={{ margin: 0 }}>
            Live StreamSphere catalogue health, actor discovery coverage, and security oversight.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/admin/recovery-requests" className="ss-btn ss-btn-sm">
            <ShieldCheck size={15} /> Review Recovery Queue
          </Link>
          <Link to="/admin/movies/add" className="ss-btn ss-btn-primary ss-btn-sm">
            <PlusCircle size={15} /> Add Movie
          </Link>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        {statCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="ss-panel" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(124,58,237,0.16)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                <Icon size={20} color={c.color} />
              </div>
              <div>
                <div style={{ fontSize: '1.5rem', fontWeight: 700, fontFamily: 'var(--font-display)' }}>{c.value}</div>
                <small style={{ color: 'var(--text-muted)' }}>{c.label}</small>
              </div>
            </div>
          );
        })}
      </div>

      {liveMode && qualityReport && (
        <div className="ss-panel" style={{ display: 'grid', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 className="ss-h3" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={17} color="#FCD34D" /> Metadata Quality &amp; Synchronization Health
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '0.86rem', color: 'var(--text-muted)' }}>
                TMDB Live API: {qualityReport.tmdbConfigured ? 'Configured' : 'Not configured (offline PostgreSQL mode)'}
              </p>
            </div>
            <button
              type="button"
              className="ss-btn ss-btn-secondary ss-btn-sm"
              onClick={handleRetryEnrichment}
              disabled={retrying}
            >
              <RefreshCw size={14} /> {retrying ? 'Running...' : 'Cleanup & Retry Enrichment'}
            </button>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <span className="ss-badge">Missing Posters: {qualityReport.missingPostersCount ?? 0}</span>
            <span className="ss-badge">Missing Backdrops: {qualityReport.missingBackdropsCount ?? 0}</span>
            <span className="ss-badge">Missing Synopses: {qualityReport.missingSynopsesCount ?? 0}</span>
            <span className="ss-badge">Missing Actor Photos: {qualityReport.missingActorsPhotosCount ?? 0}</span>
            <span className="ss-badge">Watchlist Saved Total: {stats.totalWatchlistItems}</span>
            <span className="ss-badge">Verdicts Stored: {liveStats?.totalVerdicts ?? 0}</span>
          </div>
        </div>
      )}

      <div className="ss-panel" style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 className="ss-h3" style={{ marginBottom: 4 }}>Quick Admin Actions</h2>
          <small style={{ color: 'var(--text-muted)' }}>
            Manage catalogue items, inspect recovery requests, monitor security logs or inspect library metrics.
          </small>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link to="/admin/recovery-requests" className="ss-btn">Password Recovery Requests</Link>
          <Link to="/admin/security-activity" className="ss-btn">Security Activity</Link>
          <Link to="/admin/users" className="ss-btn">User Management</Link>
          <Link to="/admin/movies" className="ss-btn">Manage Movies Table</Link>
          <Link to="/admin/import" className="ss-btn">Bulk Import &amp; Sync</Link>
          <Link to="/admin/analytics" className="ss-btn">View Analytics</Link>
        </div>
      </div>
    </div>
  );
}
