import React from 'react';
import { Bot, Sparkles } from 'lucide-react';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';

export default function AIChat({
  messages = [],
  loading = false,
  onSend,
  onWatchTrailer,
  onRetryPrompt,
}) {
  return (
    <section className="ss-panel" style={{ display: 'flex', flexDirection: 'column', gap: 18, minHeight: 380 }}>
      {messages.length === 0 && !loading && (
        <div style={{ textAlign: 'center', padding: '40px 16px', color: 'var(--text-muted)' }}>
          <Bot size={42} color="#7C3AED" style={{ margin: '0 auto 12px' }} />
          <h3 style={{ margin: '0 0 8px', color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>
            Find your next favorite movie.
          </h3>
          <p style={{ maxWidth: 540, margin: '0 auto' }}>
            Tell Sphere AI your mood, favorite genres, available time or preferred language. Discover movies
            that match what you&apos;re looking for.
          </p>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {messages.map((msg) => (
          <ChatMessage
            key={msg.id}
            message={msg}
            onWatchTrailer={onWatchTrailer}
            onRetryPrompt={onRetryPrompt}
          />
        ))}
      </div>

      {loading && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#06B6D4' }}>
          <Sparkles size={16} className="ss-pulse-dot" />
          <span>Searching catalogue and ranking matches...</span>
        </div>
      )}

      <div style={{ marginTop: 'auto' }}>
        <ChatInput onSend={onSend} disabled={loading} />
      </div>
    </section>
  );
}
