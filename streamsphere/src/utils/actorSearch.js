export const normalizeName = (name = '') =>
  String(name).toLowerCase().trim().replace(/\s+/g, ' ');

export function searchActors(actors = [], query = '') {
  const normalizedQuery = normalizeName(query);
  if (!normalizedQuery) return [];

  return actors.filter((actor) =>
    normalizeName(actor.name).includes(normalizedQuery)
  );
}

export function getTitlesByActor(catalogue = [], actorId) {
  if (!actorId) return [];
  return catalogue.filter((title) => title.castIds?.includes(actorId));
}
