import { describe, it, expect } from 'vitest';
import moviesRaw from '../src/data/movies.json';
import { getInitialLocalSeries } from '../src/services/seriesService';
import { normalizeMovieCatalog } from '../src/utils/movieNormalizer';
import {
  classifyVideoSource,
  isDirectHtml5Playable,
  SOURCE_TYPES,
  toYouTubeEmbedUrl,
} from '../src/utils/videoSourceValidator';
import {
  computeGroundedExplanations,
  filterMoviesByMood,
  runLocalAiCatalogueSearch,
} from '../src/utils/recommendationEngine';
import {
  fetchActorMovies,
  fetchActorSeries,
  fetchActorsDirectory,
  getPopularActors,
} from '../src/services/castService';
import {
  deduplicateCatalogueItems,
  resolveItemFromCatalogueOrCache,
  searchHybridCatalogue,
} from '../src/services/catalogueService';
import { cacheDynamicItems } from '../src/services/tmdbService';
import { toActorId } from '../src/data/actors';
import { verdictService } from '../src/services/verdictService';
import { searchActors } from '../src/utils/actorSearch';

const normalizedMovies = normalizeMovieCatalog(moviesRaw);
const normalizedSeries = getInitialLocalSeries();
const fullCatalogue = [...normalizedMovies, ...normalizedSeries];

describe('Video source validation & playback integrity', () => {
  it('distinguishes MP4, HLS, YouTube embed, search links, and unsafe URLs', () => {
    expect(classifyVideoSource('/media/playback-test.mp4')).toBe(SOURCE_TYPES.MP4);
    expect(classifyVideoSource('https://cdn.example.com/stream.m3u8')).toBe(SOURCE_TYPES.HLS);
    expect(classifyVideoSource('https://www.youtube.com/embed/xvszmNXdM4w')).toBe(SOURCE_TYPES.YOUTUBE_EMBED);
    expect(classifyVideoSource('https://www.youtube.com/results?search_query=test')).toBe(SOURCE_TYPES.YOUTUBE_SEARCH);
    expect(classifyVideoSource('javascript:alert(1)')).toBe(SOURCE_TYPES.MISSING);

    expect(isDirectHtml5Playable('/media/playback-test.mp4')).toBe(true);
    expect(isDirectHtml5Playable('https://www.youtube.com/embed/xvszmNXdM4w')).toBe(false);
    expect(toYouTubeEmbedUrl('https://www.youtube.com/watch?v=2LqzF5WauAw')).toBe(
      'https://www.youtube.com/embed/2LqzF5WauAw'
    );
  });
});

describe('Hybrid Catalogue Search & Deduplication', () => {
  it('preserves distinct cross-language movies of same title while deduplicating identical items', async () => {
    const merged = deduplicateCatalogueItems([
      { id: 1, title: 'Drishyam', language: 'Malayalam', releaseYear: 2013, contentType: 'MOVIE' },
      { id: 2, title: 'Drishyam', language: 'Hindi', releaseYear: 2015, contentType: 'MOVIE' },
      { id: 3, title: 'Drishyam', language: 'Hindi', releaseYear: 2015, contentType: 'MOVIE' },
    ]);
    expect(merged.length).toBe(2);

    const offlineSearch = await searchHybridCatalogue('Tere Naam', fullCatalogue, { includeRemote: false });
    expect(offlineSearch.mergedResults.some((m) => m.title === 'Tere Naam')).toBe(true);

    cacheDynamicItems([{ id: 'ext-demo-1', title: 'Dynamic Cached Title', language: 'Hindi', contentType: 'MOVIE' }]);
    const resolved = resolveItemFromCatalogueOrCache('ext-demo-1', fullCatalogue);
    expect(resolved?.title).toBe('Dynamic Cached Title');
  });
});

describe('Sphere Cast single-actor search & filmography', () => {
  it('resolves Salman Khan & Pankaj Tripathi partial queries and filters acting credits across movies & series', async () => {
    const actors = await fetchActorsDirectory(fullCatalogue);
    const salmanMatches = searchActors(actors, 'salman');
    expect(salmanMatches.some((a) => a.name === 'Salman Khan')).toBe(true);

    const salmanId = toActorId('Salman Khan');
    const salmanMovies = await fetchActorMovies(normalizedMovies, salmanId);
    expect(salmanMovies.some((m) => m.title === 'Bajrangi Bhaijaan')).toBe(true);
    expect(salmanMovies.some((m) => m.title === 'Tere Naam')).toBe(true);

    const pankajId = toActorId('Pankaj Tripathi');
    const pankajSeries = await fetchActorSeries(normalizedSeries, pankajId);
    expect(pankajSeries.some((s) => s.title === 'Mirzapur')).toBe(true);

    const popular = getPopularActors(actors);
    expect(popular.length).toBeGreaterThan(0);
  });
});

describe('Sphere Verdict spoiler-free service', () => {
  it('returns editorial and demo verdicts cleanly for both movies and web series', async () => {
    const drishyam2 = await verdictService.generateVerdict(102, fullCatalogue);
    expect(drishyam2.spoilerFree).toBe(true);
    expect(drishyam2.sourceType).toBe('EDITORIAL');
    expect(drishyam2.strengths.length).toBeGreaterThan(0);

    const mirzapurVerdict = await verdictService.generateVerdict('series-002', fullCatalogue);
    expect(mirzapurVerdict.contentType).toBe('SERIES');
    expect(mirzapurVerdict.spoilerFree).toBe(true);
    expect(mirzapurVerdict.episodePacing).toBeTruthy();
  });
});

describe('Sphere AI across movies & web series + Mood & Grounded explanations', () => {
  it('handles movie, web series, and actor queries accurately without remake references', () => {
    const crimeSeries = runLocalAiCatalogueSearch('Suggest a Hindi crime web series.', fullCatalogue);
    expect(crimeSeries.recommendations.length).toBeGreaterThan(0);
    expect(crimeSeries.recommendations.every((r) => r.movie.contentType === 'SERIES')).toBe(true);

    const actorSeries = runLocalAiCatalogueSearch('Show web series featuring Pankaj Tripathi.', fullCatalogue);
    expect(actorSeries.recommendations.some((r) => r.movie.title === 'Mirzapur')).toBe(true);

    const moodList = filterMoviesByMood(normalizedMovies, 'Suspenseful');
    expect(moodList.length).toBeGreaterThan(5);

    const grounded = computeGroundedExplanations(normalizedMovies, {
      likes: [101, 200],
      preferredLanguages: ['Hindi'],
      preferredGenres: ['Thriller'],
    });
    expect(grounded.length).toBeGreaterThan(0);
  });
});
