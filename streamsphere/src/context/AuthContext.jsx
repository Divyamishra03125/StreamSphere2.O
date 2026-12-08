import React, { createContext, useCallback, useContext } from 'react';
import toast from 'react-hot-toast';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { isLiveModeConfigured } from '../services/api';
import {
  adminLoginRequest,
  loginRequest,
  logoutSession,
  registerRequest,
} from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useLocalStorage('ss_user_v3', null);
  const [preferences, setPreferences] = useLocalStorage('ss_user_prefs_v3', {
    preferredLanguages: ['Hindi', 'English'],
    preferredGenres: ['Thriller', 'Comedy', 'Drama'],
    preferredMoods: ['Weekend Chill', 'Suspenseful'],
    preferredProviders: [],
  });
  const [likes, setLikes] = useLocalStorage('ss_likes_v3', [101, 200]);
  const [dislikes, setDislikes] = useLocalStorage('ss_dislikes_v3', []);
  const [hiddenIds, setHiddenIds] = useLocalStorage('ss_hidden_v3', []);
  const [aiHistory, setAiHistory] = useLocalStorage('ss_ai_history_v3', []);
  const [recentSearches, setRecentSearches] = useLocalStorage('ss_recent_searches_v3', []);

  const login = useCallback(async ({ email, password }) => {
    const profile = await loginRequest({ email, password });
    setUser(profile);
    toast.success(`Welcome back, ${profile.name}`);
    return profile;
  }, [setUser]);

  const adminLogin = useCallback(async ({ email, password }) => {
    const profile = await adminLoginRequest({ email, password });
    setUser(profile);
    toast.success(`Signed in to Admin Studio as ${profile.name}`);
    return profile;
  }, [setUser]);

  const register = useCallback(async ({ name, email, password, securityQuestions }) => {
    const result = await registerRequest({ name, email, password, securityQuestions });
    const profile = result?.user || result;
    setUser(profile);
    toast.success(`Account created for ${profile.name}`);
    return { profile };
  }, [setUser]);

  const logout = useCallback(() => {
    logoutSession();
    setUser(null);
    toast.success('Signed out');
  }, [setUser]);

  const markSecurityQuestionsConfigured = useCallback((updatedProfile) => {
    setUser((prev) => {
      if (!prev) return updatedProfile || prev;
      return {
        ...prev,
        ...(updatedProfile || {}),
        securityQuestionsConfigured: true,
      };
    });
  }, [setUser]);

  const updateProfile = useCallback((patch) => {
    setUser((prev) => (prev ? { ...prev, ...patch } : prev));
    toast.success('Profile updated');
  }, [setUser]);

  const updatePreferences = useCallback((patch) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  }, [setPreferences]);

  const toggleLike = useCallback((id) => {
    setDislikes((prev) => prev.filter((x) => x !== id));
    setLikes((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, [setLikes, setDislikes]);

  const dislikeMovie = useCallback((id) => {
    setLikes((prev) => prev.filter((x) => x !== id));
    setDislikes((prev) => (prev.includes(id) ? prev : [...prev, id]));
    toast('We will show fewer titles like this');
  }, [setLikes, setDislikes]);

  const hideMovie = useCallback((id) => {
    setHiddenIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
    toast('Removed from your recommendations');
  }, [setHiddenIds]);

  const resetPersonalization = useCallback(() => {
    setLikes([]);
    setDislikes([]);
    setHiddenIds([]);
    setAiHistory([]);
    toast.success('Personalization history reset');
  }, [setLikes, setDislikes, setHiddenIds, setAiHistory]);

  const addSearchTerm = useCallback((term) => {
    const clean = String(term || '').trim();
    if (!clean) return;
    setRecentSearches((prev) => [clean, ...prev.filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 8));
  }, [setRecentSearches]);

  const clearRecentSearches = useCallback(() => {
    setRecentSearches([]);
  }, [setRecentSearches]);

  const isAdmin = isLiveModeConfigured()
    ? user?.role === 'ADMIN'
    : user?.role === 'ADMIN' || Boolean(user?.isDemoProfile);

  const value = {
    user,
    isAuthenticated: Boolean(user),
    isAdmin,
    preferences,
    likes,
    dislikes,
    hiddenIds,
    aiHistory,
    recentSearches,
    login,
    adminLogin,
    register,
    logout,
    markSecurityQuestionsConfigured,
    updateProfile,
    updatePreferences,
    toggleLike,
    dislikeMovie,
    hideMovie,
    resetPersonalization,
    setAiHistory,
    addSearchTerm,
    clearRecentSearches,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used inside AuthProvider');
  return ctx;
}
