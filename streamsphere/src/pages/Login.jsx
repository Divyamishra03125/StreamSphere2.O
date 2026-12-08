import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { isValidEmail } from '../utils/validators';
import { isLiveModeConfigured } from '../services/api';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const profile = await login({ email, password, remember });
      if (profile?.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true });
      } else if (isLiveModeConfigured() && profile?.securityQuestionsConfigured === false) {
        navigate('/setup-security-questions', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      if (!err?.response) {
        setError('Cannot reach StreamSphere backend (http://localhost:8080). Start the Spring Boot server first.');
      } else {
        setError(err?.response?.data?.message || 'Unable to sign in. Check your credentials.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ss-panel" style={{ padding: 28 }}>
      <span className="ss-badge ss-badge-cyan" style={{ marginBottom: 12 }}>
        {isLiveModeConfigured() ? 'JWT Authentication' : 'Demo Profile Mode (No password stored)'}
      </span>
      <h1 className="ss-h1" style={{ fontSize: '1.85rem', marginBottom: 6 }}>Welcome Back</h1>
      <p style={{ color: 'var(--text-muted)', margin: '0 0 20px', fontSize: '0.92rem' }}>
        Sign in to access your Watchlist, Sphere Verdict insights, and personalized discovery.
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Email</small>
          <input
            required
            type="email"
            className="ss-input"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Password</small>
          <div style={{ position: 'relative' }}>
            <input
              required
              type={showPwd ? 'text' : 'password'}
              className="ss-input"
              style={{ paddingRight: 42 }}
              placeholder="Enter password"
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
              }}
            >
              {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.86rem' }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <span>Remember me</span>
          </label>
          <Link to="/forgot-password" style={{ color: 'var(--cyan-bright)' }}>
            Forgot Password?
          </Link>
        </div>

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
              color: '#fecaca',
              fontSize: '0.86rem',
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <button type="submit" className="ss-btn ss-btn-primary" disabled={loading} style={{ justifyContent: 'center' }}>
          {loading ? 'Signing In...' : 'Sign In'}
        </button>
      </form>

      <p style={{ marginTop: 18, marginBottom: 8, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        New to StreamSphere?{' '}
        <Link to="/register" style={{ color: 'var(--purple-light)', fontWeight: 600 }}>
          Create Account
        </Link>
      </p>
      <p style={{ margin: 0, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem' }}>
        Administrator?{' '}
        <Link to="/admin/login" style={{ color: 'var(--cyan-bright)', fontWeight: 600 }}>
          Admin Portal Login
        </Link>
      </p>
    </section>
  );
}
