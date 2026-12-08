import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export default function FeatureCard({ icon: Icon, title, description, to, cta = 'Explore', accent = '#7C3AED' }) {
  return (
    <Link
      to={to}
      className="ss-panel"
      style={{
        padding: 20,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: 14,
        transition: 'transform 180ms ease, border-color 180ms ease',
      }}
    >
      <div>
        <span
          style={{
            width: 42,
            height: 42,
            borderRadius: 12,
            background: `${accent}26`,
            border: `1px solid ${accent}55`,
            display: 'grid',
            placeItems: 'center',
            marginBottom: 14,
          }}
        >
          {Icon && <Icon size={20} color={accent} />}
        </span>
        <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: '1.08rem' }}>{title}</h3>
        <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.5 }}>
          {description}
        </p>
      </div>

      <span style={{ color: 'var(--cyan-bright)', fontSize: '0.86rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        {cta} <ArrowRight size={14} />
      </span>
    </Link>
  );
}
