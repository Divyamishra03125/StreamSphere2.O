import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Lock, Eye, EyeOff, AlertCircle, ShieldCheck, ArrowLeft } from 'lucide-react';
import { submitResetPassword } from '../services/recoveryService';
import { evaluatePasswordStrength } from '../utils/validators';

export default function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const resetState = location.state || {};

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const strength = evaluatePasswordStrength(newPassword);

  if (!resetState.resetToken) {
    return (
      <section className="ss-panel" style={{ padding: 28, display: 'grid', gap: 16 }}>
        <span className="ss-badge ss-badge-cyan" style={{ width: 'fit-content' }}>
          Session-Verified Reset
        </span>
        <h1 className="ss-h1" style={{ fontSize: '1.65rem', margin: 0 }}>
          Approved Recovery Session Required
        </h1>
        <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.92rem', lineHeight: 1.55 }}>
          To reset your password, check your approved recovery request status first so StreamSphere can issue a single-use reset credential to your verified recovery session.
        </p>
        <Link to="/recovery-status" className="ss-btn ss-btn-primary" style={{ justifyContent: 'center' }}>
          <ShieldCheck size={16} /> Go to Recovery Status
        </Link>
        <Link to="/check-recovery-status" className="ss-btn ss-btn-ghost" style={{ justifyContent: 'center' }}>
          Verify Security Questions
        </Link>
      </section>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await submitResetPassword({
        requestId: resetState.requestId,
        resetToken: resetState.resetToken,
        newPassword,
        confirmPassword,
      });
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password reset completed! Please sign in with your new password.');
      navigate('/login', { replace: true });
    } catch (err) {
      const fieldErrors = err?.response?.data?.fieldErrors;
      const firstFieldMsg = fieldErrors && typeof fieldErrors === 'object' ? Object.values(fieldErrors)[0] : null;
      setError(firstFieldMsg || err?.response?.data?.message || 'Unable to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="ss-panel" style={{ padding: 28, display: 'grid', gap: 16 }}>
      <span className="ss-badge ss-badge-cyan" style={{ width: 'fit-content' }}>
        Approved Recovery Session
      </span>

      <div>
        <h1 className="ss-h1" style={{ fontSize: '1.7rem', marginBottom: 6 }}>
          Reset Password
        </h1>
        <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.9rem' }}>
          {resetState.email
            ? `Set a strong new password for ${resetState.email}.`
            : 'Choose a strong new password for your StreamSphere account.'}
        </p>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: '10px 12px',
            borderRadius: 10,
            background: 'rgba(239, 68, 68, 0.14)',
            border: '1px solid rgba(239, 68, 68, 0.35)',
            color: '#FCA5A5',
            fontSize: '0.88rem',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <AlertCircle size={16} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>
            New Password
          </small>
          <div style={{ position: 'relative' }}>
            <input
              required
              type={showPwd ? 'text' : 'password'}
              className="ss-input"
              style={{ paddingRight: 42 }}
              placeholder="Minimum 8 characters"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <button
              type="button"
              aria-label={showPwd ? 'Hide password' : 'Show password'}
              onClick={() => setShowPwd((v) => !v)}
              style={{
                position: 'absolute',
                right: 10,
                top: '50%',
                transform: 'translateY(-50%)',
                border: 0,
                background: 'transparent',
                color: 'var(--text-muted)',
                cursor: 'pointer',
              }}
            >
              {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {newPassword && (
            <small style={{ display: 'block', marginTop: 6, color: strength.score >= 3 ? '#22C55E' : 'var(--text-muted)' }}>
              Strength: {strength.label}
            </small>
          )}
        </label>

        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>
            Confirm Password
          </small>
          <input
            required
            type={showPwd ? 'text' : 'password'}
            className="ss-input"
            placeholder="Re-enter new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </label>

        <button type="submit" disabled={submitting} className="ss-btn ss-btn-primary" style={{ justifyContent: 'center' }}>
          <Lock size={16} />
          {submitting ? 'Resetting Password...' : 'Reset Password'}
        </button>
      </form>

      <Link to="/recovery-status" style={{ color: 'var(--purple-light)', fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
        <ArrowLeft size={14} /> Back to Recovery Status
      </Link>
    </section>
  );
}
