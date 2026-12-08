import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 720,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="ss-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div
        className="ss-modal"
        style={{ width: `min(${maxWidth}px, calc(100vw - 24px))` }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 18,
          }}
        >
          <div style={{ minWidth: 0, flex: 1 }}>
            {title && <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '1.3rem', overflowWrap: 'anywhere' }}>{title}</h2>}
            {subtitle && <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: '0.88rem', overflowWrap: 'anywhere' }}>{subtitle}</p>}
          </div>
          <button
            type="button"
            className="ss-btn ss-icon-btn"
            onClick={onClose}
            aria-label="Close modal"
            style={{ flexShrink: 0 }}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
