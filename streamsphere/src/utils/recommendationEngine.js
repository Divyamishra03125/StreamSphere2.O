import { LANGUAGES } from '../data/genres';
import { MOODS } from '../data/moods';
import { toActorId } from '../data/actors';

/**
 * Deterministic Sphere AI query engine (English, Hindi, Hinglish).
 * Supports both Movies and Web Series with cast, verdict, similarity, and grounded explanations.
 */
export function runLocalAiCatalogueSearch(query, catalogue = [], options = {}) {
  const raw = String(query || '').trim();
  const q = raw.toLowerCase();
  const contentTypeFilter = options.contentTypeFilter || 'ALL';

  let scopedCatalogue = Array.isArray(catalogue) ? catalogue : [];
  const wantsSeriesInQuery = /\b(web series|series|shows|show|binge|season|seasons)\b/i.test(q);
  const wantsMovieInQuery = /\b(movie|movies|film|films|cinema)\b/i.test(q) && !wantsSeriesInQuery;

  const effectiveType =
    contentTypeFilter !== 'ALL'
      ? contentTypeFilter
      : wantsSeriesInQuery
        ? 'SERIES'
        : wantsMovieInQuery
          ? 'MOVIE'
          : 'ALL';

  if (effectiveType !== 'ALL') {
    scopedCatalogue = scopedCatalogue.filter((item) => (item.contentType || 'MOVIE') === effectiveType);
  }

  // 1. Check for actor queries (single or multiple actors, e.g. "Pankaj Tripathi" or "Shah Rukh Khan")
  const allActors = new Set();
  catalogue.forEach((m) => (m.cast || []).forEach((c) => allActors.add(c)));
  const mentionedActors = [...allActors].filter((name) => q.includes(name.toLowerCase()));

  if (mentionedActors.length >= 1 && /(featuring|starring|with|actor|star|cast|of|shows|movies|series)/i.test(q)) {
    const primaryActor = mentionedActors[0];
    const primaryActorId = toActorId(primaryActor);
    const matching = scopedCatalogue
      .filter((item) => {
        const hasPrimary = (item.castIds || []).includes(primaryActorId) ||
          (item.cast || []).some((c) => c.toLowerCase() === primaryActor.toLowerCase());
        if (!hasPrimary) return false;
        if (mentionedActors.length >= 2) {
          const secondId = toActorId(mentionedActors[1]);
          return (item.castIds || []).includes(secondId) ||
            (item.cast || []).some((c) => c.toLowerCase() === mentionedActors[1].toLowerCase());
        }
        return true;
      })
      .sort((a, b) => (b.rating || 0) - (a.rating || 0));

    return {
      intro: matching.length
        ? `Found ${matching.length} ${effectiveType === 'SERIES' ? 'web series' : effectiveType === 'MOVIE' ? 'movies' : 'titles'} featuring ${primaryActor}.`
        : `No matching ${effectiveType === 'SERIES' ? 'web series' : 'titles'} found featuring ${primaryActor} in the current catalogue.`,
      recommendations: matching.slice(0, 8).map((m) => ({
        movie: m,
        score: 96,
        explanation: `Features ${primaryActor} (${m.contentType === 'SERIES' ? 'Web Series' : 'Movie'}, ${m.releaseYear || '—'}).`,
      })),
      suggestedActions: [
        { label: `Open ${primaryActor} in Sphere Cast`, to: `/sphere-cast/actor/${primaryActorId}` },
      ],
      engine: 'catalogue-search-demo',
    };
  }

  // 2. Check for "worth watching" / verdict intent
  if (/(worth watching|verdict|spoiler|review|should i watch)/i.test(q)) {
    const matchedItem = scopedCatalogue.find((m) => q.includes(m.title.toLowerCase())) ||
      catalogue.find((m) => q.includes(m.title.toLowerCase()));
    if (matchedItem) {
      return {
        intro: `You can inspect the spoiler-free Sphere Verdict for "${matchedItem.title}" before deciding.`,
        recommendations: [
          {
            movie: matchedItem,
            score: 94,
            explanation: `Open spoiler-free storytelling, pacing, and suitability insights for ${matchedItem.title}.`,
          },
        ],
        suggestedActions: [
          { label: `Open Sphere Verdict for ${matchedItem.title}`, to: `/sphere-verdict/${matchedItem.id}` },
        ],
        engine: 'catalogue-search-demo',
      };
    }
  }

  // 3. Check for "similar to <Title>" across movies & web series
  const similarTarget = scopedCatalogue.find((m) =>
    new RegExp(`similar to\\s+.*${m.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'i').test(q)
  );

  // 4. General natural-language discovery (language, genre, mood, runtime, similar-to)
  let maxDuration = null;
  if (/(under 90|90 min|1\.5 hour|dedh ghante)/i.test(q)) {
    maxDuration = 90;
  } else if (/(under two hours|less than 2 hours|within 2 hours|do ghante|2 ghante|short)/i.test(q)) {
    maxDuration = 120;
  } else {
    const match = q.match(/(?:under|within|less than|kam)\s*(\d+)\s*(?:min|minute|minutes)?/);
    if (match) maxDuration = Number(match[1]);
  }

  let targetLang = null;
  for (const lang of LANGUAGES) {
    if (q.includes(lang.toLowerCase())) {
      targetLang = lang;
      break;
    }
  }
  if (!targetLang && /(bollywood|hindi|hinglish|koi|achhi|batao|chahiye|mast)/i.test(q)) {
    targetLang = 'Hindi';
  }

  const genreHints = [];
  const genreLexicon = {
    Action: ['action', 'fight', 'spy', 'war', 'heist'],
    Comedy: ['comedy', 'funny', 'hasne', 'mazedaar', 'fun', 'light'],
    Romance: ['romance', 'romantic', 'love', 'pyar', 'date'],
    Horror: ['horror', 'scary', 'darawni', 'bhoot', 'ghost'],
    Thriller: ['thriller', 'suspense', 'mystery', 'twist', 'unexpected', 'crime'],
    Drama: ['drama', 'emotional', 'motivational', 'inspiring', 'family', 'parivaar'],
    'Science Fiction': ['sci-fi', 'scifi', 'science fiction', 'interstellar', 'space', 'time'],
  };

  for (const [genreName, keywords] of Object.entries(genreLexicon)) {
    if (keywords.some((kw) => q.includes(kw))) {
      genreHints.push(genreName);
    }
  }

  const moodMatches = MOODS.filter((mood) => q.includes(mood.id.toLowerCase())).map((m) => m.id);
  const similarDrishyam = q.includes('drishyam');
  const similarInterstellar = q.includes('interstellar');
  const wantsFamily = /(family|parivaar|tonight|kids)/i.test(q);
  const wantsUnderrated = /(underrated|hidden gem|indie|hatke)/i.test(q);

  let scored = scopedCatalogue.map((m) => {
    let score = 0;
    const reasons = [];

    if (similarTarget) {
      if (String(m.id) === String(similarTarget.id)) {
        score -= 50;
      } else {
        const sharedGenres = (m.genres || []).filter((g) => (similarTarget.genres || []).includes(g));
        if (sharedGenres.length > 0) {
          score += sharedGenres.length * 24;
          reasons.push(`Shares ${sharedGenres.join(' & ')} themes with ${similarTarget.title}`);
        }
        if (m.language === similarTarget.language) {
          score += 18;
          reasons.push(`Same ${m.language} tone`);
        }
      }
    }

    if (targetLang) {
      if (m.language === targetLang) {
        score += 32;
        reasons.push(`Matches ${targetLang} language`);
      } else {
        score -= 10;
      }
    }

    if (genreHints.length > 0) {
      const matched = genreHints.filter((g) => m.genres.includes(g));
      if (matched.length > 0) {
        score += matched.length * 26;
        reasons.push(`Matches ${matched.join(' & ')}`);
      }
    }

    if (moodMatches.length > 0) {
      const mOverlap = moodMatches.filter((md) => (m.moods || []).includes(md));
      if (mOverlap.length > 0) {
        score += mOverlap.length * 20;
        reasons.push(`Fits ${mOverlap.join(', ')} mood`);
      }
    }

    if (maxDuration !== null) {
      if (m.duration && m.duration <= maxDuration) {
        score += 22;
        reasons.push(`Fits under ${maxDuration} min (${m.duration}m)`);
      } else {
        score -= 40;
      }
    }

    if (similarDrishyam) {
      if (m.title.includes('Drishyam')) score += 10;
      if (m.genres.includes('Thriller') || m.genres.includes('Mystery')) {
        score += 28;
        reasons.push('Layered investigative suspense similar to Drishyam');
      }
    }

    if (similarInterstellar) {
      if (m.title === 'Interstellar') score -= 12;
      if (m.genres.includes('Science Fiction')) {
        score += 32;
        reasons.push('Sci-Fi space & high-concept storytelling similar to Interstellar');
      }
    }

    if (wantsFamily && !m.genres.includes('Horror') && (m.genres.includes('Comedy') || m.genres.includes('Family') || m.genres.includes('Drama'))) {
      score += 18;
      reasons.push('Suitable for family viewing');
    }

    if (wantsUnderrated && m.rating && m.rating >= 7.6 && (m.popularity || 75) < 92) {
      score += 18;
      reasons.push('Highly rated hidden gem');
    }

    const tokens = q.split(/\W+/).filter((t) => t.length > 3);
    const haystack = `${m.title} ${m.description} ${m.director || ''} ${(m.cast || []).join(' ')}`.toLowerCase();
    for (const tok of tokens) {
      if (haystack.includes(tok)) score += 10;
    }

    if (m.rating) score += m.rating * 1.4;
    if (m.posterUrl) score += 4;
    if (m.trailerUrl || m.videoUrl) score += 4;

    return {
      movie: m,
      score,
      explanation: reasons.length
        ? reasons.join(' · ')
        : `Catalogue match in ${m.language} (${m.genres.join(', ')})`,
    };
  });

  scored = scored.filter((item) => item.score > 12).sort((a, b) => b.score - a.score);
  const top = scored.slice(0, 8);

  return {
    intro: top.length
      ? `Catalogue Search found ${top.length} matching titles with integrated explanations.`
      : 'No exact matches found for those filters. Try broadening the language, mood, or runtime.',
    recommendations: top,
    suggestedActions: [
      { label: 'Browse Movies', to: '/movies' },
      { label: 'Browse Web Series', to: '/web-series' },
      { label: 'Explore Sphere Cast', to: '/sphere-cast' },
      { label: 'Check Spoiler-Free Verdicts', to: '/sphere-verdict' },
    ],
    engine: 'catalogue-search-demo',
  };
}

export function computeGroundedExplanations(
  movies,
  { watchlist = [], likes = [], dislikes = [], hiddenIds = [], history = [], preferredLanguages = [], preferredGenres = [], preferredMoods = [] }
) {
  const interactedIds = new Set([...watchlist, ...likes, ...history.map((h) => h.movieId)]);
  const hiddenSet = new Set([...hiddenIds, ...dislikes]);
  const historyMovies = movies.filter((m) => interactedIds.has(m.id));

  const hasSignals =
    historyMovies.length > 0 || preferredLanguages.length > 0 || preferredGenres.length > 0 || preferredMoods.length > 0;
  if (!hasSignals) return [];

  const genreCounts = {};
  const languageCounts = {};
  const moodCounts = {};

  for (const g of preferredGenres) genreCounts[g] = (genreCounts[g] || 0) + 2;
  for (const l of preferredLanguages) languageCounts[l] = (languageCounts[l] || 0) + 2;
  for (const md of preferredMoods) moodCounts[md] = (moodCounts[md] || 0) + 2;

  for (const hm of historyMovies) {
    const weight = likes.includes(hm.id) ? 2 : 1;
    languageCounts[hm.language] = (languageCounts[hm.language] || 0) + weight;
    for (const g of hm.genres || []) genreCounts[g] = (genreCounts[g] || 0) + weight;
    for (const md of hm.moods || []) moodCounts[md] = (moodCounts[md] || 0) + weight;
  }

  const maxGenre = Math.max(...Object.values(genreCounts), 1);
  const maxLang = Math.max(...Object.values(languageCounts), 1);
  const maxMood = Math.max(...Object.values(moodCounts), 1);

  return movies
    .filter((m) => !hiddenSet.has(m.id) && !interactedIds.has(m.id))
    .map((m) => {
      const genreHits = (m.genres || []).map((g) => genreCounts[g] || 0);
      const genreScore = Math.round(
        Math.max(...genreHits, 0) > 0 ? 55 + (Math.max(...genreHits) / maxGenre) * 45 : 30
      );
      const langHit = languageCounts[m.language] || 0;
      const languageScore = Math.round(langHit > 0 ? 55 + (langHit / maxLang) * 45 : 32);
      const moodHits = (m.moods || []).map((md) => moodCounts[md] || 0);
      const moodScore = Math.round(
        Math.max(...moodHits, 0) > 0 ? 55 + (Math.max(...moodHits) / maxMood) * 45 : 40
      );
      const overallScore = Math.round(genreScore * 0.4 + languageScore * 0.35 + moodScore * 0.25);

      const topMatchedGenre = (m.genres || []).find((g) => genreCounts[g]) || m.genres[0];
      const reason =
        langHit > 0
          ? `Recommended because you prefer ${m.language} ${topMatchedGenre?.toLowerCase() || 'cinema'} titles.`
          : `Recommended for its ${topMatchedGenre?.toLowerCase() || ''} overlap with your preferences.`;

      return {
        movie: m,
        overallScore,
        genreScore,
        languageScore,
        moodScore,
        reason,
      };
    })
    .sort((a, b) => b.overallScore - a.overallScore)
    .slice(0, 18);
}

export function filterMoviesByMood(movies, moodId) {
  const moodObj = MOODS.find((m) => m.id === moodId);
  if (!moodObj) return [];
  return movies
    .filter((m) => {
      const hasMoodTag = (m.moods || []).includes(moodId);
      const hasGenre = (m.genres || []).some((g) => moodObj.genres.includes(g));
      const yearOk = moodObj.maxYear ? (m.releaseYear || 2025) <= moodObj.maxYear : true;
      return (hasMoodTag || hasGenre) && yearOk;
    })
    .sort((a, b) => {
      const mediaA = a.videoUrl ? 3 : a.posterUrl ? 2 : a.trailerUrl ? 1 : 0;
      const mediaB = b.videoUrl ? 3 : b.posterUrl ? 2 : b.trailerUrl ? 1 : 0;
      return mediaB - mediaA || (b.rating || 0) - (a.rating || 0);
    });
}
