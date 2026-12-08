import React, { createContext, useCallback, useContext } from 'react';
import toast from 'react-hot-toast';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { syncWatchProgress } from '../services/streamingService';

const HistoryContext = createContext(null);

export function HistoryProvider({ children }) {
  const [history, setHistory] = useLocalStorage('ss_watch_history_v3', []);

  const recordPlayback = useCallback(
    (movieId, positionSeconds, durationSeconds) => {
      if (!movieId || !Number.isFinite(positionSeconds) || positionSeconds < 1) return;
      const safeDuration = Number.isFinite(durationSeconds) && durationSeconds > 0 ? durationSeconds : 60;
      const completionPct = Math.min(100, Math.round((positionSeconds / safeDuration) * 100));

      setHistory((prev) => {
        const entry = {
          movieId,
          positionSeconds,
          durationSeconds: safeDuration,
          completionPct,
          completed: completionPct >= 92,
          lastWatchedAt: new Date().toISOString(),
        };
        const rest = prev.filter((item) => item.movieId !== movieId);
        return [entry, ...rest].slice(0, 50);
      });

      syncWatchProgress(movieId, positionSeconds, safeDuration);
    },
    [setHistory]
  );

  const getProgressForMovie = useCallback(
    (movieId) => history.find((item) => item.movieId === movieId) || null,
    [history]
  );

  const removeHistoryItem = useCallback(
    (movieId) => {
      setHistory((prev) => prev.filter((item) => item.movieId !== movieId));
      toast.success('Removed from viewing history');
    },
    [setHistory]
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    toast.success('Viewing history cleared');
  }, [setHistory]);

  return (
    <HistoryContext.Provider
      value={{
        history,
        recordPlayback,
        getProgressForMovie,
        removeHistoryItem,
        clearHistory,
      }}
    >
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistoryContext() {
  const ctx = useContext(HistoryContext);
  if (!ctx) throw new Error('useHistoryContext must be used inside HistoryProvider');
  return ctx;
}
