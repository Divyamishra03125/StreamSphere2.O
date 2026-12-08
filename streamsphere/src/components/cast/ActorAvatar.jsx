import React, { useEffect, useState } from 'react';
import { getInitials } from '../../utils/formatters';

export default function ActorAvatar({ actor, size = 48, fontSize = '0.95rem', borderRadius = '50%' }) {
  const imageUrl = actor?.profileUrl || actor?.imageUrl || actor?.profilePath || null;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [imageUrl]);

  const showImg = Boolean(imageUrl && !imgFailed);

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius,
        overflow: 'hidden',
        flexShrink: 0,
        background: 'var(--gradient-primary)',
        display: 'grid',
        placeItems: 'center',
        fontWeight: 700,
        fontSize,
        color: '#fff',
        border: '1px solid rgba(255,255,255,0.14)',
      }}
    >
      {showImg ? (
        <img
          src={imageUrl}
          alt={actor?.name || 'Actor'}
          loading="lazy"
          onError={() => setImgFailed(true)}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      ) : (
        getInitials(actor?.name || '')
      )}
    </div>
  );
}
