import React, { useEffect, useState } from 'react';
import { ShieldCheck, AlertCircle, Eye, EyeOff } from 'lucide-react';
import { PREDEFINED_SECURITY_QUESTIONS } from '../../data/securityQuestions';
import { fetchSecurityQuestions } from '../../services/authService';
import { isValidEmail } from '../../utils/validators';

/**
 * Reusable component for selecting 2 distinct security questions and entering answers.
 * Used in Register, SetupSecurityQuestions, AccountSecurity, and VerifySecurityQuestions.
 */
export function SecurityQuestionSelectorPair({
  questions = PREDEFINED_SECURITY_QUESTIONS,
  question1Id,
  answer1,
  question2Id,
  answer2,
  onChangeQuestion1,
  onChangeAnswer1,
  onChangeQuestion2,
  onChangeAnswer2,
  disabled = false,
  labelPrefix = 'Security Question',
}) {
  const [showAnswers, setShowAnswers] = useState(false);
  const safeQuestions = Array.isArray(questions) && questions.length > 0 ? questions : PREDEFINED_SECURITY_QUESTIONS;

  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <small style={{ color: 'var(--text-muted)' }}>
          Select two different questions and enter your answers.
        </small>
        <button
          type="button"
          className="ss-btn ss-btn-ghost ss-btn-sm"
          onClick={() => setShowAnswers((s) => !s)}
          style={{ padding: '4px 8px', fontSize: '0.78rem' }}
        >
          {showAnswers ? <EyeOff size={14} /> : <Eye size={14} />}
          {showAnswers ? 'Hide Answers' : 'Show Answers'}
        </button>
      </div>

      <div className="ss-panel" style={{ padding: 14, display: 'grid', gap: 10, background: 'rgba(17, 19, 36, 0.55)' }}>
        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>
            {labelPrefix} 1
          </small>
          <select
            required
            disabled={disabled}
            className="ss-select"
            aria-label={`${labelPrefix} 1`}
            value={question1Id}
            onChange={(e) => onChangeQuestion1(e.target.value)}
          >
            <option value="">Choose first security question...</option>
            {safeQuestions.map((q) => (
              <option
                key={q.id}
                value={String(q.id)}
                disabled={String(q.id) === String(question2Id)}
              >
                {q.questionText}
              </option>
            ))}
          </select>
        </label>

        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>
            Answer 1
          </small>
          <input
            required
            disabled={disabled}
            type={showAnswers ? 'text' : 'password'}
            className="ss-input"
            placeholder="Enter answer for question 1"
            maxLength={150}
            value={answer1}
            onChange={(e) => onChangeAnswer1(e.target.value)}
          />
        </label>
      </div>

      <div className="ss-panel" style={{ padding: 14, display: 'grid', gap: 10, background: 'rgba(17, 19, 36, 0.55)' }}>
        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>
            {labelPrefix} 2
          </small>
          <select
            required
            disabled={disabled}
            className="ss-select"
            aria-label={`${labelPrefix} 2`}
            value={question2Id}
            onChange={(e) => onChangeQuestion2(e.target.value)}
          >
            <option value="">Choose second security question...</option>
            {safeQuestions.map((q) => (
              <option
                key={q.id}
                value={String(q.id)}
                disabled={String(q.id) === String(question1Id)}
              >
                {q.questionText}
              </option>
            ))}
          </select>
        </label>

        <label>
          <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>
            Answer 2
          </small>
          <input
            required
            disabled={disabled}
            type={showAnswers ? 'text' : 'password'}
            className="ss-input"
            placeholder="Enter answer for question 2"
            maxLength={150}
            value={answer2}
            onChange={(e) => onChangeAnswer2(e.target.value)}
          />
        </label>
      </div>
    </div>
  );
}

/**
 * Verification form for Forgot Password (submit new request or check existing request status).
 */
export default function VerifySecurityQuestions({
  mode = 'submit',
  onVerified,
  submitLabel,
  loadingLabel,
}) {
  const [questions, setQuestions] = useState(PREDEFINED_SECURITY_QUESTIONS);
  const [email, setEmail] = useState('');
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!isValidEmail(trimmedEmail)) {
      setError('Enter a valid registered email address.');
      return;
    }
    if (!question1Id || !question2Id) {
      setError('Please select both of your configured security questions.');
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
      await onVerified({
        email: trimmedEmail,
        securityQuestions: [
          { questionId: Number(question1Id), answer: answer1 },
          { questionId: Number(question2Id), answer: answer2 },
        ],
      });
      setAnswer1('');
      setAnswer2('');
    } catch (err) {
      if (!err?.response) {
        setError('Cannot reach StreamSphere backend (http://localhost:8080). Start the Spring Boot server first.');
      } else {
        const fieldErrors = err.response?.data?.fieldErrors;
        const firstFieldMsg = fieldErrors && typeof fieldErrors === 'object' ? Object.values(fieldErrors)[0] : null;
        setError(
          firstFieldMsg
            || err.response?.data?.message
            || 'Unable to verify your email and security question answers. Please check your details and try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const defaultBtnLabel = mode === 'status' ? 'Check Request Status' : 'Submit Recovery Request';
  const defaultLoadingLabel = mode === 'status' ? 'Verifying Answers & Checking Status...' : 'Verifying Security Answers...';

  return (
    <form onSubmit={handleSubmit} style={{ display: 'grid', gap: 14 }}>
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

      <label>
        <small style={{ display: 'block', color: 'var(--text-muted)', marginBottom: 5 }}>
          Registered Email
        </small>
        <input
          required
          type="email"
          className="ss-input"
          placeholder="name@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>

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
        {loading ? (loadingLabel || defaultLoadingLabel) : (submitLabel || defaultBtnLabel)}
      </button>
    </form>
  );
}
