import { describe, it, expect } from 'vitest';
import moviesRaw from '../src/data/movies.json';
import seriesRaw from '../src/data/webSeries.json';
import actorsRaw from '../src/data/actors.json';
import seasonsRaw from '../src/data/seasons.json';
import episodesRaw from '../src/data/episodes.json';
import { getInitialLocalSeries, fetchSeriesSeasons } from '../src/services/seriesService';
import { normalizeMovieCatalog, normalizeMovieRecord } from '../src/utils/movieNormalizer';

describe('StreamSphere permanent Movies, Web Series, Actors, Seasons & Episodes catalogues', () => {
  it('loads 1,200 verified unique movies with accurate schema and named Bollywood hits', () => {
    const normalized = normalizeMovieCatalog(moviesRaw);
    expect(normalized.length).toBeGreaterThanOrEqual(1200);

    const uniqueKeys = new Set(
      normalized.map((m) => `${m.title.toLowerCase()}::${m.language}::${m.releaseYear || ''}`)
    );
    expect(uniqueKeys.size).toBe(normalized.length);
    expect(normalized.every((m) => m.contentType === 'MOVIE')).toBe(true);

    const titlesLower = new Set(normalized.map((m) => m.title.toLowerCase()));
    for (const required of ['sholay', '3 idiots', 'bajrangi bhaijaan', 'sultan', 'dabangg', 'kick', 'tere naam', 'drishyam', 'pathaan']) {
      expect(titlesLower.has(required)).toBe(true);
    }
  });

  it('normalizes legacy field names without deleting valid metadata', () => {
    const legacy = normalizeMovieRecord({
      id: 9999,
      title: 'Legacy Film',
      year: 2015,
      image: 'https://example.com/poster.jpg',
      video: 'https://example.com/movie.mp4',
      genre: 'Drama, Mystery',
      language: 'Hindi',
      rating: 8.1,
    });

    expect(legacy.releaseYear).toBe(2015);
    expect(legacy.posterUrl).toBe('https://example.com/poster.jpg');
    expect(legacy.videoUrl).toBe('https://example.com/movie.mp4');
    expect(legacy.genres).toEqual(['Drama', 'Mystery']);
    expect(legacy.availability).toBe('FULL_MOVIE');
    expect(legacy.contentType).toBe('MOVIE');
  });

  it('validates >=430 real web series, accurate languages, actors directory, seasons, and episodes', async () => {
    const normalizedSeries = getInitialLocalSeries();
    expect(normalizedSeries.length).toBeGreaterThanOrEqual(430);
    expect(seriesRaw.every((s) => s.contentType === 'SERIES')).toBe(true);

    const dark = normalizedSeries.find((s) => s.title === 'Dark');
    const moneyHeist = normalizedSeries.find((s) => s.title.includes('Money Heist'));
    const squidGame = normalizedSeries.find((s) => s.title === 'Squid Game');
    expect(dark?.language).toBe('German');
    expect(moneyHeist?.language).toBe('Spanish');
    expect(squidGame?.language).toBe('Korean');

    const panchayatSeasons = await fetchSeriesSeasons('series-001');
    expect(panchayatSeasons.length).toBeGreaterThanOrEqual(3);
    expect(panchayatSeasons[0].episodes.length).toBeGreaterThan(0);

    expect(Array.isArray(actorsRaw)).toBe(true);
    expect(actorsRaw.length).toBeGreaterThan(1000);
    expect(Object.keys(seasonsRaw).length).toBeGreaterThan(20);
    expect(Object.keys(episodesRaw).length).toBeGreaterThan(50);
  });
});
