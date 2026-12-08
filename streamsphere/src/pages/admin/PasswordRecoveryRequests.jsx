import React, { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ShieldCheck,
  Check,
  X,
  RefreshCw,
  Lock,
  Eye,
  Search,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import {
  fetchPasswordRecoveryStats,
  fetchPagedPasswordRecoveryRequests,
  fetchPasswordRecoveryDetail,
  approvePasswordRecoveryRequest,
  rejectPasswordRecoveryRequest,
} from '../../services/recoveryService';
import { isLiveModeConfigured } from '../../services/api';
import Modal from '../../components/common/Modal';

const STATUS_FILTERS = [
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'COMPLETED', label: 'Completed' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'EXPIRED', label: 'Expired' },
  { key: 'CANCELLED', label: 'Cancelled' },
  { key: '', label: 'All' },
];

function badgeStyle(status) {
  switch (status) {
    case 'APPROVED':
    case 'COMPLETED':
    case 'SECURITY_QUESTIONS_VERIFIED':
    case 'VERIFIED':
      return { background: 'rgba(34, 211, 238, 0.14)', color: 'var(--cyan-bright)', border: '1px solid rgba(34, 211, 238, 0.35)' };
    case 'PENDING':
      return { background: 'rgba(245, 158, 11, 0.14)', color: '#FCD34D', border: '1px solid rgba(245, 158, 11, 0.35)' };
    case 'REJECTED':
    case 'EXPIRED':
      return { background: 'rgba(239, 68, 68, 0.14)', color: '#FCA5A5', border: '1px solid rgba(239, 68, 68, 0.35)' };
    case 'CANCELLED':
    case 'CODE_VERIFIED':
      return { background: 'rgba(148, 163, 184, 0.14)', color: '#CBD5E1', border: '1px solid rgba(148, 163, 184, 0.35)' };
    default:
      return { background: 'rgba(167, 139, 250, 0.14)', color: 'var(--purple-light)', border: '1px solid rgba(167, 139, 250, 0.3)' };
  }
}

function verificationLabel(verificationStatus) {
  if (verificationStatus === 'SECURITY_QUESTIONS_VERIFIED') {
    return 'Both Security Answers Verified';
  }
  if (verificationStatus === 'CODE_VERIFIED') {
    return 'Legacy Verification';
  }
  return verificationStatus || 'Verified';
}

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

