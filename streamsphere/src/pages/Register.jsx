import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { evaluatePasswordStrength, isValidEmail } from '../utils/validators';
import { isLiveModeConfigured } from '../services/api';
import { fetchSecurityQuestions } from '../services/authService';
import { PREDEFINED_SECURITY_QUESTIONS } from '../data/securityQuestions';
import { SecurityQuestionSelectorPair } from '../components/auth/VerifySecurityQuestions';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const [questions, setQuestions] = useState(PREDEFINED_SECURITY_QUESTIONS);
  const [question1Id, setQuestion1Id] = useState('');
  const [answer1, setAnswer1] = useState('');
  const [question2Id, setQuestion2Id] = useState('');
  const [answer2, setAnswer2] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const strength = evaluatePasswordStrength(password);

  useEffect(() => {
    let active = true;
    fetchSecurityQuestions()
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setQuestions(list);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Full name is required.');
      return;
    }
    if (!isValidEmail(email)) {
      setError('Enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!question1Id || !question2Id) {
      setError('Please select two security questions.');
      return;
    }
    if (question1Id === question2Id) {
      setError('Please select two different security questions.');
      return;
    }
    if (!answer1.trim() || !answer2.trim()) {
      setError('Please provide answers for both security questions.');
      return;
    }

    setLoading(true);
    try {
      await register({
        name,
        email,
        password,
        securityQuestions: [
          { questionId: Number(question1Id), answer: answer1 },
          { questionId: Number(question2Id), answer: answer2 },
        ],
      });
      navigate('/', { replace: true });
    } catch (err) {
      if (!err?.response) {
        setError('Cannot reach StreamSphere backend (http://localhost:8080). Start the Spring Boot server first.');
      } else {
        const fieldErrors = err.response?.data?.fieldErrors;
        const firstFieldMsg = fieldErrors && typeof fieldErrors === 'object' ? Object.values(fieldErrors)[0] : null;
        setError(firstFieldMsg || err.response?.data?.message || 'Registration failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ss-panel" style={{ padding: 28 }}>
      <span className="ss-badge ss-badge-cyan" style={{ marginBottom: 12 }}>
        {isLiveModeConfigured() ? 'Create Account' : 'Demo Profile Registration'}
      </span>
      <h1 className="ss-h1" style={{ fontSize: '1.85rem', marginBottom: 6 }}>Join StreamSphere</h1>
      <p style={{ color: 'var(--text-muted)', margin: '0 0 20px', fontSize: '0.92rem' }}>
        {isLiveModeConfigured()
          ? 'Create your StreamSphere account and configure two security questions for account recovery.'
          : 'Creates a local demo profile with security question preferences.'}
      </p>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Full Name</small>
          <input required className="ss-input" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
        </label>

        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Email</small>
          <input required type="email" className="ss-input" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>

        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Password</small>
          <div style={{ position: 'relative' }}>
            <input
              required
              type={showPwd ? 'text' : 'password'}
              className="ss-input"
              style={{ paddingRight: 42 }}
              placeholder="Minimum 8 characters"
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
          <small style={{ color: strength.score >= 3 ? '#22C55E' : 'var(--text-muted)', display: 'block', marginTop: 4 }}>
            Strength: {strength.label}
          </small>
        </label>

        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>Confirm Password</small>
          <input
            required
            type={showPwd ? 'text' : 'password'}
            className="ss-input"
            placeholder="Re-enter password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
        </label>

        <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
          <strong style={{ display: 'block', fontSize: '0.94rem', marginBottom: 8 }}>
            Account Recovery Security Questions
          </strong>
          <SecurityQuestionSelectorPair
            questions={questions}
            question1Id={question1Id}
            answer1={answer1}
            question2Id={question2Id}
            answer2={answer2}
            onChangeQuestion1={setQuestion1Id}
            onChangeAnswer1={setAnswer1}
            onChangeQuestion2={setQuestion2Id}
            onChangeAnswer2={setAnswer2}
            disabled={loading}
          />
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
          {loading ? 'Creating Account...' : 'Create Account'}
        </button>
      </form>

      <p style={{ marginTop: 18, marginBottom: 0, textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Already have an account?{' '}
        <Link to="/login" style={{ color: 'var(--purple-light)', fontWeight: 600 }}>
          Sign In
        </Link>
      </p>
    </section>
  );
}
