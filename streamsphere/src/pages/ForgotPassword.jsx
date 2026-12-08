import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShieldCheck, SearchCheck, ArrowLeft, Info, Clock } from 'lucide-react';
import Logo from '../components/common/Logo';
import VerifySecurityQuestions from '../components/auth/VerifySecurityQuestions';
import {
  getRecoveryStatus,
  resumeRecoverySession,
  submitForgotPassword,
} from '../services/recoveryService';
import { isLiveModeConfigured } from '../services/api';

export default function ForgotPassword({ initialMode = 'submit' }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState(initialMode);
  const [activeSessionStatus, setActiveSessionStatus] = useState(null);

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    let active = true;
    if (!isLiveModeConfigured()) return undefined;
    getRecoveryStatus()
      .then((res) => {
        if (active && res?.requestId) {
          setActiveSessionStatus(res);
        }
      })
      .catch(() => {
        // No active recovery session cookie; normal state
      });
    return () => {
      active = false;
    };
  }, []);

  const handleVerified = async ({ email, securityQuestions }) => {
    const res = mode === 'status'
      ? await resumeRecoverySession({ email, securityQuestions })
      : await submitForgotPassword({ email, securityQuestions });

    if (res?.accepted && res?.requestId) {
      if (mode === 'status') {
        toast.success('Existing recovery request retrieved');
      } else {
        toast.success(
          res.resumedExisting
            ? 'Existing active recovery request restored'
            : 'Recovery request submitted to Administrator'
        );
      }
      navigate('/recovery-status', {
        replace: true,
        state: {
          initialStatus: {
            requestId: res.requestId,
            userName: res.userName,
            email,
            status: res.status || 'PENDING',
            message: res.message,
            createdAt: res.createdAt,
            expiresAt: res.expiresAt,
            updatedAt: res.updatedAt,
          },
        },
      });
    } else {
      throw new Error(res?.message || 'Unable to verify your email and security question answers.');
    }
  };

  return (
    <section className="ss-panel" style={{ padding: 28, display: 'grid', gap: 16 }}>
      <div>
        <Logo variant="full" size={26} />
      </div>

      <span className="ss-badge ss-badge-cyan" style={{ width: 'fit-content' }}>
        Security Question Verification
      </span>

      <div>
        <h1 className="ss-h1" style={{ fontSize: '1.75rem', marginBottom: 6 }}>
          Forgot Password
        </h1>
        <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.92rem', lineHeight: 1.5 }}>
          Verify your registered email and both configured security questions to submit a password recovery request or check your existing request status.
        </p>
      </div>

      {activeSessionStatus && (
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 10,
            background: 'rgba(6, 182, 212, 0.12)',
            border: '1px solid rgba(6, 182, 212, 0.38)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ fontSize: '0.86rem' }}>
            <strong style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--cyan-bright)' }}>
              <Clock size={15} /> Active Recovery Session Found (#{activeSessionStatus.requestId})
            </strong>
            <small style={{ color: 'var(--text-secondary)' }}>
              Current status: <strong>{activeSessionStatus.status}</strong> — no need to re-answer security questions.
            </small>
          </div>
          <Link to="/recovery-status" className="ss-btn ss-btn-primary ss-btn-sm">
            Check Request Status
          </Link>
        </div>
      )}

      {/* Two primary recovery options */}
      <div
        role="tablist"
        aria-label="Password recovery options"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: 10,
        }}
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'submit'}
          onClick={() => setMode('submit')}
          className={mode === 'submit' ? 'ss-btn ss-btn-primary' : 'ss-btn ss-btn-ghost'}
          style={{
            height: 'auto',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 2,
            textAlign: 'left',
            whiteSpace: 'normal',
            border: mode === 'submit' ? undefined : '1px solid var(--border-subtle)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.86rem' }}>
            <ShieldCheck size={15} /> Submit Recovery Request
          </span>
          <small style={{ opacity: 0.85, fontWeight: 400 }}>Verify both answers for admin approval.</small>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'status'}
          onClick={() => setMode('status')}
          className={mode === 'status' ? 'ss-btn ss-btn-primary' : 'ss-btn ss-btn-ghost'}
          style={{
            height: 'auto',
            padding: '10px 12px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: 2,
            textAlign: 'left',
            whiteSpace: 'normal',
            border: mode === 'status' ? undefined : '1px solid var(--border-subtle)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 600, fontSize: '0.86rem' }}>
            <SearchCheck size={15} /> Check Existing Request Status
          </span>
          <small style={{ opacity: 0.85, fontWeight: 400 }}>Returning later? Retrieve status without duplicates.</small>
        </button>
      </div>

      <div
        style={{
          padding: '10px 12px',
          borderRadius: 10,
          background: 'rgba(124, 58, 237, 0.10)',
          border: '1px solid rgba(167, 139, 250, 0.25)',
          color: 'var(--text-secondary)',
          fontSize: '0.83rem',
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          lineHeight: 1.45,
        }}
      >
        <Info size={16} color="var(--cyan-bright)" style={{ flexShrink: 0, marginTop: 2 }} />
        <span>
          {mode === 'status'
            ? 'Identify and answer the two security questions you selected at setup to retrieve your existing recovery request from PostgreSQL.'
            : 'Identify and answer your two configured security questions. Requests remain valid for 24 hours inside StreamSphere with zero external emails or SMS.'}
        </span>
      </div>

      <VerifySecurityQuestions
        mode={mode}
        onVerified={handleVerified}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: '0.88rem' }}>
        <Link to="/login" style={{ color: 'var(--purple-light)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <ArrowLeft size={14} /> Back to Login
        </Link>
        {activeSessionStatus ? (
          <Link to="/recovery-status" style={{ color: 'var(--cyan-bright)' }}>
            Open Active Recovery Status
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => setMode((m) => (m === 'submit' ? 'status' : 'submit'))}
            style={{ background: 'none', border: 0, padding: 0, color: 'var(--cyan-bright)', cursor: 'pointer', fontSize: '0.88rem' }}
          >
            {mode === 'submit' ? 'Check Existing Request Status' : 'Submit New Recovery Request'}
          </button>
        )}
      </div>
    </section>
  );
}
