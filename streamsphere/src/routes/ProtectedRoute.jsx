import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { isLiveModeConfigured } from '../services/api';

export default function ProtectedRoute({ children, allowIncompleteSecuritySetup = false }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (
    !allowIncompleteSecuritySetup
    && isLiveModeConfigured()
    && user?.role !== 'ADMIN'
    && user?.securityQuestionsConfigured === false
  ) {
    return <Navigate to="/setup-security-questions" replace />;
  }

  return children;
}
