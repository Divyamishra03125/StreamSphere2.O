import React from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/common/EmptyState';

export default function NotFound() {
  return (
    <div className="ss-container" style={{ paddingTop: 56 }}>
      <EmptyState
        title="404 — Page Not Found"
        description="The page you requested does not exist on StreamSphere."
        action={
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <Link to="/" className="ss-btn ss-btn-primary">Return Home</Link>
            <Link to="/movies" className="ss-btn">Browse Movies</Link>
            <Link to="/web-series" className="ss-btn">Web Series</Link>
          </div>
        }
      />
    </div>
  );
}
