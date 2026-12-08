import { api, isLiveModeConfigured } from './api';

export async function submitForgotPassword({ email, securityQuestions }) {
  if (isLiveModeConfigured()) {
    const res = await api.post('/auth/forgot-password', { email, securityQuestions });
    return res.data;
  }
  throw new Error('Password recovery requires a connected Spring Boot backend.');
}

export async function resumeRecoverySession({ email, securityQuestions }) {
  if (isLiveModeConfigured()) {
    const res = await api.post('/auth/recovery/resume', { email, securityQuestions });
    return res.data;
  }
  throw new Error('Checking recovery status requires a connected Spring Boot backend.');
}

export async function getRecoveryStatus() {
  if (isLiveModeConfigured()) {
    const res = await api.get('/auth/recovery/status');
    return res.data;
  }
  throw new Error('Checking recovery status requires a connected Spring Boot backend.');
}

export async function issueResetToken({ requestId } = {}) {
  if (isLiveModeConfigured()) {
    const res = await api.post('/auth/recovery/reset-token', requestId ? { requestId } : {});
    return res.data;
  }
  throw new Error('Reset token issuance requires a connected Spring Boot backend.');
}

export async function cancelRecovery({ requestId } = {}) {
  if (isLiveModeConfigured()) {
    const res = await api.post('/auth/recovery/cancel', requestId ? { requestId } : {});
    return res.data;
  }
  throw new Error('Cancelling recovery request requires a connected Spring Boot backend.');
}

export async function submitResetPassword({ requestId, resetToken, newPassword, confirmPassword }) {
  if (isLiveModeConfigured()) {
    const res = await api.post('/auth/reset-password', {
      requestId: requestId || null,
      resetToken,
      newPassword,
      confirmPassword,
    });
    return res.data;
  }
  throw new Error('Password reset requires a connected Spring Boot backend.');
}

export async function fetchPasswordRecoveryStats() {
  if (isLiveModeConfigured()) {
    const res = await api.get('/admin/password-recovery-stats');
    return res.data?.data;
  }
  return { total: 0, pending: 0, approved: 0, rejected: 0, completed: 0, expired: 0, cancelled: 0 };
}

export async function fetchPagedPasswordRecoveryRequests({
  status = '',
  search = '',
  sort = 'desc',
  page = 0,
  size = 10,
} = {}) {
  if (isLiveModeConfigured()) {
    const params = new URLSearchParams();
    if (status) params.set('status', status);
    if (search) params.set('search', search);
    params.set('sort', sort);
    params.set('page', String(page));
    params.set('size', String(size));
    const res = await api.get(`/admin/password-recovery-requests/paged?${params.toString()}`);
    return res.data?.data;
  }
  return { items: [], page: 0, size: 10, totalElements: 0, totalPages: 0 };
}

export async function fetchPasswordRecoveryDetail(id) {
  if (isLiveModeConfigured()) {
    const res = await api.get(`/admin/password-recovery-requests/${id}`);
    return res.data?.data;
  }
  return null;
}

export async function approvePasswordRecoveryRequest(id) {
  if (isLiveModeConfigured()) {
    const res = await api.post(`/admin/password-recovery-requests/${id}/approve`);
    return res.data?.data;
  }
  throw new Error('Admin approval requires a connected Spring Boot backend.');
}

export async function rejectPasswordRecoveryRequest(id, reason) {
  if (isLiveModeConfigured()) {
    const res = await api.post(`/admin/password-recovery-requests/${id}/reject`, { reason });
    return res.data?.data;
  }
  throw new Error('Admin rejection requires a connected Spring Boot backend.');
}
