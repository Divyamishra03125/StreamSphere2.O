import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, Eye, EyeOff, AlertCircle, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { isValidEmail } from '../../utils/validators';
import { isLiveModeConfigured } from '../../services/api';

export default function AdminLogin() {
  const { adminLogin } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email)) {
      setError('Enter a valid administrator email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      await adminLogin({ email: email.trim(), password });
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      if (!err?.response) {
        setError('Cannot reach StreamSphere backend (http://localhost:8080). Start the Spring Boot server first.');
      } else {
        setError(err?.response?.data?.message || 'Administrator sign-in failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ss-panel" style={{ padding: 28 }}>
      <span className="ss-badge ss-badge-purple" style={{ marginBottom: 12 }}>
        <ShieldCheck size={13} /> {isLiveModeConfigured() ? 'Administrator Portal · ROLE_ADMIN' : 'Admin Portal (Demo Mode)'}
      </span>

      <h1 className="ss-h1" style={{ fontSize: '1.8rem', marginBottom: 6 }}>
        Admin Sign In
      </h1>
      <p style={{ color: 'var(--text-muted)', margin: '0 0 20px', fontSize: '0.92rem', lineHeight: 1.5 }}>
        Sign in with a StreamSphere administrator account to manage the catalogue, users, and password recovery approvals.
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>
            Administrator Email
          </small>
          <input
            required
            type="email"
            className="ss-input"
            placeholder="admin@streamsphere.local"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>
            Password
          </small>
          <div style={{ position: 'relative' }}>
            <input
              required
              type={showPwd ? 'text' : 'password'}
              className="ss-input"
              style={{ paddingRight: 42 }}
              placeholder="Enter administrator password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              aria-label={showPwd ? 'Hide password' : 'Show password'}
              onClick={() => setShowPwd((s) => !s)}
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
        </label>

        {error && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(239, 68, 68, 0.14)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#fecaca',
              fontSize: '0.86rem',
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" className="ss-btn ss-btn-primary" disabled={loading} style={{ justifyContent: 'center' }}>
          <ShieldCheck size={16} />
          {loading ? 'Verifying Admin Credentials...' : 'Sign In to Admin Studio'}
        </button>
      </form>

      <div style={{ marginTop: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, fontSize: '0.88rem' }}>
        <Link to="/login" style={{ color: 'var(--cyan-bright)', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <ArrowLeft size={14} /> User Sign In
        </Link>
        <Link to="/forgot-password" style={{ color: 'var(--text-muted)' }}>
          Account Recovery
        </Link>
      </div>
    </section>
  );
}
