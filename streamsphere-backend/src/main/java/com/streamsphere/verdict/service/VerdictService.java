package com.streamsphere.verdict.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.config.AiProperties;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.series.entity.WebSeries;
import com.streamsphere.series.repository.WebSeriesRepository;
import com.streamsphere.verdict.dto.VerdictDto;
import com.streamsphere.verdict.entity.Verdict;
import com.streamsphere.verdict.repository.VerdictRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;

@Slf4j
@Service
public class VerdictService {

    private final VerdictRepository verdictRepository;
    private final ContentRepository contentRepository;
    private final WebSeriesRepository webSeriesRepository;
    private final AiProperties aiProperties;
    private final ObjectProvider<ChatClient.Builder> chatClientBuilderProvider;
    private final ObjectMapper objectMapper;
    private final String openAiApiKey;
    private final String aiModelName;

    public VerdictService(
            VerdictRepository verdictRepository,
            ContentRepository contentRepository,
            WebSeriesRepository webSeriesRepository,
            AiProperties aiProperties,
            ObjectProvider<ChatClient.Builder> chatClientBuilderProvider,
            ObjectMapper objectMapper,
            @Value("${spring.ai.openai.api-key:disabled-placeholder-key}") String openAiApiKey,
            @Value("${spring.ai.openai.chat.options.model:gpt-4o-mini}") String aiModelName
    ) {
        this.verdictRepository = verdictRepository;
        this.contentRepository = contentRepository;
        this.webSeriesRepository = webSeriesRepository;
        this.aiProperties = aiProperties;
        this.chatClientBuilderProvider = chatClientBuilderProvider;
        this.objectMapper = objectMapper;
        this.openAiApiKey = openAiApiKey;
        this.aiModelName = aiModelName;
    }

