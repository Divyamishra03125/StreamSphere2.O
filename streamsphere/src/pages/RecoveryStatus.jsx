import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Clock,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Lock,
  XCircle,
  ArrowLeft,
  SearchCheck,
} from 'lucide-react';
import {
  getRecoveryStatus,
  issueResetToken,
  cancelRecovery,
} from '../services/recoveryService';

function formatDate(v) {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString();
}

const STATUS_DESCRIPTIONS = {
  PENDING: 'Waiting for administrator approval.',
  APPROVED: 'You can now reset your password.',
  REJECTED: 'Your request has been rejected.',
  EXPIRED: 'Please submit a new request.',
  COMPLETED: 'Password reset completed.',
  CANCELLED: 'Request cancelled.',
};

export default function RecoveryStatus() {
  const location = useLocation();
  const navigate = useNavigate();
  const initial = location.state?.initialStatus || null;

  const [statusInfo, setStatusInfo] = useState(initial);
  const [loading, setLoading] = useState(!initial);
  const [checking, setChecking] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const lockRef = useRef(false);

  const status = statusInfo?.status || 'UNKNOWN';
  const isPending = status === 'PENDING';
  const isTerminal = ['REJECTED', 'EXPIRED', 'CANCELLED', 'COMPLETED'].includes(status);

  const refreshStatus = useCallback(async (manual = false) => {
    if (lockRef.current) return;
    lockRef.current = true;
    if (manual) setChecking(true);
    setError('');

    try {
      const res = await getRecoveryStatus();
      setStatusInfo(res);
    } catch (err) {
      if (!err?.response) {
        setError('Cannot reach StreamSphere backend (http://localhost:8080).');
      } else {
        setStatusInfo(null);
        setError(
          err?.response?.data?.message
            || 'No active recovery session found. Verify your email and security questions to check your request.'
        );
      }
    } finally {
      lockRef.current = false;
      setLoading(false);
      if (manual) setChecking(false);
    }
  }, []);

  useEffect(() => {
    refreshStatus(false);
  }, [refreshStatus]);

  useEffect(() => {
    if (!isPending) return undefined;
    const timer = setInterval(() => {
      refreshStatus(false);
    }, 10000);
    return () => clearInterval(timer);
  }, [isPending, refreshStatus]);

  const handleProceedToReset = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await issueResetToken({ requestId: statusInfo?.requestId });
      navigate('/reset-password', {
        replace: true,
        state: {
          requestId: res.requestId,
          resetToken: res.resetToken,
          email: statusInfo?.email,
          expiresAt: res.expiresAt,
        },
      });
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to prepare password reset session.');
      await refreshStatus(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async () => {
    setSubmitting(true);
    setError('');
    try {
      const res = await cancelRecovery({ requestId: statusInfo?.requestId });
      setStatusInfo(res);
      toast.success('Recovery request cancelled');
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to cancel recovery request.');
    } finally {
      setSubmitting(false);
    }
  };

  const displayMessage = statusInfo?.message || STATUS_DESCRIPTIONS[status] || '';

  return (
    <section className="ss-panel" style={{ padding: 28, display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <span className="ss-badge ss-badge-cyan">
          <Clock size={12} /> Persistent Recovery Status
        </span>
        {statusInfo?.requestId && (
          <small style={{ color: 'var(--text-muted)' }}>Request #{statusInfo.requestId}</small>
        )}
      </div>

      <h1 className="ss-h1" style={{ fontSize: '1.7rem', margin: 0 }}>
        Recovery Request Status
      </h1>

      {loading && (
        <p style={{ color: 'var(--text-muted)', margin: 0 }}>
          Fetching authoritative status from StreamSphere...
        </p>
      )}

      {error && (
        <div
          role="alert"
          style={{
            padding: '12px 14px',
            borderRadius: 10,
            background: 'rgba(239, 68, 68, 0.14)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#FCA5A5',
            fontSize: '0.88rem',
            display: 'grid',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
          <Link to="/check-recovery-status" className="ss-btn ss-btn-primary ss-btn-sm" style={{ width: 'fit-content' }}>
            <SearchCheck size={14} /> Verify Security Questions to Restore Session
          </Link>
        </div>
      )}

      {statusInfo && (
        <>
          <div
            style={{
              padding: 16,
              borderRadius: 12,
              border: '1px solid rgba(167, 139, 250, 0.28)',
              background: 'rgba(17, 19, 36, 0.75)',
              display: 'grid',
              gap: 10,
              fontSize: '0.88rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--text-muted)' }}>Recovery Request ID</span>
              <strong>#{statusInfo.requestId}</strong>
            </div>
            {statusInfo.userName && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ color: 'var(--text-muted)' }}>User Name</span>
                <strong>{statusInfo.userName}</strong>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--text-muted)' }}>Current Status</span>
              <strong style={{ color: status === 'APPROVED' || status === 'COMPLETED' ? '#22C55E' : status === 'PENDING' ? '#FCD34D' : '#FCA5A5' }}>
                {status}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--text-muted)' }}>Submitted</span>
              <span>{formatDate(statusInfo.createdAt)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--text-muted)' }}>Expires</span>
              <span>{formatDate(statusInfo.expiresAt)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ color: 'var(--text-muted)' }}>Last Updated</span>
              <span>{formatDate(statusInfo.updatedAt)}</span>
            </div>
          </div>

          <div
            style={{
              padding: '12px 14px',
              borderRadius: 10,
              background: status === 'APPROVED' || status === 'COMPLETED'
                ? 'rgba(34, 197, 94, 0.12)'
                : status === 'REJECTED' || status === 'EXPIRED'
                  ? 'rgba(239, 68, 68, 0.12)'
                  : 'rgba(34, 211, 238, 0.10)',
              border: status === 'APPROVED' || status === 'COMPLETED'
                ? '1px solid rgba(34, 197, 94, 0.35)'
                : status === 'REJECTED' || status === 'EXPIRED'
                  ? '1px solid rgba(239, 68, 68, 0.35)'
                  : '1px solid rgba(34, 211, 238, 0.30)',
              color: status === 'APPROVED' || status === 'COMPLETED'
                ? '#86EFAC'
                : status === 'REJECTED' || status === 'EXPIRED'
                  ? '#FCA5A5'
                  : 'var(--cyan-bright)',
              fontSize: '0.9rem',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 8,
              lineHeight: 1.5,
            }}
          >
            <CheckCircle2 size={16} style={{ flexShrink: 0, marginTop: 3 }} />
            <span>{displayMessage}</span>
          </div>

          {status === 'APPROVED' && (
            <button
              type="button"
              disabled={submitting}
              className="ss-btn ss-btn-primary"
              onClick={handleProceedToReset}
              style={{ justifyContent: 'center' }}
            >
              <Lock size={16} /> {submitting ? 'Preparing Secure Reset...' : 'Reset Password'}
            </button>
          )}

          {status === 'COMPLETED' && (
            <Link to="/login" className="ss-btn ss-btn-primary" style={{ justifyContent: 'center' }}>
              Continue to Login
            </Link>
          )}

          {(status === 'REJECTED' || status === 'EXPIRED' || status === 'CANCELLED') && (
            <Link to="/forgot-password" className="ss-btn ss-btn-primary" style={{ justifyContent: 'center' }}>
              Submit New Request
            </Link>
          )}

          {!isTerminal && (
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={checking}
                onClick={() => refreshStatus(true)}
                className="ss-btn ss-btn-ghost"
                style={{ flex: 1, minWidth: 140, justifyContent: 'center' }}
              >
                <RefreshCw size={15} /> {checking ? 'Refreshing...' : 'Refresh Status'}
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleCancel}
                className="ss-btn ss-btn-ghost"
                style={{ flex: 1, minWidth: 140, justifyContent: 'center', color: '#FCA5A5' }}
              >
                <XCircle size={15} /> Cancel Request
              </button>
            </div>
          )}
        </>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: '0.88rem' }}>
        <Link to="/login" style={{ color: 'var(--purple-light)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <ArrowLeft size={14} /> Back to Login
        </Link>
        <Link to="/check-recovery-status" style={{ color: 'var(--cyan-bright)' }}>
          Check Existing Request
        </Link>
      </div>
    </section>
  );
}
