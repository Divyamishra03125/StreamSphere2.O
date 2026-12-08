import { api, isLiveModeConfigured } from './api';
import { runLocalAiCatalogueSearch } from '../utils/recommendationEngine';

const DEMO_GREETING_RE = /^(hi+|hello+|hey+|namaste|hola|good\s*(morning|afternoon|evening)|hlo|hai)(\s+sphere(\s+ai)?)?[!.?]*$/i;
const DEMO_SMALL_TALK_RE = /(how are you|how r u|what'?s up|who are you|what are you|kaise ho|kya haal hai)/i;
const DEMO_THANKS_RE = /^(thanks|thank you|thx|shukriya|dhanyawad|bye|goodbye)[!.?]*$/i;

function mapBackendItemToCard(rec, catalogue = []) {
  const match = catalogue.find((m) => String(m.id) === String(rec.contentId));
  return {
    movie: match || {
      id: rec.contentId,
      contentType: rec.contentType || 'MOVIE',
      title: rec.title,
      language: rec.originalLanguage,
      releaseYear: rec.releaseYear,
      rating: rec.rating,
      posterUrl: rec.posterPath,
      backdropUrl: rec.backdropPath,
      genres: rec.genres || [],
      playable: Boolean(rec.playableLocally),
    },
    explanation: rec.reason || 'Recommended from the verified StreamSphere catalogue.',
    score: rec.matchScore,
  };
}

export async function querySphereAI(promptText, catalogue, options = {}) {
  const trimmed = String(promptText || '').trim();

  if (isLiveModeConfigured()) {
    try {
      const response = await api.post('/ai/chat', {
        query: trimmed,
        limit: options.limit || 8,
        sessionToken: options.sessionToken || null,
        language: options.language || null,
        preferredType: options.preferredType || null,
      });
      const payload = response.data?.data || response.data;
      if (payload) {
        const recs = (payload.recommendations || []).map((rec) =>
          mapBackendItemToCard(rec, catalogue)
        );
        return {
          text: payload.summary || payload.intro || 'Here are my suggestions:',
          recommendations: recs,
          suggestedActions: payload.suggestedActions || [],
          engine: payload.aiPowered ? 'live-ai-backend' : 'smart-catalogue-engine',
          intent: payload.intent || 'MOVIE_RECOMMENDATION',
          sessionToken: payload.sessionToken || options.sessionToken || null,
          aiPowered: Boolean(payload.aiPowered),
          fallbackUsed: Boolean(payload.fallbackUsed),
        };
      }
    } catch {
      // Fallback gracefully to local catalogue search if backend unavailable
    }
  }

  // Handle conversational greetings/small-talk locally in Demo Mode cleanly
  if (DEMO_GREETING_RE.test(trimmed)) {
    return {
      text: 'Hi! I am Sphere AI, your StreamSphere movie and web series discovery assistant. Ask me for recommendations by mood, genre, actor, language, runtime, or ask for a spoiler-free verdict!',
      recommendations: [],
      suggestedActions: [],
      engine: 'demo-search',
      intent: 'GREETING',
      sessionToken: options.sessionToken || null,
    };
  }
  if (DEMO_SMALL_TALK_RE.test(trimmed)) {
    return {
      text: "I'm doing great and ready to help you pick something awesome to watch! What kind of movie or web series are you in the mood for?",
      recommendations: [],
      suggestedActions: [],
      engine: 'demo-search',
      intent: 'SMALL_TALK',
      sessionToken: options.sessionToken || null,
    };
  }
  if (DEMO_THANKS_RE.test(trimmed)) {
    return {
      text: "You're welcome! Come back anytime you need movie or web series ideas.",
      recommendations: [],
      suggestedActions: [],
      engine: 'demo-search',
      intent: 'THANKS',
      sessionToken: options.sessionToken || null,
    };
  }

  const localRes = runLocalAiCatalogueSearch(trimmed, catalogue, options);
  return {
    text: localRes.intro || 'Here are my suggestions:',
    recommendations: localRes.recommendations || [],
    suggestedActions: localRes.suggestedActions || [],
    engine: 'demo-search',
    intent: 'MOVIE_RECOMMENDATION',
    sessionToken: options.sessionToken || null,
  };
}

export async function fetchAiConversations() {
  if (!isLiveModeConfigured()) return [];
  const res = await api.get('/ai/conversations');
  return res.data?.data || res.data || [];
}

export async function fetchAiConversation(sessionToken, catalogue = []) {
  const res = await api.get(`/ai/conversations/${encodeURIComponent(sessionToken)}`);
  const conv = res.data?.data || res.data;
  if (!conv) return null;
  return {
    ...conv,
    messages: (conv.messages || []).map((m) => ({
      id: `db-${m.id}`,
      role: m.role === 'USER' ? 'user' : 'assistant',
      text: m.content,
      intent: m.intent,
      engine: m.aiPowered ? 'live-ai-backend' : 'smart-catalogue-engine',
      recommendations: (m.recommendations || []).map((rec) => mapBackendItemToCard(rec, catalogue)),
      createdAt: m.createdAt,
    })),
  };
}

export async function deleteAiConversation(sessionToken) {
  await api.delete(`/ai/conversations/${encodeURIComponent(sessionToken)}`);
}