    @Transactional
    public VerdictDto getVerdict(Long contentId) {
        Content content = contentRepository.findByIdAndActiveTrue(contentId)
                .orElseThrow(() -> new ResourceNotFoundException("Content not found: " + contentId));

        Optional<Verdict> existing = verdictRepository.findTopByContentIdOrderByGeneratedAtDesc(contentId);
        if (existing.isPresent()) {
            boolean stale = content.getMetadataUpdatedAt() != null
                    && existing.get().getGeneratedAt() != null
                    && content.getMetadataUpdatedAt().isAfter(existing.get().getGeneratedAt());
            if (!stale) {
                return VerdictDto.from(existing.get());
            }
        }

        Verdict generated = buildMetadataVerdict(content, false);
        return VerdictDto.from(verdictRepository.save(generated));
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> getPopularVerdicts(int limit) {
        int safeLimit = Math.min(36, Math.max(4, limit));
        List<Content> all = contentRepository.findAllActiveWithGenres();
        List<Content> ranked = all.stream()
                .filter(c -> c.getRating() != null || c.getPopularity() != null)
                .sorted((a, b) -> {
                    double scoreA = (a.getPopularity() != null ? a.getPopularity() : 0.0)
                            + (a.getRating() != null ? a.getRating() * 8.0 : 0.0);
                    double scoreB = (b.getPopularity() != null ? b.getPopularity() : 0.0)
                            + (b.getRating() != null ? b.getRating() * 8.0 : 0.0);
                    return Double.compare(scoreB, scoreA);
                })
                .toList();

        List<Content> movies = ranked.stream()
                .filter(c -> c.getContentType() == ContentType.MOVIE)
                .limit(safeLimit / 2 + safeLimit % 2)
                .toList();
        List<Content> series = ranked.stream()
                .filter(c -> c.getContentType() == ContentType.SERIES)
                .limit(safeLimit / 2)
                .toList();

        List<Content> balanced = new ArrayList<>();
        int maxLen = Math.max(movies.size(), series.size());
        for (int i = 0; i < maxLen && balanced.size() < safeLimit; i++) {
            if (i < movies.size()) balanced.add(movies.get(i));
            if (i < series.size() && balanced.size() < safeLimit) balanced.add(series.get(i));
        }

        List<Map<String, Object>> out = new ArrayList<>();
        for (Content c : balanced) {
            Optional<Verdict> cached = verdictRepository.findTopByContentIdOrderByGeneratedAtDesc(c.getId());
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("contentId", c.getId());
            item.put("title", c.getTitle());
            item.put("contentType", c.getContentType());
            item.put("originalLanguage", c.getOriginalLanguage());
            item.put("releaseYear", c.getReleaseYear());
            item.put("rating", c.getRating());
            item.put("ratingSource", c.getRatingSource());
            item.put("posterPath", c.getPosterPath());
            item.put("backdropPath", c.getBackdropPath());
            item.put("overview", c.getOverview());
            item.put("genres", c.getGenres() == null ? List.of() : c.getGenres().stream().map(Genre::getName).toList());
            item.put("verdict", cached.map(VerdictDto::from).orElse(null));
            out.add(item);
        }
        return out;
    }

    @Transactional
    public VerdictDto generateVerdict(Long contentId, boolean forceRefresh) {
        Content content = contentRepository.findByIdAndActiveTrue(contentId)
                .orElseThrow(() -> new ResourceNotFoundException("Content not found: " + contentId));

        if (!forceRefresh) {
            Optional<Verdict> existing = verdictRepository.findTopByContentIdOrderByGeneratedAtDesc(contentId);
            if (existing.isPresent()) {
                return VerdictDto.from(existing.get());
            }
        }

        Verdict verdict = buildMetadataVerdict(content, true);
        return VerdictDto.from(verdictRepository.save(verdict));
    }

    private Verdict buildMetadataVerdict(Content content, boolean allowAi) {
        WebSeries series = content.getContentType() == ContentType.SERIES
                ? webSeriesRepository.findDetailedById(content.getId()).orElse(null)
                : null;

        if (allowAi && shouldUseSpringAi()) {
            Verdict aiVerdict = tryGenerateWithSpringAi(content, series);
            if (aiVerdict != null) {
                return aiVerdict;
            }
        }

        List<String> genres = content.getGenres().stream().map(Genre::getName).sorted().toList();
        String primaryGenre = genres.isEmpty() ? "Feature Drama" : genres.get(0);
        String ratingText = content.getRating() != null
                ? String.format(Locale.US, "%.1f/10 viewer score", content.getRating())
                : "verified catalogue metadata";

        String storytelling = switch (primaryGenre.toLowerCase(Locale.ROOT)) {
            case "thriller", "mystery", "crime" -> "Tension-driven investigative narrative";
            case "science fiction", "fantasy" -> "High-concept worldbuilding and speculative premise";
            case "comedy" -> "Character-focused humor and situational momentum";
            case "action", "adventure" -> "Set-piece driven momentum with escalating stakes";
            case "horror" -> "Atmospheric dread and suspense framing";
            case "documentary" -> "Non-fiction thematic exploration";
            default -> "Character-centered dramatic arc";
        };

        String pacing = (genres.contains("Action") || genres.contains("Thriller"))
                ? "Brisk momentum with high-stakes sequences"
                : "Measured, deliberate scene progression";

        String atmosphere = (genres.contains("Horror") || genres.contains("Crime") || genres.contains("Thriller"))
                ? "Brooding, suspenseful tone"
                : (genres.contains("Comedy") || genres.contains("Family"))
                    ? "Warm, accessible, and engaging"
                    : "Immersive " + primaryGenre.toLowerCase(Locale.ROOT) + " sensibility";

        String complexity = (genres.contains("Science Fiction") || genres.contains("Mystery"))
                ? "Moderate-High"
                : "Moderate";

        List<String> suitableFor = new ArrayList<>();
        suitableFor.add(content.getOriginalLanguage() + " cinema fans");
        if (!genres.isEmpty()) {
            suitableFor.add(String.join(" & ", genres.subList(0, Math.min(2, genres.size()))) + " enthusiasts");
        }
        suitableFor.add("Viewers seeking spoiler-free discovery");

        List<String> strengths = new ArrayList<>();
        strengths.add("Anchored by " + ratingText);
        if (!genres.isEmpty()) {
            strengths.add("Clear " + String.join("/", genres.subList(0, Math.min(2, genres.size()))) + " identity");
        }
        if (content.getReleaseYear() != null) {
            strengths.add("Notable " + content.getReleaseYear() + " release in " + content.getOriginalLanguage());
        }

        List<String> limitations = List.of(
                "Assessment derived strictly from verified catalogue synopsis and metadata",
                "Watch availability varies by regional licensing agreements"
        );

        String episodePacing = null;
        String narrativeConsistency = null;
        String viewingCommitment = null;
        String seriesStatus = null;
        if (series != null) {
            int seasons = series.getNumberOfSeasons() != null ? series.getNumberOfSeasons() : 1;
            int episodes = series.getNumberOfEpisodes() != null ? series.getNumberOfEpisodes() : 8;
            seriesStatus = series.getSeriesStatus() != null ? series.getSeriesStatus().name() : "UNKNOWN";
            episodePacing = seasons <= 2 ? "Tight multi-episode seasonal arcs" : "Long-form multi-season progression";
            narrativeConsistency = content.getRating() != null && content.getRating() >= 7.5
                    ? "Strong multi-episode viewer reception"
                    : "Consistent genre tone across seasons";
            viewingCommitment = seasons + (seasons == 1 ? " season (" : " seasons (") + episodes + " episodes)";
        }

        String finalVerdict = String.format(
                "%s (%s, %s) stands out as a %s entry suited for fans of %s, backed by %s without spoiling key turns.",
                content.getTitle(),
                content.getOriginalLanguage(),
                content.getReleaseYear() != null ? content.getReleaseYear() : "Catalogue release",
                primaryGenre.toLowerCase(Locale.ROOT),
                genres.isEmpty() ? "character drama" : String.join(", ", genres),
                ratingText
        );

        return Verdict.builder()
                .content(content)
                .storytelling(storytelling)
                .pacing(pacing)
                .atmosphere(atmosphere)
                .complexity(complexity)
                .suitableFor(suitableFor)
                .strengths(strengths)
                .limitations(limitations)
                .finalVerdict(finalVerdict)
                .episodePacing(episodePacing)
                .narrativeConsistency(narrativeConsistency)
                .viewingCommitment(viewingCommitment)
                .seriesStatus(seriesStatus)
                .spoilerFree(true)
                .sourceType(Verdict.SourceType.DEMO)
                .basis("AVAILABLE_METADATA")
                .generatedAt(Instant.now())
                .build();
    }

    private boolean shouldUseSpringAi() {
        return aiProperties.isEnabled()
                && openAiApiKey != null
                && !openAiApiKey.isBlank()
                && !"disabled-placeholder-key".equals(openAiApiKey)
                && chatClientBuilderProvider.getIfAvailable() != null;
    }

    private Verdict tryGenerateWithSpringAi(Content content, WebSeries series) {
        try {
            ChatClient.Builder builder = chatClientBuilderProvider.getIfAvailable();
            if (builder == null) return null;

            Map<String, Object> metadata = new LinkedHashMap<>();
            metadata.put("title", content.getTitle());
            metadata.put("contentType", content.getContentType().name());
            metadata.put("language", content.getOriginalLanguage());
            metadata.put("releaseYear", content.getReleaseYear());
            metadata.put("genres", content.getGenres().stream().map(Genre::getName).toList());
            metadata.put("rating", content.getRating());
            metadata.put("overview", content.getOverview());
            if (series != null) {
                metadata.put("numberOfSeasons", series.getNumberOfSeasons());
                metadata.put("numberOfEpisodes", series.getNumberOfEpisodes());
                metadata.put("seriesStatus", series.getSeriesStatus());
            }

            ClassPathResource resource = new ClassPathResource("prompts/verdict-generate.st");
            String template = new String(resource.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
            String prompt = template.replace("{metadata}", objectMapper.writeValueAsString(metadata));

            String raw = builder.build().prompt().user(prompt).call().content();
            if (raw == null || raw.isBlank()) return null;

            int start = raw.indexOf('{');
            int end = raw.lastIndexOf('}');
            String json = (start >= 0 && end > start) ? raw.substring(start, end + 1) : raw;
            JsonNode root = objectMapper.readTree(json);

            List<String> suitableFor = readStringList(root.path("suitableFor"), List.of(content.getOriginalLanguage() + " viewers"));
            List<String> strengths = readStringList(root.path("strengths"), List.of("Verified catalogue metadata highlights"));
            List<String> limitations = readStringList(root.path("limitations"), List.of("Generated strictly from available metadata"));

            return Verdict.builder()
                    .content(content)
                    .storytelling(root.path("storytelling").asText("Character and theme driven storytelling"))
                    .pacing(root.path("pacing").asText("Balanced pacing"))
                    .atmosphere(root.path("atmosphere").asText("Engaging tone"))
                    .complexity(root.path("complexity").asText("Moderate"))
                    .suitableFor(suitableFor)
                    .strengths(strengths)
                    .limitations(limitations)
                    .finalVerdict(root.path("finalVerdict").asText("Recommended based on verified StreamSphere metadata."))
                    .episodePacing(series != null ? nullIfBlank(root.path("episodePacing").asText(null)) : null)
                    .narrativeConsistency(series != null ? nullIfBlank(root.path("narrativeConsistency").asText(null)) : null)
                    .viewingCommitment(series != null ? nullIfBlank(root.path("viewingCommitment").asText(null)) : null)
                    .seriesStatus(series != null && series.getSeriesStatus() != null ? series.getSeriesStatus().name() : null)
                    .spoilerFree(true)
                    .sourceType(Verdict.SourceType.AI_GENERATED)
                    .basis("AVAILABLE_METADATA")
                    .modelName(aiModelName)
                    .promptVersion("verdict-v1")
                    .generatedAt(Instant.now())
                    .build();
        } catch (Exception ex) {
            log.warn("Spring AI verdict generation fell back to deterministic metadata mode: {}", ex.getMessage());
            return null;
        }
    }

    private List<String> readStringList(JsonNode node, List<String> fallback) {
        if (!node.isArray() || node.isEmpty()) return fallback;
        List<String> list = objectMapper.convertValue(node, new TypeReference<>() {});
        return list.isEmpty() ? fallback : list;
    }

    private String nullIfBlank(String s) {
        return (s == null || s.isBlank() || "null".equalsIgnoreCase(s)) ? null : s;
    }
}
