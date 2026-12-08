import React from 'react';
import { Loader2 } from 'lucide-react';

export default function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  children,
  type = 'button',
  ...props
}) {
  const variantClass = {
    primary: 'ss-btn-primary',
    secondary: 'ss-btn-secondary',
    ghost: 'ss-btn-ghost',
    danger: 'ss-btn-danger',
    success: 'ss-btn-success',
    icon: 'ss-icon-btn',
  }[variant] || 'ss-btn-secondary';

  const sizeClass = size === 'sm' ? 'ss-btn-sm' : '';

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`ss-btn ${variantClass} ${sizeClass} ${className}`.trim()}
      {...props}
    >
      {loading && <Loader2 size={15} className="ss-pulse-dot" />}
      {children}
    </button>
  );
}
