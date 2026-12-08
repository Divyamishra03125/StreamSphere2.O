import persistedActors from './actors.json';

export function toActorId(actorName) {
  const slug = String(actorName || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  return `actor-${slug || 'unknown'}`;
}

const PERSISTED_ACTOR_META = new Map(
  (Array.isArray(persistedActors) ? persistedActors : []).map((a) => [
    a.id,
    { tmdbId: a.tmdbId || null, imageUrl: a.imageUrl || null },
  ])
);

export function getPermanentActors() {
  return Array.isArray(persistedActors) ? persistedActors : [];
}

export function buildActorDirectory(catalogue = []) {
  const map = new Map();

  for (const item of catalogue) {
    const names = Array.isArray(item.cast) ? item.cast : [];
    const isSeries = item.contentType === 'SERIES';
    for (const rawName of names) {
      const name = String(rawName || '').trim();
      if (!name) continue;
      const id = toActorId(name);
      const savedMeta = PERSISTED_ACTOR_META.get(id) || {};
      if (!map.has(id)) {
        map.set(id, {
          id,
          name,
          tmdbId: savedMeta.tmdbId || null,
          imageUrl: savedMeta.imageUrl || null,
          movieCount: isSeries ? 0 : 1,
          seriesCount: isSeries ? 1 : 0,
          totalCount: 1,
          languages: new Set([item.language]),
        });
      } else {
        const entry = map.get(id);
        if (isSeries) entry.seriesCount += 1;
        else entry.movieCount += 1;
        entry.totalCount += 1;
        entry.languages.add(item.language);
      }
    }
  }

  return [...map.values()]
    .map((a) => ({
      ...a,
      languages: [...a.languages],
    }))
    .sort((a, b) => b.totalCount - a.totalCount || a.name.localeCompare(b.name));
}

export const POPULAR_ACTOR_NAMES = [
  'Salman Khan',
  'Shah Rukh Khan',
  'Akshay Kumar',
  'Manoj Bajpayee',
  'Pankaj Tripathi',
  'Jitendra Kumar',
  'Nawazuddin Siddiqui',
  'Vijay Sethupathi',
  'Deepika Padukone',
  'Alia Bhatt',
  'Samantha Ruth Prabhu',
];
