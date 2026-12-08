import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  createMovieAdmin,
  deleteMovieAdmin,
  enrichMoviePoster,
  fetchAllMovies,
  getInitialLocalMovies,
  updateMovieAdmin,
} from '../services/movieService';
import { fetchAllSeries, getInitialLocalSeries } from '../services/seriesService';
import { normalizeMovieCatalog } from '../utils/movieNormalizer';
import { useLocalStorage } from '../hooks/useLocalStorage';

const MovieContext = createContext(null);

export function MovieProvider({ children }) {
  const [customMovies, setCustomMovies] = useLocalStorage('ss_custom_movies_v3', []);
  const [movies, setMovies] = useState(() =>
    normalizeMovieCatalog([...customMovies, ...getInitialLocalMovies()]).filter(
      (item) => (item.contentType || 'MOVIE') === 'MOVIE'
    )
  );
  const [series, setSeries] = useState(() => getInitialLocalSeries());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [dataSource, setDataSource] = useState('catalogue');

  const loadMovies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [moviesRes, seriesList] = await Promise.all([fetchAllMovies(), fetchAllSeries()]);
      const onlyMovies = normalizeMovieCatalog([...customMovies, ...moviesRes.movies]).filter(
        (item) => (item.contentType || 'MOVIE') === 'MOVIE'
      );
      setMovies(onlyMovies);
      setSeries(Array.isArray(seriesList) ? seriesList : getInitialLocalSeries());
      setDataSource(moviesRes.source);
    } catch (err) {
      setError(err?.message || 'Unable to load catalogue');
    } finally {
      setLoading(false);
    }
  }, [customMovies]);

  useEffect(() => {
    loadMovies();
  }, [loadMovies]);

  const enrichMovie = useCallback(async (movie) => {
    const patch = await enrichMoviePoster(movie);
    if (!patch) return movie;
    setMovies((prev) => prev.map((m) => (m.id === movie.id ? { ...m, ...patch } : m)));
    return { ...movie, ...patch };
  }, []);

  const enrichSeries = useCallback(async (seriesItem) => {
    const patch = await enrichMoviePoster(seriesItem);
    if (!patch) return seriesItem;
    setSeries((prev) => prev.map((s) => (s.id === seriesItem.id ? { ...s, ...patch } : s)));
    return { ...seriesItem, ...patch };
  }, []);

  const allContent = useMemo(() => [...movies, ...series], [movies, series]);

  const addMovie = useCallback(async (payload) => {
    const created = await createMovieAdmin(payload);
    setCustomMovies((prev) => [created, ...prev]);
    setMovies((prev) => normalizeMovieCatalog([created, ...prev]));
    toast.success(`Added "${created.title}" to catalogue`);
    return created;
  }, [setCustomMovies]);

  const editMovie = useCallback(async (id, updates) => {
    const updated = await updateMovieAdmin(id, updates);
    setCustomMovies((prev) =>
      prev.some((m) => String(m.id) === String(id))
        ? prev.map((m) => (String(m.id) === String(id) ? { ...m, ...updated } : m))
        : prev
    );
    setMovies((prev) =>
      prev.map((m) => (String(m.id) === String(id) ? { ...m, ...updated } : m))
    );
    toast.success(`Updated "${updated.title}"`);
    return updated;
  }, [setCustomMovies]);

  const removeMovie = useCallback(async (id) => {
    await deleteMovieAdmin(id);
    setCustomMovies((prev) => prev.filter((m) => String(m.id) !== String(id)));
    setMovies((prev) => prev.filter((m) => String(m.id) !== String(id)));
    toast.success('Movie removed from catalogue');
  }, [setCustomMovies]);

  const bulkImportMovies = useCallback((records) => {
    const existingKeys = new Set(movies.map((m) => `${m.title.toLowerCase()}::${m.releaseYear || ''}`));
    const cleaned = normalizeMovieCatalog(records);
    const fresh = [];
    let skipped = 0;

    for (const item of cleaned) {
      const key = `${item.title.toLowerCase()}::${item.releaseYear || ''}`;
      if (existingKeys.has(key)) {
        skipped += 1;
      } else {
        existingKeys.add(key);
        fresh.push({ ...item, id: item.id || Date.now() + fresh.length });
      }
    }

    if (fresh.length > 0) {
      setCustomMovies((prev) => [...fresh, ...prev]);
      setMovies((prev) => normalizeMovieCatalog([...fresh, ...prev]));
    }
    toast.success(`Import completed: ${fresh.length} added, ${skipped} duplicates skipped`);
    return { added: fresh.length, skipped };
  }, [movies, setCustomMovies]);

  return (
    <MovieContext.Provider
      value={{
        movies,
        series,
        allContent,
        loading,
        error,
        dataSource,
        reloadMovies: loadMovies,
        enrichMovie,
        enrichSeries,
        addMovie,
        editMovie,
        removeMovie,
        bulkImportMovies,
      }}
    >
      {children}
    </MovieContext.Provider>
  );
}

export function useMovieContext() {
  const ctx = useContext(MovieContext);
  if (!ctx) throw new Error('useMovieContext must be used inside MovieProvider');
  return ctx;
}
