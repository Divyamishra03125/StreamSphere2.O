import React from 'react';
import { formatAvailabilityLabel } from '../../utils/formatters';

export default function AvailabilityBadge({ movie, style = {} }) {
  const { label, badgeClass } = formatAvailabilityLabel(movie);
  return (
    <span className={`ss-badge ${badgeClass}`} style={style}>
      {label}
    </span>
  );
}
