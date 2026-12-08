import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { ShieldCheck, AlertCircle, LogOut } from 'lucide-react';
import Logo from '../components/common/Logo';
import { useAuth } from '../hooks/useAuth';
import { fetchSecurityQuestions, setupSecurityQuestions } from '../services/authService';
import { PREDEFINED_SECURITY_QUESTIONS } from '../data/securityQuestions';
import { SecurityQuestionSelectorPair } from '../components/auth/VerifySecurityQuestions';

export default function SetupSecurityQuestions() {
  const { user, isAuthenticated, markSecurityQuestionsConfigured, logout } = useAuth();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState(PREDEFINED_SECURITY_QUESTIONS);
  const [question1Id, setQuestion1Id] = useState('');
  const [answer1, setAnswer1] = useState('');
  const [question2Id, setQuestion2Id] = useState('');
  const [answer2, setAnswer2] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user?.securityQuestionsConfigured) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!question1Id || !question2Id) {
      setError('Please select two security questions.');
      return;
    }
    if (question1Id === question2Id) {
      setError('Please select two different security questions.');
      return;
    }
    if (!answer1.trim() || !answer2.trim()) {
      setError('Both security answers are required.');
      return;
    }

    setLoading(true);
    try {
      const updatedUser = await setupSecurityQuestions([
        { questionId: Number(question1Id), answer: answer1 },
        { questionId: Number(question2Id), answer: answer2 },
      ]);
      markSecurityQuestionsConfigured(updatedUser);
      setAnswer1('');
      setAnswer2('');
      toast.success('Security questions configured successfully');
      navigate('/', { replace: true });
    } catch (err) {
      const fieldErrors = err?.response?.data?.fieldErrors;
      const firstFieldMsg = fieldErrors && typeof fieldErrors === 'object' ? Object.values(fieldErrors)[0] : null;
      setError(firstFieldMsg || err?.response?.data?.message || 'Unable to save security questions.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="ss-panel" style={{ padding: 28, display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Logo variant="full" size={26} />
        <button
          type="button"
          className="ss-btn ss-btn-ghost ss-btn-sm"
          onClick={() => {
            logout();
            navigate('/login', { replace: true });
          }}
        >
          <LogOut size={14} /> Sign Out
        </button>
      </div>

      <span className="ss-badge ss-badge-purple" style={{ width: 'fit-content' }}>
        One-Time Account Security Setup
      </span>

      <div>
        <h1 className="ss-h1" style={{ fontSize: '1.65rem', marginBottom: 6 }}>
          Set Up Two Security Questions
        </h1>
        <p style={{ color: 'var(--text-muted)', margin: 0, fontSize: '0.92rem', lineHeight: 1.5 }}>
          To protect password recovery for <strong>{user?.email}</strong>, choose two different security questions and save your answers. Answers are hashed securely and never shown again.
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

        <button
          type="submit"
          disabled={loading}
          className="ss-btn ss-btn-primary"
          style={{ width: '100%', justifyContent: 'center' }}
        >
          <ShieldCheck size={16} />
          {loading ? 'Saving Security Questions...' : 'Save Security Questions & Continue'}
        </button>
      </form>
    </section>
  );
}
