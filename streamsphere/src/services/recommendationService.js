import { api, isLiveModeConfigured } from './api';
import { computeGroundedExplanations } from '../utils/recommendationEngine';

export async function getExplainableRecommendations(movies, userContext) {
  if (isLiveModeConfigured()) {
    try {
      const res = await api.post('/recommendations/explain', userContext);
      return { items: res.data, source: 'live' };
    } catch {
      // Fall back to deterministic local computation
    }
  }
  return {
    items: computeGroundedExplanations(movies, userContext),
    source: 'local',
  };
}
