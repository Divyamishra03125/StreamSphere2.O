import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useAuth } from '../hooks/useAuth';
import { api, isLiveModeConfigured } from '../services/api';
import { normalizeMovieRecord } from '../utils/movieNormalizer';
import { normalizeSeriesRecord } from '../services/seriesService';

const WatchlistContext = createContext(null);

export function WatchlistProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [localWatchlistIds, setLocalWatchlistIds] = useLocalStorage('streamsphere_watchlist', [101, 102, 103]);
  const [remoteWatchlistIds, setRemoteWatchlistIds] = useState([]);
  const [remoteWatchlistItems, setRemoteWatchlistItems] = useState([]);

  const liveSynced = isLiveModeConfigured() && isAuthenticated;
  const watchlistIds = liveSynced ? remoteWatchlistIds : localWatchlistIds;

  useEffect(() => {
    if (!liveSynced) {
      setRemoteWatchlistIds([]);
      setRemoteWatchlistItems([]);
      return;
    }

    let active = true;
    api
      .get('/watchlist', { params: { page: 0, size: 100 } })
      .then((res) => {
        if (!active) return;
        const list = res.data?.data?.content || res.data?.content || [];
        const normalized = list.map((w) => {
          const base = {
            id: w.contentId,
            externalId: w.externalId,
            contentType: w.contentType || 'MOVIE',
            title: w.title,
            originalLanguage: w.originalLanguage,
            releaseYear: w.releaseYear,
            posterPath: w.posterPath,
            backdropPath: w.backdropPath,
            rating: w.rating,
            genres: w.genres || [],
          };
          return base.contentType === 'SERIES' ? normalizeSeriesRecord(base) : normalizeMovieRecord(base);
        });
        setRemoteWatchlistItems(normalized);
        setRemoteWatchlistIds(normalized.map((item) => item.id));
      })
      .catch(() => {
        // Leave empty if API unavailable
      });

    return () => {
      active = false;
    };
  }, [liveSynced, user?.id]);

  const isInWatchlist = useCallback(
    (movieId) => watchlistIds.some((id) => String(id) === String(movieId)),
    [watchlistIds]
  );

  const addToWatchlist = useCallback(
    async (movieId, movieTitle) => {
      if (isInWatchlist(movieId)) return;

      if (liveSynced) {
        setRemoteWatchlistIds((prev) => [...prev, movieId]);
        try {
          const res = await api.post(`/watchlist/${movieId}`);
          const w = res.data?.data;
          if (w) {
            const base = {
              id: w.contentId,
              externalId: w.externalId,
              contentType: w.contentType || 'MOVIE',
              title: w.title,
              originalLanguage: w.originalLanguage,
              releaseYear: w.releaseYear,
              posterPath: w.posterPath,
              backdropPath: w.backdropPath,
              rating: w.rating,
              genres: w.genres || [],
            };
            const item = base.contentType === 'SERIES' ? normalizeSeriesRecord(base) : normalizeMovieRecord(base);
            setRemoteWatchlistItems((prev) => [item, ...prev.filter((x) => String(x.id) !== String(movieId))]);
          }
          toast.success(movieTitle ? `Saved "${movieTitle}" to Watchlist` : 'Added to Watchlist');
        } catch {
          setRemoteWatchlistIds((prev) => prev.filter((id) => String(id) !== String(movieId)));
          toast.error('Could not save to Watchlist');
        }
        return;
      }

      setLocalWatchlistIds((prev) => [...prev, movieId]);
      toast.success(movieTitle ? `Saved "${movieTitle}" to Watchlist` : 'Added to Watchlist');
    },
    [isInWatchlist, liveSynced, setLocalWatchlistIds]
  );

  const removeFromWatchlist = useCallback(
    async (movieId, movieTitle) => {
      if (liveSynced) {
        const previousIds = remoteWatchlistIds;
        const previousItems = remoteWatchlistItems;
        setRemoteWatchlistIds((prev) => prev.filter((id) => String(id) !== String(movieId)));
        setRemoteWatchlistItems((prev) => prev.filter((item) => String(item.id) !== String(movieId)));
        try {
          await api.delete(`/watchlist/${movieId}`);
          toast.success(movieTitle ? `Removed "${movieTitle}" from Watchlist` : 'Removed from Watchlist');
        } catch {
          setRemoteWatchlistIds(previousIds);
          setRemoteWatchlistItems(previousItems);
          toast.error('Could not remove from Watchlist');
        }
        return;
      }

      setLocalWatchlistIds((prev) => prev.filter((id) => String(id) !== String(movieId)));
      toast.success(movieTitle ? `Removed "${movieTitle}" from Watchlist` : 'Removed from Watchlist');
    },
    [liveSynced, remoteWatchlistIds, remoteWatchlistItems, setLocalWatchlistIds]
  );

  const toggleWatchlist = useCallback(
    (movieOrId, title) => {
      const id = typeof movieOrId === 'object' ? movieOrId?.id : movieOrId;
      const resolvedTitle = typeof movieOrId === 'object' ? movieOrId?.title : title;
      if (!id) return;
      if (isInWatchlist(id)) {
        removeFromWatchlist(id, resolvedTitle);
      } else {
        addToWatchlist(id, resolvedTitle);
      }
    },
    [isInWatchlist, addToWatchlist, removeFromWatchlist]
  );

  const clearWatchlist = useCallback(async () => {
    if (liveSynced) {
      const toRemove = [...remoteWatchlistIds];
      setRemoteWatchlistIds([]);
      setRemoteWatchlistItems([]);
      await Promise.all(toRemove.map((id) => api.delete(`/watchlist/${id}`).catch(() => null)));
      toast.success('Watchlist cleared');
      return;
    }

    setLocalWatchlistIds([]);
    toast.success('Watchlist cleared');
  }, [liveSynced, remoteWatchlistIds, setLocalWatchlistIds]);

  return (
    <WatchlistContext.Provider
      value={{
        watchlistIds,
        remoteWatchlistItems,
        isInWatchlist,
        addToWatchlist,
        removeFromWatchlist,
        toggleWatchlist,
        clearWatchlist,
      }}
    >
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlistContext() {
  const ctx = useContext(WatchlistContext);
  if (!ctx) throw new Error('useWatchlistContext must be used inside WatchlistProvider');
  return ctx;
}