export default function PasswordRecoveryRequests() {
  const outletCtx = useOutletContext() || {};
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sortDir, setSortDir] = useState('desc');
  const [page, setPage] = useState(0);
  const pageSize = 10;

  const [stats, setStats] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, completed: 0, expired: 0, cancelled: 0 });
  const [requests, setRequests] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);

  const [detailData, setDetailData] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [confirmApproveReq, setConfirmApproveReq] = useState(null);
  const [confirmRejectReq, setConfirmRejectReq] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, pagedRes] = await Promise.all([
        fetchPasswordRecoveryStats(),
        fetchPagedPasswordRecoveryRequests({
          status: statusFilter,
          search: appliedSearch,
          sort: sortDir,
          page,
          size: pageSize,
        }),
      ]);
      if (statsRes) setStats(statsRes);
      setRequests(Array.isArray(pagedRes?.items) ? pagedRes.items : []);
      setTotalPages(Number(pagedRes?.totalPages || 0));
      setTotalElements(Number(pagedRes?.totalElements || 0));
      if (typeof outletCtx.refreshPendingCount === 'function') {
        outletCtx.refreshPendingCount();
      }
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to load recovery requests.');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, appliedSearch, sortDir, page, outletCtx]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleOpenDetail = async (id) => {
    setDetailLoading(true);
    setDetailData({ loading: true });
    try {
      const detail = await fetchPasswordRecoveryDetail(id);
      setDetailData(detail);
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Unable to fetch request details');
      setDetailData(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const openApproveConfirmation = (req) => {
    setDetailData(null);
    setConfirmRejectReq(null);
    setConfirmApproveReq(req);
  };

  const openRejectConfirmation = (req) => {
    setDetailData(null);
    setConfirmApproveReq(null);
    setRejectReason('');
    setConfirmRejectReq(req);
  };

  const handleApproveConfirmed = async () => {
    if (!confirmApproveReq) return;
    const targetId = confirmApproveReq.id;
    setBusyId(targetId);
    try {
      await approvePasswordRecoveryRequest(targetId);
      toast.success(`Recovery request #${targetId} approved`);
      setConfirmApproveReq(null);
      setDetailData(null);
      await loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to approve request');
    } finally {
      setBusyId(null);
    }
  };

  const handleRejectConfirmed = async (e) => {
    e.preventDefault();
    if (!confirmRejectReq) return;
    if (rejectReason.trim().length < 3) {
      toast.error('Please enter a rejection reason (at least 3 characters).');
      return;
    }
    const targetId = confirmRejectReq.id;
    setBusyId(targetId);
    try {
      await rejectPasswordRecoveryRequest(targetId, rejectReason.trim());
      toast.success(`Recovery request #${targetId} rejected`);
      setConfirmRejectReq(null);
      setRejectReason('');
      setDetailData(null);
      await loadAll();
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Failed to reject request');
    } finally {
      setBusyId(null);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    setAppliedSearch(searchInput.trim());
  };

  const statCards = [
    { label: 'Total Requests', value: stats.total, color: '#A78BFA' },
    { label: 'Pending', value: stats.pending, color: '#FCD34D' },
    { label: 'Approved', value: stats.approved, color: '#22D3EE' },
    { label: 'Completed', value: stats.completed, color: '#22C55E' },
    { label: 'Rejected', value: stats.rejected, color: '#FCA5A5' },
    { label: 'Expired', value: stats.expired, color: '#94A3B8' },
  ];

  return (
    <div style={{ display: 'grid', gap: 22 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="ss-h1" style={{ fontSize: '1.7rem', marginBottom: 4 }}>
            Password Recovery Requests
          </h1>
          <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Lock size={14} color="var(--cyan-bright)" />
            Security answers, passwords, recovery sessions, and reset tokens are never visible to administrators.
          </p>
        </div>

        <button type="button" className="ss-btn ss-btn-ghost" onClick={loadAll} disabled={loading}>
          <RefreshCw size={15} /> Refresh
        </button>
      </div>

      {!isLiveModeConfigured() && (
        <section className="ss-panel" style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Connect to the Spring Boot backend (`VITE_APP_MODE=live`) and sign in via `/admin/login` to review recovery requests.
        </section>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(155px, 1fr))', gap: 12 }}>
        {statCards.map((c) => (
          <div key={c.label} className="ss-panel" style={{ padding: 16 }}>
            <div style={{ fontSize: '1.55rem', fontWeight: 800, color: c.color }}>{c.value}</div>
            <small style={{ color: 'var(--text-muted)' }}>{c.label}</small>
          </div>
        ))}
      </div>

      {error && (
        <section
          className="ss-panel"
          style={{ borderColor: 'rgba(239, 68, 68, 0.35)', background: 'rgba(239, 68, 68, 0.1)', color: '#FCA5A5' }}
        >
          {error}
        </section>
      )}

      <section className="ss-panel" style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {STATUS_FILTERS.map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.key);
                    setPage(0);
                  }}
                  className={active ? 'ss-btn ss-btn-primary' : 'ss-btn ss-btn-ghost'}
                  style={{ padding: '6px 12px', fontSize: '0.82rem' }}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <form onSubmit={handleSearchSubmit} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <input
                type="search"
                className="ss-input"
                placeholder="Search name or email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                style={{ width: 210, padding: '7px 12px', fontSize: '0.85rem' }}
              />
              <button type="submit" className="ss-btn ss-btn-ghost ss-btn-sm">
                <Search size={14} /> Search
              </button>
            </form>

            <select
              className="ss-input"
              aria-label="Sort by request date"
              value={sortDir}
              onChange={(e) => {
                setSortDir(e.target.value);
                setPage(0);
              }}
              style={{ width: 145, padding: '7px 10px', fontSize: '0.85rem' }}
            >
              <option value="desc">Newest First</option>
              <option value="asc">Oldest First</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>Loading recovery requests...</p>
        ) : requests.length === 0 ? (
          <div style={{ padding: '20px 0', color: 'var(--text-muted)', fontSize: '0.92rem' }}>
            No recovery requests match the current filter.
          </div>
        ) : (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ textAlign: 'left', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-muted)' }}>
                    <th style={{ padding: '10px 8px' }}>Request ID</th>
                    <th style={{ padding: '10px 8px' }}>User Name</th>
                    <th style={{ padding: '10px 8px' }}>Registered Email</th>
                    <th style={{ padding: '10px 8px' }}>Verification Status</th>
                    <th style={{ padding: '10px 8px' }}>Submitted</th>
                    <th style={{ padding: '10px 8px' }}>Expires</th>
                    <th style={{ padding: '10px 8px' }}>Request Status</th>
                    <th style={{ padding: '10px 8px' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req) => (
                    <tr key={req.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                      <td style={{ padding: '12px 8px', color: 'var(--text-muted)' }}>#{req.id}</td>
                      <td style={{ padding: '12px 8px', fontWeight: 600 }}>{req.username}</td>
                      <td style={{ padding: '12px 8px', color: 'var(--text-secondary)' }}>{req.email}</td>
                      <td style={{ padding: '12px 8px' }}>
                        <span className="ss-badge" style={{ ...badgeStyle(req.verificationStatus), whiteSpace: 'nowrap' }}>
                          <ShieldCheck size={12} /> {verificationLabel(req.verificationStatus)}
                        </span>
                      </td>
                      <td style={{ padding: '12px 8px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {formatDate(req.createdAt)}
                      </td>
                      <td style={{ padding: '12px 8px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                        {formatDate(req.expiresAt)}
                      </td>
                      <td style={{ padding: '12px 8px' }}>
                        <span className="ss-badge" style={badgeStyle(req.adminStatus)}>
                          {req.adminStatus}
                        </span>
                      </td>
                      <td style={{ padding: '12px 8px' }}>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => handleOpenDetail(req.id)}
                            className="ss-btn ss-btn-ghost"
                            style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                          >
                            <Eye size={13} /> Details
                          </button>

                          {req.adminStatus === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === req.id}
                                onClick={() => openApproveConfirmation(req)}
                                className="ss-btn ss-btn-primary"
                                style={{ padding: '5px 10px', fontSize: '0.78rem' }}
                              >
                                <Check size={13} /> Approve
                              </button>
                              <button
                                type="button"
                                disabled={busyId === req.id}
                                onClick={() => openRejectConfirmation(req)}
                                className="ss-btn ss-btn-ghost"
                                style={{ padding: '5px 10px', fontSize: '0.78rem', color: '#FCA5A5' }}
                              >
                                <X size={13} /> Reject
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <small style={{ color: 'var(--text-muted)' }}>
                Showing page {page + 1} of {Math.max(1, totalPages)} ({totalElements} total matching requests)
              </small>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="ss-btn ss-btn-ghost ss-btn-sm"
                  disabled={page <= 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <button
                  type="button"
                  className="ss-btn ss-btn-ghost ss-btn-sm"
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <Modal
        open={Boolean(detailData)}
        onClose={() => setDetailData(null)}
        title={detailData?.request ? `Recovery Request #${detailData.request.id}` : 'Recovery Request Details'}
        subtitle={detailData?.request ? `${detailData.request.username} (${detailData.request.email})` : ''}
        maxWidth={680}
      >
        {detailLoading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading details...</p>
        ) : detailData?.request ? (
          <div style={{ display: 'grid', gap: 16, fontSize: '0.88rem', minWidth: 0 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
              <div className="ss-panel" style={{ padding: 12, minWidth: 0 }}>
                <small style={{ color: 'var(--text-muted)', display: 'block' }}>Security Verification</small>
                <strong style={{ color: 'var(--cyan-bright)', overflowWrap: 'anywhere' }}>
                  {verificationLabel(detailData.request.verificationStatus)}
                </strong>
              </div>
              <div className="ss-panel" style={{ padding: 12, minWidth: 0 }}>
                <small style={{ color: 'var(--text-muted)', display: 'block' }}>Current Request Status</small>
                <strong>{detailData.request.adminStatus}</strong>
              </div>
              <div className="ss-panel" style={{ padding: 12, minWidth: 0 }}>
                <small style={{ color: 'var(--text-muted)', display: 'block' }}>Account Created</small>
                <span>{formatDate(detailData.accountCreatedAt)}</span>
              </div>
              <div className="ss-panel" style={{ padding: 12, minWidth: 0 }}>
                <small style={{ color: 'var(--text-muted)', display: 'block' }}>Security Questions</small>
                <span>
                  {detailData.securityQuestionsConfigured
                    ? `Configured (v${detailData.securityQuestionsVersion || 1})`
                    : 'Not Configured'}
                </span>
              </div>
            </div>

            <div className="ss-panel" style={{ padding: 12, display: 'grid', gap: 6, minWidth: 0 }}>
              <div><strong style={{ color: 'var(--text-muted)' }}>Requested:</strong> {formatDate(detailData.request.createdAt)}</div>
              <div><strong style={{ color: 'var(--text-muted)' }}>Expires:</strong> {formatDate(detailData.request.expiresAt)}</div>
              {detailData.request.reviewedByEmail && (
                <div style={{ overflowWrap: 'anywhere' }}>
                  <strong style={{ color: 'var(--text-muted)' }}>Reviewed By:</strong> {detailData.request.reviewedByEmail} at {formatDate(detailData.request.reviewedAt)}
                </div>
              )}
              {detailData.request.rejectionReason && (
                <div style={{ color: '#FCA5A5', overflowWrap: 'anywhere' }}>
                  <strong>Rejection Reason:</strong> {detailData.request.rejectionReason}
                </div>
              )}
            </div>

            {Array.isArray(detailData.auditHistory) && detailData.auditHistory.length > 0 && (
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', marginBottom: 6 }}>Administrator Action History</strong>
                <div style={{ display: 'grid', gap: 6 }}>
                  {detailData.auditHistory.map((log) => (
                    <div key={log.id} className="ss-panel" style={{ padding: 10, fontSize: '0.82rem', minWidth: 0 }}>
                      <Clock size={12} style={{ marginRight: 6 }} />
                      <strong>{log.action}</strong> by {log.adminEmail} · {formatDate(log.createdAt)}
                      {log.details ? <div style={{ color: 'var(--text-muted)', marginTop: 4, overflowWrap: 'anywhere' }}>{log.details}</div> : null}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {detailData.request.adminStatus === 'PENDING' && (
              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="ss-btn ss-btn-primary"
                  style={{ whiteSpace: 'normal', maxWidth: '100%' }}
                  onClick={() => openApproveConfirmation(detailData.request)}
                >
                  <Check size={15} /> Approve Request
                </button>
                <button
                  type="button"
                  className="ss-btn ss-btn-ghost"
                  style={{ color: '#FCA5A5', whiteSpace: 'normal', maxWidth: '100%' }}
                  onClick={() => openRejectConfirmation(detailData.request)}
                >
                  <X size={15} /> Reject Request
                </button>
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      <Modal
        open={Boolean(confirmApproveReq)}
        onClose={() => setConfirmApproveReq(null)}
        title="Confirm Recovery Approval"
        subtitle={confirmApproveReq ? `Request #${confirmApproveReq.id} for ${confirmApproveReq.email}` : ''}
        maxWidth={500}
      >
        <div style={{ display: 'grid', gap: 16, minWidth: 0, maxWidth: '100%' }}>
          <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.9rem', lineHeight: 1.55, overflowWrap: 'anywhere' }}>
            Approving enables the verified recovery session to issue a single-use password reset token. Administrators never see security answers, passwords, or reset tokens.
          </p>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap', maxWidth: '100%' }}>
            <button
              type="button"
              className="ss-btn ss-btn-ghost"
              style={{ whiteSpace: 'normal', maxWidth: '100%' }}
              onClick={() => setConfirmApproveReq(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busyId === confirmApproveReq?.id}
              className="ss-btn ss-btn-primary"
              style={{ whiteSpace: 'normal', maxWidth: '100%' }}
              onClick={handleApproveConfirmed}
            >
              <Check size={15} /> {busyId === confirmApproveReq?.id ? 'Approving...' : 'Confirm Approval'}
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        open={Boolean(confirmRejectReq)}
        onClose={() => setConfirmRejectReq(null)}
        title="Reject Recovery Request"
        subtitle={confirmRejectReq ? `Request #${confirmRejectReq.id} for ${confirmRejectReq.email}` : ''}
        maxWidth={500}
      >
        <form onSubmit={handleRejectConfirmed} style={{ display: 'grid', gap: 14, minWidth: 0, maxWidth: '100%' }}>
          <label>
            <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 6 }}>
              Rejection Reason (Required)
            </small>
            <textarea
              required
              rows={3}
              className="ss-input"
              placeholder="Explain why this recovery request is rejected..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap', maxWidth: '100%' }}>
            <button
              type="button"
              className="ss-btn ss-btn-ghost"
              style={{ whiteSpace: 'normal', maxWidth: '100%' }}
              onClick={() => setConfirmRejectReq(null)}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyId === confirmRejectReq?.id || rejectReason.trim().length < 3}
              className="ss-btn"
              style={{ background: '#DC2626', color: '#fff', whiteSpace: 'normal', maxWidth: '100%' }}
            >
              <X size={15} /> {busyId === confirmRejectReq?.id ? 'Rejecting...' : 'Confirm Rejection'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
