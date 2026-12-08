import { api, isLiveModeConfigured } from './api';
import { PREDEFINED_SECURITY_QUESTIONS } from '../data/securityQuestions';

export async function loginRequest({ email, password }) {
  if (isLiveModeConfigured()) {
    const res = await api.post('/auth/login', { email, password });
    if (res.data?.token) {
      sessionStorage.setItem('ss_jwt_token', res.data.token);
    }
    return res.data.user;
  }

  const displayName = email.split('@')[0];
  return {
    id: `demo-${Date.now()}`,
    name: displayName,
    email,
    role: 'USER',
    securityQuestionsConfigured: true,
    isDemoProfile: true,
    preferredLanguages: ['Hindi', 'English'],
    preferredGenres: ['Thriller', 'Comedy'],
    preferredProviders: [],
  };
}

export async function adminLoginRequest({ email, password }) {
  if (isLiveModeConfigured()) {
    const res = await api.post('/auth/admin/login', { email, password });
    if (res.data?.token) {
      sessionStorage.setItem('ss_jwt_token', res.data.token);
    }
    return res.data.user;
  }

  const displayName = email.split('@')[0] || 'Admin';
  return {
    id: `demo-admin-${Date.now()}`,
    name: displayName,
    email,
    role: 'ADMIN',
    securityQuestionsConfigured: true,
    isDemoProfile: true,
    preferredLanguages: ['Hindi', 'English'],
    preferredGenres: ['Thriller', 'Drama'],
    preferredProviders: [],
  };
}

export async function registerRequest({ name, email, password, securityQuestions }) {
  if (isLiveModeConfigured()) {
    const res = await api.post('/auth/register', {
      fullName: name,
      name,
      email,
      password,
      securityQuestions,
    });
    if (res.data?.token) {
      sessionStorage.setItem('ss_jwt_token', res.data.token);
    }
    return { user: res.data.user };
  }

  return {
    user: {
      id: `demo-${Date.now()}`,
      name: name.trim(),
      email: email.trim(),
      role: 'USER',
      securityQuestionsConfigured: true,
      isDemoProfile: true,
      preferredLanguages: ['Hindi', 'English'],
      preferredGenres: ['Drama', 'Thriller'],
      preferredProviders: [],
    },
  };
}

export async function fetchSecurityQuestions() {
  if (isLiveModeConfigured()) {
    const res = await api.get('/security-questions');
    const items = res.data?.data;
    if (Array.isArray(items) && items.length > 0) {
      return items;
    }
  }
  return PREDEFINED_SECURITY_QUESTIONS;
}

export async function fetchMySecurityQuestionsStatus() {
  if (isLiveModeConfigured()) {
    const res = await api.get('/users/me/security-questions');
    return res.data?.data;
  }
  return {
    configured: true,
    version: 1,
    updatedAt: null,
    selectedQuestions: [],
  };
}

export async function setupSecurityQuestions(securityQuestions) {
  if (isLiveModeConfigured()) {
    const res = await api.post('/users/me/security-questions/setup', { securityQuestions });
    return res.data?.data;
  }
  return { securityQuestionsConfigured: true };
}

export async function updateSecurityQuestions({ currentPassword, securityQuestions }) {
  if (isLiveModeConfigured()) {
    const res = await api.put('/users/me/security-questions', { currentPassword, securityQuestions });
    return res.data?.data;
  }
  return {
    configured: true,
    version: 2,
    updatedAt: new Date().toISOString(),
    selectedQuestions: [],
  };
}

export async function fetchRecoveryStats() {
  if (isLiveModeConfigured()) {
    const res = await api.get('/admin/recovery-stats');
    return res.data?.data;
  }
  return { total: 0, pending: 0, approved: 0, rejected: 0, completed: 0, expired: 0, cancelled: 0 };
}

export async function fetchRecoveryRequests(status = '') {
  if (isLiveModeConfigured()) {
    const res = await api.get(`/admin/recovery-requests${status ? `?status=${encodeURIComponent(status)}` : ''}`);
    return res.data?.data ?? [];
  }
  return [];
}

export async function fetchPagedRecoveryRequests({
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
    const res = await api.get(`/admin/recovery-requests/paged?${params.toString()}`);
    return res.data?.data;
  }
  return { items: [], page: 0, size: 10, totalElements: 0, totalPages: 0 };
}

export async function fetchRecoveryRequestDetail(id) {
  if (isLiveModeConfigured()) {
    const res = await api.get(`/admin/recovery-requests/${id}`);
    return res.data?.data;
  }
  return null;
}

export async function approveRecoveryRequest(id) {
  if (isLiveModeConfigured()) {
    const res = await api.post(`/admin/recovery-requests/${id}/approve`);
    return res.data?.data;
  }
  throw new Error('Admin approval requires a connected Spring Boot backend.');
}

export async function rejectRecoveryRequest(id, reason) {
  if (isLiveModeConfigured()) {
    const res = await api.post(`/admin/recovery-requests/${id}/reject`, { reason });
    return res.data?.data;
  }
  throw new Error('Admin rejection requires a connected Spring Boot backend.');
}

export async function fetchAdminAuditLogs() {
  if (isLiveModeConfigured()) {
    const res = await api.get('/admin/audit-logs');
    return res.data?.data ?? [];
  }
  return [];
}

export async function fetchSecurityAuditLogs() {
  if (isLiveModeConfigured()) {
    const res = await api.get('/admin/security-audit-logs');
    return res.data?.data ?? [];
  }
  return [];
}

export async function fetchAdminUsers() {
  if (isLiveModeConfigured()) {
    const res = await api.get('/admin/users');
    return res.data?.data ?? [];
  }
  return [];
}

export function logoutSession() {
  try {
    sessionStorage.removeItem('ss_jwt_token');
  } catch {
    // Ignore
  }
}
