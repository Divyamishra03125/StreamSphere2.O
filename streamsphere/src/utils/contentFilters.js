import { MOODS } from '../data/moods';

export function filterCatalogueItems(
  items = [],
  {
    query = '',
    language = 'All',
    genre = 'All',
    mood = 'All',
    yearRange = 'All',
    runtime = 'All',
    minRating = '0',
    availability = 'All',
    status = 'All',
    familyOnly = false,
  } = {}
) {
  const q = String(query || '').trim().toLowerCase();
  const minR = Number(minRating) || 0;
  const moodObj = mood !== 'All' ? MOODS.find((m) => m.id === mood) : null;

  return items.filter((item) => {
    if (language !== 'All' && item.language !== language) return false;
    if (genre !== 'All' && !(item.genres || []).includes(genre)) return false;
    if (availability !== 'All' && item.availability !== availability) return false;
    if (status !== 'All' && item.status !== status) return false;
    if (minR > 0 && (item.rating === null || item.rating === undefined || item.rating < minR)) {
      return false;
    }
    if (familyOnly && !(item.ageRating === 'U' || (item.genres || []).includes('Family'))) {
      return false;
    }

    if (moodObj) {
      const hasMood = (item.moods || []).includes(moodObj.id);
      const hasGenre = (item.genres || []).some((g) => moodObj.genres.includes(g));
      if (!hasMood && !hasGenre) return false;
    }

    if (yearRange === '2020+' && (item.releaseYear || 0) < 2020) return false;
    if (yearRange === '2010-2019' && ((item.releaseYear || 0) < 2010 || (item.releaseYear || 0) > 2019)) {
      return false;
    }
    if (yearRange === '2000-2009' && ((item.releaseYear || 0) < 2000 || (item.releaseYear || 0) > 2009)) {
      return false;
    }
    if (yearRange === 'classic' && (item.releaseYear || 2025) >= 2000) return false;

    if (runtime === 'short' && (!item.duration || item.duration >= 90)) return false;
    if (runtime === 'medium' && (!item.duration || item.duration < 90 || item.duration > 150)) return false;
    if (runtime === 'long' && (!item.duration || item.duration <= 150)) return false;

    if (q) {
      const hay = `${item.title} ${item.originalTitle || ''} ${item.language} ${(item.genres || []).join(' ')} ${item.director || ''} ${(item.cast || []).join(' ')} ${(item.keywords || []).join(' ')} ${item.releaseYear || ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });
}

export function sortCatalogueItems(items = [], sortBy = 'relevance') {
  const copy = [...items];
  copy.sort((a, b) => {
    if (sortBy === 'latest' || sortBy === 'newest') return (b.releaseYear || 0) - (a.releaseYear || 0);
    if (sortBy === 'oldest') return (a.releaseYear || 9999) - (b.releaseYear || 9999);
    if (sortBy === 'rating') return (b.rating || 0) - (a.rating || 0);
    if (sortBy === 'alphabetical' || sortBy === 'title') return a.title.localeCompare(b.title);
    if (sortBy === 'shortest' || sortBy === 'runtime') return (a.duration || 999) - (b.duration || 999);
    if (sortBy === 'longest') return (b.duration || 0) - (a.duration || 0);
    if (sortBy === 'seasons') return (b.totalSeasons || 0) - (a.totalSeasons || 0);

    const mediaA = a.videoUrl ? 3 : a.posterUrl ? 2 : a.trailerUrl ? 1 : 0;
    const mediaB = b.videoUrl ? 3 : b.posterUrl ? 2 : b.trailerUrl ? 1 : 0;
    return mediaB - mediaA || (b.popularity || 0) - (a.popularity || 0);
  });
  return copy;
}
