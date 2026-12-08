import React from 'react';
import { Link } from 'react-router-dom';
import {
  Smile,
  Coffee,
  Heart,
  Compass,
  Trophy,
  Sparkles,
  Zap,
  Film,
  Users,
  Tv,
} from 'lucide-react';

const ICON_MAP = {
  Smile,
  Coffee,
  Heart,
  Compass,
  Trophy,
  Sparkles,
  Zap,
  Film,
  Users,
  Tv,
};

export default function MoodCard({ mood, selected = false, onClick, to }) {
  const Icon = ICON_MAP[mood.icon] || Sparkles;

  const content = (
    <div
      style={{
        padding: 16,
        borderRadius: 'var(--radius-feature)',
        background: mood.gradient,
        border: `1px solid ${selected ? 'var(--purple-primary)' : 'var(--border-subtle)'}`,
        boxShadow: selected ? 'var(--shadow-glow)' : 'none',
        display: 'grid',
        gap: 8,
        height: '100%',
        transition: 'transform 180ms ease, border-color 180ms ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span
          style={{
            width: 34,
            height: 34,
            borderRadius: 10,
            background: 'rgba(8, 9, 16, 0.55)',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <Icon size={18} color="#F8FAFC" />
        </span>
        <strong style={{ fontSize: '1rem' }}>{mood.title}</strong>
      </div>
      <p style={{ margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
        {mood.description}
      </p>
    </div>
  );

  if (to) {
    return (
      <Link to={to} style={{ display: 'block' }}>
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onClick?.(mood.id)}
      style={{ border: 0, background: 'transparent', padding: 0, textAlign: 'left', width: '100%' }}
    >
      {content}
    </button>
  );
}
