import React from 'react';
import { Film } from 'lucide-react';

export default function EmptyState({
  icon: Icon = Film,
  title = 'Nothing found',
  description = 'Try adjusting your filters or exploring another section.',
  action = null,
}) {
  return (
    <div className="ss-panel" style={{ textAlign: 'center', padding: '48px 24px' }}>
      <Icon size={40} color="#7C3AED" style={{ margin: '0 auto 12px' }} />
      <h3 style={{ margin: '0 0 8px', fontFamily: 'var(--font-display)' }}>{title}</h3>
      <p style={{ color: 'var(--text-muted)', maxWidth: 480, margin: '0 auto 18px' }}>{description}</p>
      {action}
    </div>
  );
}
