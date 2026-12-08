import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import EmptyState from '../components/common/EmptyState';

export default function AdminRoute({ children }) {
  const { isAdmin } = useAuth();
  if (!isAdmin) {
    return (
      <div className="ss-container" style={{ paddingTop: 48 }}>
        <EmptyState
          title="Administrator Access Required"
          description="Sign in with a StreamSphere administrator account (ROLE_ADMIN) to open the Admin Dashboard."
          action={
            <Link to="/admin/login" className="ss-btn ss-btn-primary">
              <ShieldCheck size={16} /> Admin Sign In
            </Link>
          }
        />
      </div>
    );
  }
  return children;
}
