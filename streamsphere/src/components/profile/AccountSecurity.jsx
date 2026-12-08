import React, { useEffect, useState } from 'react';
import { KeyRound, ShieldCheck, AlertTriangle, AlertCircle, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../hooks/useAuth';
import {
  fetchMySecurityQuestionsStatus,
  fetchSecurityQuestions,
  setupSecurityQuestions,
  updateSecurityQuestions,
} from '../../services/authService';
import { PREDEFINED_SECURITY_QUESTIONS } from '../../data/securityQuestions';
import { SecurityQuestionSelectorPair } from '../auth/VerifySecurityQuestions';
import { isLiveModeConfigured } from '../../services/api';

function formatDate(v) {
  if (!v) return '—';
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? String(v) : d.toLocaleString();
}

export default function AccountSecurity() {
  const { user, markSecurityQuestionsConfigured } = useAuth();
  const [questions, setQuestions] = useState(PREDEFINED_SECURITY_QUESTIONS);
  const [status, setStatus] = useState({
    configured: Boolean(user?.securityQuestionsConfigured),
    version: user?.securityQuestionsVersion || 0,
    updatedAt: user?.securityQuestionsUpdatedAt || null,
  });

  const [editing, setEditing] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [question1Id, setQuestion1Id] = useState('');
  const [answer1, setAnswer1] = useState('');
  const [question2Id, setQuestion2Id] = useState('');
  const [answer2, setAnswer2] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetchSecurityQuestions()
      .then((list) => {
        if (active && Array.isArray(list) && list.length > 0) {
          setQuestions(list);
        }
      })
      .catch(() => {});

    if (isLiveModeConfigured()) {
      fetchMySecurityQuestionsStatus()
        .then((res) => {
          if (active && res) {
            setStatus(res);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, []);

  const configured = Boolean(status?.configured ?? user?.securityQuestionsConfigured);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');

    if (configured && !currentPassword) {
      setError('Enter your current password to confirm this change.');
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

    const payloadQuestions = [
      { questionId: Number(question1Id), answer: answer1 },
      { questionId: Number(question2Id), answer: answer2 },
    ];

    setLoading(true);
    try {
      if (configured) {
        const updatedStatus = await updateSecurityQuestions({
          currentPassword,
          securityQuestions: payloadQuestions,
        });
        setStatus(updatedStatus);
        markSecurityQuestionsConfigured({
          securityQuestionsConfigured: true,
          securityQuestionsVersion: updatedStatus.version,
          securityQuestionsUpdatedAt: updatedStatus.updatedAt,
        });
        toast.success('Security questions updated. Any active recovery requests have been cancelled.');
      } else {
        const updatedUser = await setupSecurityQuestions(payloadQuestions);
        markSecurityQuestionsConfigured(updatedUser);
        setStatus((prev) => ({
          ...prev,
          configured: true,
          version: updatedUser?.securityQuestionsVersion || 1,
          updatedAt: updatedUser?.securityQuestionsUpdatedAt || new Date().toISOString(),
        }));
        toast.success('Security questions configured successfully.');
      }
      setCurrentPassword('');
      setQuestion1Id('');
      setAnswer1('');
      setQuestion2Id('');
      setAnswer2('');
      setEditing(false);
    } catch (err) {
      const fieldErrors = err?.response?.data?.fieldErrors;
      const firstFieldMsg = fieldErrors && typeof fieldErrors === 'object' ? Object.values(fieldErrors)[0] : null;
      setError(firstFieldMsg || err?.response?.data?.message || 'Unable to update security questions.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section id="security" className="ss-panel" style={{ marginTop: 20, display: 'grid', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <KeyRound size={18} color="var(--cyan-bright)" />
          <h2 className="ss-h2" style={{ fontSize: '1.15rem', margin: 0 }}>
            Account Security &amp; Recovery Questions
          </h2>
        </div>
        {configured ? (
          <span className="ss-badge ss-badge-cyan">
            <ShieldCheck size={12} /> Security Questions Configured
          </span>
        ) : (
          <span className="ss-badge ss-badge-warning">
            <AlertTriangle size={12} /> Setup Required
          </span>
        )}
      </div>

      <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.55 }}>
        {configured
          ? 'Your account uses two BCrypt-hashed security questions for password recovery. Previously saved answers are never displayed. Updating your security questions will cancel any active recovery requests.'
          : 'Configure two different security questions to enable password recovery with administrator approval.'}
      </p>

      {configured && status?.updatedAt && (
        <small style={{ color: 'var(--text-muted)' }}>
          Last updated: {formatDate(status.updatedAt)} {status.version ? `· Version ${status.version}` : ''}
        </small>
      )}

      {!editing ? (
        <div>
          <button
            type="button"
            className="ss-btn ss-btn-primary"
            onClick={() => {
              setError('');
              setEditing(true);
            }}
          >
            <Lock size={15} />
            {configured ? 'Update Security Questions' : 'Set Up Security Questions'}
          </button>
        </div>
      ) : (
        <form onSubmit={handleSave} style={{ display: 'grid', gap: 14, maxWidth: 560 }}>
          {configured && (
            <label>
              <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>
                Confirm Current Password
              </small>
              <input
                type="password"
                required
                className="ss-input"
                placeholder="Enter your current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </label>
          )}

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
            labelPrefix="New Question"
          />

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
                color: '#FCA5A5',
                fontSize: '0.86rem',
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button type="submit" disabled={loading} className="ss-btn ss-btn-primary">
              <ShieldCheck size={15} />
              {loading ? 'Saving Security Questions...' : 'Save Security Questions'}
            </button>
            <button
              type="button"
              disabled={loading}
              className="ss-btn ss-btn-ghost"
              onClick={() => {
                setEditing(false);
                setError('');
                setCurrentPassword('');
                setAnswer1('');
                setAnswer2('');
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
