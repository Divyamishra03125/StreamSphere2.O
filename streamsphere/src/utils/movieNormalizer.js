import { toActorId } from '../data/actors';

export function normalizeMovieRecord(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const title = String(raw.title || raw.name || 'Untitled').trim();
  const releaseYear = Number(raw.releaseYear ?? raw.year) || null;
  const duration = Number(raw.duration ?? raw.runtime) || null;

  const rawGenres = raw.genres ?? raw.genre ?? [];
  const genres = Array.isArray(rawGenres)
    ? rawGenres.map((g) => (g === 'Sci-Fi' ? 'Science Fiction' : String(g).trim())).filter(Boolean)
    : String(rawGenres)
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean);

  const cast = Array.isArray(raw.cast) ? raw.cast.map((c) => String(c).trim()).filter(Boolean) : [];
  const castIds =
    Array.isArray(raw.castIds) && raw.castIds.length
      ? raw.castIds
      : cast.map((name) => toActorId(name));

  const posterUrl = raw.posterUrl || raw.image || null;
  const backdropUrl = raw.backdropUrl || null;
  const videoUrl = raw.videoUrl || raw.fullMovieUrl || raw.full_movie_url || raw.video || null;
  const trailerUrl = raw.trailerUrl || raw.trailer_url || null;
  const trailerEmbedUrl =
    raw.trailerEmbedUrl ||
    (trailerUrl && trailerUrl.includes('youtube.com/embed/') ? trailerUrl : null);

  const availability = videoUrl
    ? 'FULL_MOVIE'
    : trailerEmbedUrl || trailerUrl
      ? 'TRAILER_ONLY'
      : raw.legalWatchUrl
        ? 'EXTERNAL_VIEWING'
        : raw.availability || 'CATALOG_ONLY';

  const rawSynopsis = raw.overview || raw.description || raw.synopsis || '';
  const cleanedSynopsis = /^(synopsis metadata pending enrichment\.?|data not enriched|undefined|null|api response missing)$/i.test(
    String(rawSynopsis).trim()
  )
    ? ''
    : String(rawSynopsis).trim();

  return {
    id: raw.id,
    tmdbId: raw.tmdbId ?? null,
    imdbId: raw.imdbId ?? null,
    contentType: raw.contentType || 'MOVIE',
    title,
    originalTitle: raw.originalTitle || title,
    description: cleanedSynopsis,
    overview: cleanedSynopsis,
    releaseYear,
    releaseDate: raw.releaseDate || (releaseYear ? `${releaseYear}-01-01` : null),
    duration,
    language: raw.language || 'Hindi',
    availableLanguages:
      Array.isArray(raw.availableLanguages) && raw.availableLanguages.length
        ? raw.availableLanguages
        : [raw.language || 'Hindi'],
    genres,
    rating: raw.rating !== null && raw.rating !== undefined && raw.rating !== '' ? Number(raw.rating) : null,
    ratingSource: raw.ratingSource || (raw.rating ? 'Catalogue' : null),
    voteCount: raw.voteCount ?? null,
    posterUrl,
    backdropUrl,
    trailerUrl,
    trailerEmbedUrl,
    trailerSearchUrl:
      raw.trailerSearchUrl ||
      `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} ${releaseYear || ''} official trailer`)}`,
    videoUrl,
    fullMovieUrl: videoUrl,
    legalWatchUrl: raw.legalWatchUrl || null,
    legalWatchSearchUrl:
      raw.legalWatchSearchUrl ||
      `https://www.justwatch.com/in/search?q=${encodeURIComponent(title)}`,
    streamingProviders: Array.isArray(raw.streamingProviders) ? raw.streamingProviders : [],
    cast,
    castIds,
    director: raw.director || null,
    keywords: Array.isArray(raw.keywords) ? raw.keywords : [],
    moods: Array.isArray(raw.moods) ? raw.moods : [],
    ageRating: raw.ageRating || null,
    contentAdvisories: Array.isArray(raw.contentAdvisories) ? raw.contentAdvisories : [],
    subtitles: Array.isArray(raw.subtitles) ? raw.subtitles : [],
    videoQualities: Array.isArray(raw.videoQualities) ? raw.videoQualities : (raw.qualities || []),
    availability,
    licenseInformation: raw.licenseInformation || null,
    popularity: Number(raw.popularity) || 70,
  };
}

export function normalizeMovieCatalog(records = []) {
  const seenIds = new Set();
  const seenKeys = new Set();
  const normalized = [];

  for (const item of records) {
    const clean = normalizeMovieRecord(item);
    if (!clean) continue;
    const dedupeKey = `${clean.title.toLowerCase()}::${clean.language}::${clean.releaseYear || ''}`;
    if (seenIds.has(clean.id) || seenKeys.has(dedupeKey)) continue;
    seenIds.add(clean.id);
    seenKeys.add(dedupeKey);
    normalized.push(clean);
  }

  return normalized;
}
