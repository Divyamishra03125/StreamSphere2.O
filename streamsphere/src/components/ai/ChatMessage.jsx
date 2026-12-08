import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Copy, RotateCcw, Sparkles, User, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import RecommendationCard from './RecommendationCard';

export default function ChatMessage({ message, onWatchTrailer, onRetryPrompt }) {
  const isUser = message.role === 'user';

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(message.text || '');
      toast.success('Response copied');
    } catch {
      toast.error('Unable to copy text');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: isUser ? 'flex-end' : 'flex-start',
        gap: 10,
      }}
    >
      <div
        style={{
          maxWidth: '88%',
          padding: '12px 16px',
          borderRadius: 14,
          background: isUser ? 'rgba(124, 58, 237, 0.24)' : 'var(--bg-card)',
          border: `1px solid ${isUser ? 'rgba(124, 58, 237, 0.45)' : 'var(--border-subtle)'}`,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
            marginBottom: 4,
            fontSize: '0.78rem',
            color: 'var(--text-muted)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            {isUser ? <User size={13} /> : <Sparkles size={13} color="#06B6D4" />}
            {isUser
              ? 'You'
              : message.engine === 'live-ai-backend'
                ? 'Sphere AI · Live AI'
                : message.engine === 'smart-catalogue-engine'
                  ? 'Sphere AI · Smart Engine'
                  : 'Sphere AI · Demo Search'}
          </span>

          {!isUser && (
            <span style={{ display: 'inline-flex', gap: 6 }}>
              <button
                type="button"
                className="ss-btn ss-btn-ghost ss-btn-sm"
                style={{ padding: '2px 6px' }}
                onClick={copyText}
                aria-label="Copy response"
              >
                <Copy size={12} />
              </button>
              {message.sourcePrompt && onRetryPrompt && (
                <button
                  type="button"
                  className="ss-btn ss-btn-ghost ss-btn-sm"
                  style={{ padding: '2px 6px' }}
                  onClick={() => onRetryPrompt(message.sourcePrompt)}
                  aria-label="Retry prompt"
                >
                  <RotateCcw size={12} />
                </button>
              )}
            </span>
          )}
        </div>
        <div style={{ lineHeight: 1.55, whiteSpace: 'pre-wrap' }}>{message.text}</div>

        {!isUser && message.suggestedActions?.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
            {message.suggestedActions.map((act) => (
              <Link key={act.label} to={act.to} className="ss-btn ss-btn-sm ss-btn-secondary">
                {act.label} <ArrowRight size={12} />
              </Link>
            ))}
          </div>
        )}
      </div>

      {message.recommendations?.length > 0 && (
        <div
          style={{
            width: '100%',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
            gap: 12,
          }}
        >
          {message.recommendations.map((rec) => (
            <RecommendationCard key={rec.movie.id} item={rec} onWatchTrailer={onWatchTrailer} />
          ))}
        </div>
      )}
    </motion.div>
  );
}
