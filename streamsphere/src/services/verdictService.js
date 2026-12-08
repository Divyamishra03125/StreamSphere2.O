import { api, isLiveModeConfigured } from './api';
import { SAMPLE_VERDICTS } from '../data/sampleVerdicts';

const VERDICT_CACHE = new Map();

function buildDemoVerdictFromMetadata(item) {
  const genres = item.genres || [];
  const isSeries = item.contentType === 'SERIES';
  const isThriller = genres.some((g) => ['Thriller', 'Mystery', 'Crime', 'Horror'].includes(g));
  const isComedy = genres.includes('Comedy');
  const isDrama = genres.includes('Drama');
  const isAction = genres.includes('Action');

  const storytelling = isThriller
    ? `Layered ${genres[0]?.toLowerCase() || 'suspense'} ${isSeries ? 'episodic narrative' : 'story'}`
    : isComedy
      ? `Character-led comedic ${isSeries ? 'series' : 'storytelling'}`
      : isAction
        ? 'Momentum-driven action drama'
        : `${genres.join(' & ') || 'Feature'} storytelling`;

  const pacing = isSeries
    ? 'Episodic multi-arc pacing'
    : item.duration && item.duration > 165
      ? 'Expansive multi-act buildup'
      : item.duration && item.duration <= 115
        ? 'Compact and brisk'
        : 'Steady';

  const atmosphere = isThriller
    ? 'Tense and suspenseful'
    : isComedy
      ? 'Light and engaging'
      : isDrama
        ? 'Grounded and emotional'
        : 'Engaging';

  const suitableFor = [];
  if (isThriller) suitableFor.push('Mystery and suspense enthusiasts');
  if (isComedy) suitableFor.push('Viewers looking for light entertainment');
  if (isDrama) suitableFor.push('Fans of character-driven dramas');
  if (isAction) suitableFor.push('Action enthusiasts');
  if (suitableFor.length === 0) suitableFor.push(`${item.language} ${isSeries ? 'series' : 'cinema'} fans`);

  const base = {
    movieId: item.id,
    contentType: item.contentType || 'MOVIE',
    storytelling,
    pacing,
    atmosphere,
    storyComplexity: isThriller ? 'High' : isDrama ? 'Moderate' : 'Low',
    suspenseLevel: isThriller ? 'High' : isAction ? 'Moderate' : 'Low',
    emotionalTone: isDrama ? 'Emotional' : isComedy ? 'Upbeat' : 'Measured',
    suitableFor,
    strengths: [
      `${item.language} ${genres.slice(0, 2).join(' / ') || 'cinema'} framing`,
      item.director ? `Directed / created by ${item.director}` : 'Focused ensemble cast',
    ],
    limitations: ['Generated from catalogue metadata rather than full editorial critique'],
    finalVerdict: `A ${item.language} ${genres[0]?.toLowerCase() || 'feature'} ${isSeries ? 'series' : 'film'} best suited for ${suitableFor[0].toLowerCase()}.`,
    sourceType: 'DEMO',
    spoilerFree: true,
  };

  if (isSeries) {
    base.narrativeConsistency = 'Structured across seasonal arcs';
    base.episodePacing = 'Standard episodic pacing';
    base.viewingCommitment = item.totalSeasons
      ? `${item.totalSeasons} ${item.totalSeasons === 1 ? 'season' : 'seasons'}`
      : 'Multi-episode format';
    base.seriesStatus = item.status || 'Not available';
  }

  return base;
}

export async function fetchPopularVerdicts(limit = 18) {
  if (!isLiveModeConfigured()) return [];
  try {
    const res = await api.get('/verdicts/popular', { params: { limit } });
    const list = res.data?.data || res.data || [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function getPopularVerdictIds() {
  return Object.keys(SAMPLE_VERDICTS).map((k) => (Number.isNaN(Number(k)) ? k : Number(k)));
}

export function getAvailableVerdict(item) {
  if (!item) return null;
  if (SAMPLE_VERDICTS[item.id]) return SAMPLE_VERDICTS[item.id];
  if (VERDICT_CACHE.has(item.id)) return VERDICT_CACHE.get(item.id);
  return null;
}

export const verdictService = {
  async getVerdict(item) {
    if (!item) return null;
    if (isLiveModeConfigured()) {
      try {
        const res = await api.get(`/verdicts/${item.id}`);
        const payload = res.data?.data || res.data;
        if (payload) {
          VERDICT_CACHE.set(item.id, payload);
          return payload;
        }
      } catch {
        // Fallback
      }
    }
    return SAMPLE_VERDICTS[item.id] || VERDICT_CACHE.get(item.id) || null;
  },

  async generateVerdict(itemOrId, catalogue = []) {
    const item =
      typeof itemOrId === 'object'
        ? itemOrId
        : catalogue.find((m) => String(m.id) === String(itemOrId));

    if (!item) {
      throw new Error('Title not found for verdict generation.');
    }

    if (isLiveModeConfigured()) {
      try {
        const res = await api.post(`/verdicts/${item.id}/generate`);
        const payload = res.data?.data || res.data;
        if (payload) {
          VERDICT_CACHE.set(item.id, payload);
          return payload;
        }
      } catch {
        // Fallback
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 350));
    const result = SAMPLE_VERDICTS[item.id] || buildDemoVerdictFromMetadata(item);
    VERDICT_CACHE.set(item.id, result);
    return result;
  },
};
