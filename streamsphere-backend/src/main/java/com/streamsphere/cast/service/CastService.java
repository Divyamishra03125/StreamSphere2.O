package com.streamsphere.cast.service;

import com.streamsphere.cast.dto.ActorFilmographyResponse;
import com.streamsphere.cast.dto.ActorSummaryDto;
import com.streamsphere.cast.dto.ContentCreditItemDto;
import com.streamsphere.cast.entity.Actor;
import com.streamsphere.cast.entity.CastCredit;
import com.streamsphere.cast.repository.ActorRepository;
import com.streamsphere.cast.repository.CastCreditRepository;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.common.ContentType;
import com.streamsphere.common.PagedResponse;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.tmdb.client.TmdbClient;
import lombok.RequiredArgsConstructor;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.Year;
import java.util.*;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CastService {

    private static final Map<String, String> ACTOR_ALIASES = Map.ofEntries(
            Map.entry("srk", "Shah Rukh Khan"),
            Map.entry("king khan", "Shah Rukh Khan"),
            Map.entry("sharukh khan", "Shah Rukh Khan"),
            Map.entry("shahrukh khan", "Shah Rukh Khan"),
            Map.entry("sallu", "Salman Khan"),
            Map.entry("salmaan khan", "Salman Khan"),
            Map.entry("bhaijaan", "Salman Khan"),
            Map.entry("aamir", "Aamir Khan"),
            Map.entry("amir khan", "Aamir Khan"),
            Map.entry("big b", "Amitabh Bachchan"),
            Map.entry("akki", "Akshay Kumar"),
            Map.entry("hrithik", "Hrithik Roshan"),
            Map.entry("rk", "Ranbir Kapoor"),
            Map.entry("dp", "Deepika Padukone"),
            Map.entry("pc", "Priyanka Chopra Jonas"),
            Map.entry("rdj", "Robert Downey Jr."),
            Map.entry("aa", "Allu Arjun"),
            Map.entry("ntr", "N. T. Rama Rao Jr."),
            Map.entry("jr ntr", "N. T. Rama Rao Jr."),
            Map.entry("thalapathy", "Vijay"),
            Map.entry("rajini", "Rajinikanth")
    );

    private static final Set<String> OTHER_TV_GENRES = Set.of(
            "talk", "reality", "news", "soap", "game show", "variety"
    );

    private final ActorRepository actorRepository;
    private final CastCreditRepository castCreditRepository;
    private final TmdbClient tmdbClient;

    public PagedResponse<ActorSummaryDto> listActors(int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        Pageable pageable = PageRequest.of(safePage, safeSize);
        Page<Object[]> rows = actorRepository.findAllWithCreditCounts(pageable);
        Page<ActorSummaryDto> mapped = rows.map(row -> {
            Actor actor = (Actor) row[0];
            return toActorSummary(actor);
        });
        return PagedResponse.from(mapped);
    }

    public List<ActorSummaryDto> searchActors(String query, int limit) {
        if (query == null || query.isBlank()) {
            return listActors(0, Math.min(24, Math.max(1, limit))).content();
        }

        int safeLimit = Math.min(30, Math.max(1, limit));
        String trimmed = query.trim();
        String lower = trimmed.toLowerCase(Locale.ROOT);
        String resolvedAlias = ACTOR_ALIASES.get(lower);

        LinkedHashMap<Long, Actor> candidates = new LinkedHashMap<>();
        Pageable searchPage = PageRequest.of(0, Math.max(safeLimit * 2, 20), Sort.by("name").ascending());

        for (Actor a : actorRepository.searchByName(trimmed, searchPage).getContent()) {
            candidates.put(a.getId(), a);
        }
        if (resolvedAlias != null) {
            for (Actor a : actorRepository.searchByName(resolvedAlias, searchPage).getContent()) {
                candidates.putIfAbsent(a.getId(), a);
            }
        }

        if (candidates.size() < safeLimit && trimmed.length() >= 3) {
            String target = normalizeForMatch(resolvedAlias != null ? resolvedAlias : trimmed);
            for (Actor actor : actorRepository.findAll()) {
                if (candidates.containsKey(actor.getId())) continue;
                String candidateName = normalizeForMatch(actor.getName());
                int maxDist = target.length() <= 6 ? 1 : 2;
                if (candidateName.contains(target) || levenshtein(candidateName, target) <= maxDist) {
                    candidates.put(actor.getId(), actor);
                } else {
                    for (String token : candidateName.split("\\s+")) {
                        if (token.length() >= 4 && levenshtein(token, target) <= 1) {
                            candidates.put(actor.getId(), actor);
                            break;
                        }
                    }
                }
            }
        }

        String matchTarget = (resolvedAlias != null ? resolvedAlias : trimmed).toLowerCase(Locale.ROOT);
        List<ActorSummaryDto> results = new ArrayList<>(candidates.values().stream()
                .map(this::toActorSummary)
                .sorted((a, b) -> {
                    int scoreCompare = Integer.compare(scoreActorMatch(b, matchTarget), scoreActorMatch(a, matchTarget));
                    if (scoreCompare != 0) return scoreCompare;
                    int countCompare = Long.compare(b.titleCount(), a.titleCount());
                    if (countCompare != 0) return countCompare;
                    return a.name().compareToIgnoreCase(b.name());
                })
                .limit(safeLimit)
                .toList());

        if (results.size() < safeLimit && tmdbClient.isConfigured()) {
            mergeExternalPersonSearch(resolvedAlias != null ? resolvedAlias : trimmed, safeLimit, results);
        }

        return results;
    }

    @Cacheable(value = "actors", key = "#idOrSlug")
    public Actor resolveActor(String idOrSlug) {
        try {
            long id = Long.parseLong(idOrSlug);
            return actorRepository.findById(id)
                    .orElseThrow(() -> new ResourceNotFoundException("Actor not found: " + idOrSlug));
        } catch (NumberFormatException ignored) {
            return actorRepository.findBySlug(idOrSlug)
                    .orElseThrow(() -> new ResourceNotFoundException("Actor not found: " + idOrSlug));
        }
    }

    public ActorSummaryDto getActorDetails(String idOrSlug) {
        if (idOrSlug != null && idOrSlug.startsWith("tmdb:") && tmdbClient.isConfigured()) {
            long personId = Long.parseLong(idOrSlug.substring(5));
            return fetchExternalActorSummary(personId);
        }
        Actor actor = resolveActor(idOrSlug);
        ActorSummaryDto summary = toActorSummary(actor);
        if (tmdbClient.isConfigured() && (summary.biography() == null || summary.profileUrl() == null)) {
            return enrichSummaryFromTmdb(actor, summary);
        }
        return summary;
    }

    public ActorFilmographyResponse getActorFilmography(
            String idOrSlug,
            ContentType type,
            String language,
            int page,
            int size,
            boolean includeExternal
    ) {
        return getActorFilmography(idOrSlug, type, null, language, null, null, "newest", page, size, includeExternal);
    }

    public ActorFilmographyResponse getActorFilmography(
            String idOrSlug,
            ContentType type,
            String category,
            String language,
            String genre,
            Integer year,
            String sort,
            int page,
            int size,
            boolean includeExternal
    ) {
        Actor actor = null;
        Long tmdbPersonId = null;
        String actorName;
        String slug;
        String profileUrl;
        String externalId;
        String biography = null;
        String birthday = null;
        String birthplace = null;
        String knownFor = "Acting";

        if (idOrSlug != null && idOrSlug.startsWith("tmdb:")) {
            tmdbPersonId = Long.parseLong(idOrSlug.substring(5));
            Optional<Actor> existing = actorRepository.findByExternalSourceAndExternalId("TMDB", String.valueOf(tmdbPersonId));
            if (existing.isPresent()) {
                actor = existing.get();
            }
        } else {
            actor = resolveActor(idOrSlug);
        }

        if (actor != null) {
            actorName = actor.getName();
            slug = actor.getSlug();
            profileUrl = actor.getProfilePath();
            externalId = "TMDB".equals(actor.getExternalSource()) ? actor.getExternalId() : null;
            if (externalId != null) {
                try {
                    tmdbPersonId = Long.parseLong(externalId);
                } catch (NumberFormatException ignored) {
                }
            }
            biography = actor.getBiography();
            birthday = actor.getBirthday();
            birthplace = actor.getBirthplace();
            knownFor = actor.getKnownForDepartment() != null ? actor.getKnownForDepartment() : "Acting";
        } else {
            ActorSummaryDto extSummary = fetchExternalActorSummary(Objects.requireNonNull(tmdbPersonId));
            actorName = extSummary.name();
            slug = extSummary.slug();
            profileUrl = extSummary.profileUrl();
            externalId = extSummary.externalId();
            biography = extSummary.biography();
            birthday = extSummary.birthday();
            birthplace = extSummary.birthplace();
            knownFor = extSummary.knownForDepartment() != null ? extSummary.knownForDepartment() : "Acting";
        }

        if (tmdbClient.isConfigured() && (biography == null || profileUrl == null || birthday == null)) {
            if (tmdbPersonId == null && actor != null) {
                tmdbPersonId = resolveTmdbPersonIdByName(actor.getName());
            }
            if (tmdbPersonId != null) {
                Map<String, Object> details = safeGetPersonDetails(tmdbPersonId);
                if (details != null) {
                    if (profileUrl == null && details.get("profile_path") != null) {
                        profileUrl = tmdbClient.buildImageUrl(String.valueOf(details.get("profile_path")), "w500");
                    }
                    if ((biography == null || biography.isBlank()) && details.get("biography") != null) {
                        biography = String.valueOf(details.get("biography"));
                    }
                    if (birthday == null && details.get("birthday") != null) {
                        birthday = String.valueOf(details.get("birthday"));
                    }
                    if (birthplace == null && details.get("place_of_birth") != null) {
                        birthplace = String.valueOf(details.get("place_of_birth"));
                    }
                }
            }
        }

        // 1. Collect deduplicated local PostgreSQL acting credits
        Map<String, ContentCreditItemDto> dedupLocal = new LinkedHashMap<>();
        if (actor != null) {
            List<CastCredit> rawCredits = castCreditRepository.findActingCreditsWithContentByActorId(actor.getId());
            for (CastCredit cc : rawCredits) {
                Content c = cc.getContent();
                if (c == null || !c.isActive()) continue;
                String dedupKey = buildDedupKey(c.getContentType(), "TMDB".equals(c.getExternalSource()) ? c.getExternalId() : null, c.getTitle(), c.getReleaseYear());
                dedupLocal.putIfAbsent(dedupKey, toCreditItem(c, cc, "POSTGRESQL"));
            }
        }

        long moviesInCatalogueCount = dedupLocal.values().stream()
                .filter(item -> item.contentType() == ContentType.MOVIE)
                .count();
        long seriesInCatalogueCount = dedupLocal.values().stream()
                .filter(item -> item.contentType() == ContentType.SERIES)
                .count();

        // 2. Collect deduplicated TMDB additional acting credits (optional, live-mode)
        List<ContentCreditItemDto> externalItems = new ArrayList<>();
        if (includeExternal && tmdbClient.isConfigured()) {
            if (tmdbPersonId == null && actor != null) {
                tmdbPersonId = resolveTmdbPersonIdByName(actor.getName());
            }
            if (tmdbPersonId != null) {
                externalItems = fetchExternalActingCredits(tmdbPersonId, dedupLocal.keySet());
            }
        }

        long externalMoviesCount = externalItems.stream()
                .filter(item -> item.contentType() == ContentType.MOVIE)
                .count();
        long externalSeriesCount = externalItems.stream()
                .filter(item -> item.contentType() == ContentType.SERIES)
                .count();

        // 3. Apply filters consistently across local credits (and external credits when querying)
        List<ContentCreditItemDto> filteredLocal = dedupLocal.values().stream()
                .filter(item -> matchesFilters(item, type, category, language, genre, year))
                .sorted(buildComparator(sort))
                .toList();

        List<ContentCreditItemDto> filteredExternal = externalItems.stream()
                .filter(item -> matchesFilters(item, type, category, language, genre, year))
                .sorted(buildComparator(sort))
                .toList();

        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        int fromIdx = Math.min(safePage * safeSize, filteredLocal.size());
        int toIdx = Math.min(fromIdx + safeSize, filteredLocal.size());
        List<ContentCreditItemDto> pagedLocal = filteredLocal.subList(fromIdx, toIdx);
        int totalPages = filteredLocal.isEmpty() ? 0 : (int) Math.ceil((double) filteredLocal.size() / safeSize);

        return new ActorFilmographyResponse(
                actor != null ? actor.getId() : null,
                slug,
                actorName,
                profileUrl,
                externalId,
                pagedLocal,
                filteredExternal,
                safePage,
                safeSize,
                filteredLocal.size(),
                totalPages,
                biography,
                birthday,
                birthplace,
                knownFor,
                moviesInCatalogueCount,
                seriesInCatalogueCount,
                externalMoviesCount,
                externalSeriesCount,
                tmdbClient.isConfigured()
        );
    }

    @Transactional
    @CacheEvict(value = "actors", allEntries = true)
    public ActorSummaryDto refreshActorFromTmdb(Long actorId) {
        Actor actor = actorRepository.findById(actorId)
                .orElseThrow(() -> new ResourceNotFoundException("Actor not found: " + actorId));
        if (!tmdbClient.isConfigured()) {
            return toActorSummary(actor);
        }
        Long personId = null;
        if ("TMDB".equals(actor.getExternalSource()) && actor.getExternalId() != null) {
            try {
                personId = Long.parseLong(actor.getExternalId());
            } catch (NumberFormatException ignored) {
            }
        }
        if (personId == null) {
            personId = resolveTmdbPersonIdByName(actor.getName());
        }
        if (personId != null) {
            Map<String, Object> details = safeGetPersonDetails(personId);
            if (details != null) {
                if (details.get("profile_path") != null) {
                    actor.setProfilePath(tmdbClient.buildImageUrl(String.valueOf(details.get("profile_path")), "w500"));
                }
                if (details.get("biography") != null && !String.valueOf(details.get("biography")).isBlank()) {
                    actor.setBiography(String.valueOf(details.get("biography")));
                }
                if (details.get("birthday") != null) {
                    actor.setBirthday(String.valueOf(details.get("birthday")));
                }
                if (details.get("place_of_birth") != null) {
                    actor.setBirthplace(String.valueOf(details.get("place_of_birth")));
                }
                if (details.get("known_for_department") != null) {
                    actor.setKnownForDepartment(String.valueOf(details.get("known_for_department")));
                }
                actorRepository.save(actor);
            }
        }
        return toActorSummary(actor);
    }

    private ActorSummaryDto toActorSummary(Actor actor) {
        long movieCount = castCreditRepository.countDistinctActiveTitlesByActorIdAndType(actor.getId(), ContentType.MOVIE);
        long seriesCount = castCreditRepository.countDistinctActiveTitlesByActorIdAndType(actor.getId(), ContentType.SERIES);
        long total = movieCount + seriesCount;
        return ActorSummaryDto.withBreakdown(actor, total, movieCount, seriesCount);
    }

    @SuppressWarnings("unchecked")
    private void mergeExternalPersonSearch(String query, int limit, List<ActorSummaryDto> results) {
        try {
            Map<String, Object> response = tmdbClient.searchPerson(query, 1);
            if (response == null || !(response.get("results") instanceof List<?> list)) return;

            Set<String> seenExtIds = new HashSet<>();
            Set<String> seenNames = new HashSet<>();
            for (ActorSummaryDto existing : results) {
                if (existing.externalId() != null) seenExtIds.add(existing.externalId());
                if (existing.name() != null) seenNames.add(normalizeForMatch(existing.name()));
            }

            for (Object obj : list) {
                if (results.size() >= limit) break;
                if (!(obj instanceof Map<?, ?> m) || m.get("name") == null || m.get("id") == null) continue;
                String extId = String.valueOf(m.get("id"));
                String name = String.valueOf(m.get("name"));
                if (!seenExtIds.add(extId) || !seenNames.add(normalizeForMatch(name))) continue;

                String profilePath = m.get("profile_path") != null
                        ? tmdbClient.buildImageUrl(String.valueOf(m.get("profile_path")), "w500")
                        : null;
                String dept = m.get("known_for_department") != null
                        ? String.valueOf(m.get("known_for_department"))
                        : "Acting";

                results.add(new ActorSummaryDto(
                        null,
                        "tmdb:" + extId,
                        "TMDB",
                        extId,
                        name,
                        profilePath,
                        null,
                        dept,
                        0L,
                        null,
                        null,
                        null,
                        0L,
                        0L,
                        null,
                        "TMDB_EXTERNAL"
                ));
            }
        } catch (Exception ignored) {
        }
    }

    private ActorSummaryDto fetchExternalActorSummary(long personId) {
        Map<String, Object> details = safeGetPersonDetails(personId);
        if (details == null || details.get("name") == null) {
            throw new ResourceNotFoundException("Actor not found on TMDB: " + personId);
        }
        String name = String.valueOf(details.get("name"));
        String profile = details.get("profile_path") != null
                ? tmdbClient.buildImageUrl(String.valueOf(details.get("profile_path")), "w500")
                : null;
        return new ActorSummaryDto(
                null,
                "tmdb:" + personId,
                "TMDB",
                String.valueOf(personId),
                name,
                profile,
                null,
                details.get("known_for_department") != null ? String.valueOf(details.get("known_for_department")) : "Acting",
                0L,
                details.get("biography") != null ? String.valueOf(details.get("biography")) : null,
                details.get("birthday") != null ? String.valueOf(details.get("birthday")) : null,
                details.get("place_of_birth") != null ? String.valueOf(details.get("place_of_birth")) : null,
                0L,
                0L,
                null,
                "TMDB_EXTERNAL"
        );
    }

    private ActorSummaryDto enrichSummaryFromTmdb(Actor actor, ActorSummaryDto current) {
        Long personId = null;
        if ("TMDB".equals(actor.getExternalSource()) && actor.getExternalId() != null) {
            try {
                personId = Long.parseLong(actor.getExternalId());
            } catch (NumberFormatException ignored) {
            }
        }
        if (personId == null) personId = resolveTmdbPersonIdByName(actor.getName());
        if (personId == null) return current;

        Map<String, Object> details = safeGetPersonDetails(personId);
        if (details == null) return current;
        String profile = current.profileUrl() != null ? current.profileUrl()
                : (details.get("profile_path") != null
                ? tmdbClient.buildImageUrl(String.valueOf(details.get("profile_path")), "w500") : null);
        String bio = current.biography() != null ? current.biography()
                : (details.get("biography") != null ? String.valueOf(details.get("biography")) : null);
        String bday = current.birthday() != null ? current.birthday()
                : (details.get("birthday") != null ? String.valueOf(details.get("birthday")) : null);
        String bplace = current.birthplace() != null ? current.birthplace()
                : (details.get("place_of_birth") != null ? String.valueOf(details.get("place_of_birth")) : null);

        return new ActorSummaryDto(
                current.id(), current.slug(), current.externalSource(), current.externalId(),
                current.name(), profile, current.characterName(), current.knownForDepartment(),
                current.titleCount(), bio, bday, bplace, current.movieCount(), current.seriesCount(),
                current.aliases(), current.sourceLayer()
        );
    }

    private Long resolveTmdbPersonIdByName(String name) {
        if (!tmdbClient.isConfigured() || name == null || name.isBlank()) return null;
        try {
            Map<String, Object> search = tmdbClient.searchPerson(name, 1);
            if (search != null && search.get("results") instanceof List<?> list && !list.isEmpty()) {
                Object first = list.get(0);
                if (first instanceof Map<?, ?> pMap && pMap.get("id") instanceof Number n) {
                    return n.longValue();
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private Map<String, Object> safeGetPersonDetails(long personId) {
        try {
            return tmdbClient.getPersonDetails(personId);
        } catch (Exception ignored) {
            return null;
        }
    }

    private List<ContentCreditItemDto> fetchExternalActingCredits(long tmdbPersonId, Set<String> existingDedupKeys) {
        try {
            Set<String> seenKeys = new HashSet<>(existingDedupKeys);
            Set<String> seenExtIds = new HashSet<>();
            List<ContentCreditItemDto> out = new ArrayList<>();

            Map<String, Object> combined = null;
            try {
                combined = tmdbClient.getPersonCombinedCredits(tmdbPersonId);
            } catch (Exception ignored) {
            }

            if (combined != null && combined.get("cast") instanceof List<?> castList) {
                for (Object obj : castList) {
                    if (!(obj instanceof Map<?, ?> m)) continue;
                    String mediaType = m.get("media_type") != null ? String.valueOf(m.get("media_type")) : "movie";
                    ContentType ct = "tv".equalsIgnoreCase(mediaType) ? ContentType.SERIES : ContentType.MOVIE;
                    addExternalCreditMap(m, ct, seenKeys, seenExtIds, out);
                }
                return out;
            }

            Map<String, Object> mc = tmdbClient.getPersonMovieCredits(tmdbPersonId);
            if (mc != null && mc.get("cast") instanceof List<?> castList) {
                for (Object obj : castList) {
                    if (obj instanceof Map<?, ?> m) {
                        addExternalCreditMap(m, ContentType.MOVIE, seenKeys, seenExtIds, out);
                    }
                }
            }

            Map<String, Object> tc = tmdbClient.getPersonTvCredits(tmdbPersonId);
            if (tc != null && tc.get("cast") instanceof List<?> castList) {
                for (Object obj : castList) {
                    if (obj instanceof Map<?, ?> m) {
                        addExternalCreditMap(m, ContentType.SERIES, seenKeys, seenExtIds, out);
                    }
                }
            }
            return out;
        } catch (Exception ex) {
            return List.of();
        }
    }

    private void addExternalCreditMap(
            Map<?, ?> m,
            ContentType ct,
            Set<String> seenKeys,
            Set<String> seenExtIds,
            List<ContentCreditItemDto> out
    ) {
        String title = ct == ContentType.MOVIE
                ? (m.get("title") != null ? String.valueOf(m.get("title")) : null)
                : (m.get("name") != null ? String.valueOf(m.get("name")) : null);
        if (title == null || title.isBlank()) return;

        String extId = m.get("id") != null ? String.valueOf(m.get("id")) : null;
        if (extId != null && !seenExtIds.add(ct + "::" + extId)) return;

        String dateField = ct == ContentType.MOVIE ? "release_date" : "first_air_date";
        String date = m.get(dateField) != null ? String.valueOf(m.get(dateField)) : "";
        Integer year = null;
        if (date.length() >= 4) {
            try {
                year = Integer.valueOf(date.substring(0, 4));
            } catch (NumberFormatException ignored) {
            }
        }

        String keyById = buildDedupKey(ct, extId, title, year);
        String keyByTitle = buildTitleKey(ct, title, year);
        if (seenKeys.contains(keyById) || seenKeys.contains(keyByTitle)) return;
        seenKeys.add(keyById);
        seenKeys.add(keyByTitle);

        String lang = m.get("original_language") != null ? String.valueOf(m.get("original_language")) : "en";
        String character = m.get("character") != null ? String.valueOf(m.get("character")) : null;
        String origField = ct == ContentType.MOVIE ? "original_title" : "original_name";
        String origTitle = m.get(origField) != null ? String.valueOf(m.get(origField)) : title;
        Double rating = m.get("vote_average") instanceof Number n ? n.doubleValue() : null;
        Double popularity = m.get("popularity") instanceof Number n ? n.doubleValue() : 0.0;
        Integer voteCount = m.get("vote_count") instanceof Number n ? n.intValue() : 0;

        String category = classifyCreditCategory(ct, character, null, List.of(), year, null);

        out.add(new ContentCreditItemDto(
                null,
                extId,
                ct,
                title,
                origTitle,
                lang,
                year,
                tmdbClient.buildImageUrl(m.get("poster_path") != null ? String.valueOf(m.get("poster_path")) : null, "w500"),
                rating,
                null,
                null,
                "TMDB_EXTERNAL",
                List.of(),
                character,
                category,
                popularity,
                voteCount
        ));
    }

    private ContentCreditItemDto toCreditItem(Content c, CastCredit cc, String layer) {
        List<String> genres = c.getGenres() == null ? List.of()
                : c.getGenres().stream().map(Genre::getName).toList();
        String category = classifyCreditCategory(
                c.getContentType(),
                cc.getCharacterName(),
                cc.getRoleCategory(),
                genres,
                c.getReleaseYear(),
                c.getReleaseDate()
        );
        return new ContentCreditItemDto(
                c.getId(),
                "TMDB".equals(c.getExternalSource()) ? c.getExternalId() : null,
                c.getContentType(),
                c.getTitle(),
                c.getOriginalTitle(),
                c.getOriginalLanguage(),
                c.getReleaseYear(),
                c.getPosterPath(),
                c.getRating(),
                c.getTrailerSearchUrl(),
                c.getLegalWatchSearchUrl(),
                layer,
                genres,
                cc.getCharacterName(),
                category,
                c.getPopularity() != null ? c.getPopularity() : 0.0,
                c.getVoteCount() != null ? c.getVoteCount() : 0
        );
    }

    private String classifyCreditCategory(
            ContentType type,
            String characterName,
            String roleCategory,
            List<String> genres,
            Integer releaseYear,
            LocalDate releaseDate
    ) {
        if ((releaseDate != null && releaseDate.isAfter(LocalDate.now()))
                || (releaseYear != null && releaseYear > Year.now().getValue())) {
            return "UPCOMING";
        }
        String chLower = characterName != null ? characterName.toLowerCase(Locale.ROOT) : "";
        String roleUpper = roleCategory != null ? roleCategory.toUpperCase(Locale.ROOT) : "ACTING";
        if ("VOICE".equals(roleUpper) || "CAMEO".equals(roleUpper)
                || chLower.contains("(voice)") || chLower.contains("cameo") || chLower.contains("special appearance")) {
            return "VOICE_CAMEO";
        }
        if (type == ContentType.SERIES) {
            boolean isOtherTv = genres.stream()
                    .map(g -> g.toLowerCase(Locale.ROOT))
                    .anyMatch(OTHER_TV_GENRES::contains)
                    || chLower.equals("self") || chLower.startsWith("self -") || chLower.contains("host") || chLower.contains("guest");
            return isOtherTv ? "OTHER_TV" : "WEB_SERIES";
        }
        return "MOVIE";
    }

    private boolean matchesFilters(
            ContentCreditItemDto item,
            ContentType type,
            String category,
            String language,
            String genre,
            Integer year
    ) {
        if (type != null && item.contentType() != type) return false;
        if (category != null && !category.isBlank() && !"ALL".equalsIgnoreCase(category)) {
            if (!category.equalsIgnoreCase(item.creditCategory())) return false;
        }
        if (language != null && !language.isBlank() && !"All".equalsIgnoreCase(language)) {
            if (item.language() == null || !item.language().equalsIgnoreCase(language)) return false;
        }
        if (genre != null && !genre.isBlank() && !"All".equalsIgnoreCase(genre)) {
            boolean hasGenre = item.genres() != null && item.genres().stream()
                    .anyMatch(g -> g.equalsIgnoreCase(genre));
            if (!hasGenre) return false;
        }
        if (year != null && (item.releaseYear() == null || !item.releaseYear().equals(year))) {
            return false;
        }
        return true;
    }

    private Comparator<ContentCreditItemDto> buildComparator(String sort) {
        String mode = sort == null ? "newest" : sort.toLowerCase(Locale.ROOT);
        return switch (mode) {
            case "oldest" -> Comparator.comparing(
                    ContentCreditItemDto::releaseYear, Comparator.nullsLast(Comparator.naturalOrder()))
                    .thenComparing(ContentCreditItemDto::title, String.CASE_INSENSITIVE_ORDER);
            case "rating" -> Comparator.comparing(
                    ContentCreditItemDto::rating, Comparator.nullsLast(Comparator.reverseOrder()))
                    .thenComparing(ContentCreditItemDto::releaseYear, Comparator.nullsLast(Comparator.reverseOrder()));
            case "popularity" -> Comparator.comparing(
                    ContentCreditItemDto::popularity, Comparator.nullsLast(Comparator.reverseOrder()))
                    .thenComparing(ContentCreditItemDto::rating, Comparator.nullsLast(Comparator.reverseOrder()));
            case "title" -> Comparator.comparing(ContentCreditItemDto::title, String.CASE_INSENSITIVE_ORDER);
            default -> Comparator.comparing(
                    ContentCreditItemDto::releaseYear, Comparator.nullsLast(Comparator.reverseOrder()))
                    .thenComparing(ContentCreditItemDto::popularity, Comparator.nullsLast(Comparator.reverseOrder()))
                    .thenComparing(ContentCreditItemDto::title, String.CASE_INSENSITIVE_ORDER);
        };
    }

    private String buildDedupKey(ContentType type, String extId, String title, Integer year) {
        if (extId != null && !extId.isBlank()) {
            return type + "::ID::" + extId;
        }
        return buildTitleKey(type, title, year);
    }

    private String buildTitleKey(ContentType type, String title, Integer year) {
        String normTitle = normalizeForMatch(title);
        return type + "::TITLE::" + normTitle + "::" + (year != null ? year : 0);
    }

    private int scoreActorMatch(ActorSummaryDto actor, String targetLower) {
        String nameLower = actor.name().toLowerCase(Locale.ROOT);
        if (nameLower.equals(targetLower)) return 100;
        if (nameLower.startsWith(targetLower)) return 80;
        if (nameLower.contains(targetLower)) return 60;
        return 30;
    }

    private String normalizeForMatch(String input) {
        if (input == null) return "";
        return input.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\s]", " ").replaceAll("\\s+", " ").trim();
    }

    private int levenshtein(String a, String b) {
        int[] dp = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) dp[j] = j;
        for (int i = 1; i <= a.length(); i++) {
            int prev = i - 1;
            dp[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                int temp = dp[j];
                if (a.charAt(i - 1) == b.charAt(j - 1)) {
                    dp[j] = prev;
                } else {
                    dp[j] = 1 + Math.min(prev, Math.min(dp[j], dp[j - 1]));
                }
                prev = temp;
            }
        }
        return dp[b.length()];
    }
}
