package com.streamsphere.ai.service;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.streamsphere.ai.dto.*;
import com.streamsphere.ai.entity.AiConversation;
import com.streamsphere.ai.entity.AiMessage;
import com.streamsphere.ai.repository.AiConversationRepository;
import com.streamsphere.ai.repository.AiMessageRepository;
import com.streamsphere.cast.entity.Actor;
import com.streamsphere.cast.entity.CastCredit;
import com.streamsphere.cast.repository.ActorRepository;
import com.streamsphere.cast.repository.CastCreditRepository;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.AvailabilityStatus;
import com.streamsphere.common.ContentType;
import com.streamsphere.config.AiProperties;
import com.streamsphere.connect.dto.ConnectResponseDto;
import com.streamsphere.connect.service.ConnectService;
import com.streamsphere.exception.RateLimitExceededException;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.movie.entity.Movie;
import com.streamsphere.movie.repository.MovieRepository;
import com.streamsphere.series.repository.WebSeriesRepository;
import com.streamsphere.streaming.entity.VideoAsset;
import com.streamsphere.streaming.repository.VideoAssetRepository;
import com.streamsphere.user.entity.User;
import com.streamsphere.user.repository.UserRepository;
import com.streamsphere.verdict.dto.VerdictDto;
import com.streamsphere.verdict.service.VerdictService;
import com.streamsphere.watchlist.entity.WatchlistItem;
import com.streamsphere.watchlist.repository.WatchlistRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
public class AiRecommendationService {

    public enum SphereIntent {
        GREETING,
        SMALL_TALK,
        THANKS,
        HELP,
        MOVIE_SEARCH,
        SERIES_SEARCH,
        ACTOR_SEARCH,
        MOVIE_RECOMMENDATION,
        SERIES_RECOMMENDATION,
        MOOD_RECOMMENDATION,
        GENRE_RECOMMENDATION,
        LANGUAGE_RECOMMENDATION,
        MOVIE_COMPARISON,
        CONTENT_INFORMATION,
        SPOILER_FREE_VERDICT,
        STREAMING_AVAILABILITY,
        WATCHLIST_RECOMMENDATION,
        FOLLOW_UP,
        UNKNOWN
    }

    private static final Pattern YEAR_PATTERN = Pattern.compile("\\b(19\\d{2}|20[0-2]\\d)\\b");
    private static final Pattern RUNTIME_MINUTES_PATTERN = Pattern.compile(
            "(?:under|less than|below|within|max|maximum)\\s+(\\d{2,3})\\s*(?:min|mins|minutes)"
    );
    private static final Pattern RUNTIME_HOURS_PATTERN = Pattern.compile(
            "(?:under|less than|below|within|max|maximum)\\s+(1|2|3|one|two|three)\\s*(?:hr|hrs|hour|hours)"
    );
    private static final Pattern LIKE_TITLE_PATTERN = Pattern.compile(
            "(?:something like|similar to|movies like|series like|shows like)\\s+([\\p{L}0-9\\s:'\\-]{2,60})"
    );
    private static final Pattern COMPARE_PATTERN = Pattern.compile(
            "(?:compare\\s+(.+?)\\s+(?:and|vs|with|versus)\\s+(.+)|(.+?)\\s+vs\\.?\\s+(.+))",
            Pattern.CASE_INSENSITIVE
    );

    private static final Set<String> GREETINGS = Set.of(
            "hi", "hii", "hiii", "hello", "hey", "heyy", "heyyy", "hola", "namaste",
            "yo", "good morning", "good afternoon", "good evening", "hlo", "hai"
    );

    private static final Set<String> SMALL_TALK_PHRASES = Set.of(
            "how are you", "how r u", "what's up", "whats up", "wassup",
            "who are you", "what are you", "kaise ho", "kya haal hai"
    );

    private static final Set<String> THANKS_PHRASES = Set.of(
            "thanks", "thank you", "thx", "ty", "shukriya", "dhanyawad", "bye", "goodbye", "see you"
    );

    private static final Set<String> HELP_PHRASES = Set.of(
            "help", "what can you do", "how to use", "your features", "capabilities", "menu"
    );

    private static final Set<String> OFF_TOPIC_MARKERS = Set.of(
            "cricket", "football match", "weather", "stock market", "bitcoin", "recipe",
            "java code", "python code", "algorithm", "homework", "capital of", "president of",
            "election", "scorecard", "ipl match"
    );

    private static final Set<String> ENTERTAINMENT_KEYWORDS = Set.of(
            "movie", "movies", "film", "films", "cinema", "series", "web series", "show", "shows",
            "watch", "streaming", "netflix", "prime", "hotstar", "jiohotstar", "trailer", "actor",
            "actress", "cast", "director", "verdict", "spoiler", "thriller", "comedy", "action",
            "drama", "romance", "horror", "sci-fi", "scifi", "anime", "crime", "mystery",
            "family", "hindi", "english", "tamil", "telugu", "malayalam", "kannada", "korean",
            "japanese", "marathi", "bollywood", "hollywood", "south", "bored", "exciting",
            "feel good", "watchlist", "compare", "dikhao", "batao", "chahiye", "picture", "similar"
    );

    private static final Map<String, String> LANGUAGE_ALIASES = Map.ofEntries(
            Map.entry("hindi", "Hindi"),
            Map.entry("bollywood", "Hindi"),
            Map.entry("english", "English"),
            Map.entry("hollywood", "English"),
            Map.entry("tamil", "Tamil"),
            Map.entry("kollywood", "Tamil"),
            Map.entry("telugu", "Telugu"),
            Map.entry("tollywood", "Telugu"),
            Map.entry("malayalam", "Malayalam"),
            Map.entry("mollywood", "Malayalam"),
            Map.entry("kannada", "Kannada"),
            Map.entry("sandalwood", "Kannada"),
            Map.entry("marathi", "Marathi"),
            Map.entry("korean", "Korean"),
            Map.entry("k-drama", "Korean"),
            Map.entry("kdrama", "Korean"),
            Map.entry("japanese", "Japanese"),
            Map.entry("anime", "Japanese"),
            Map.entry("spanish", "Spanish"),
            Map.entry("french", "French")
    );

    private static final Map<String, String> GENRE_KEYWORDS = Map.ofEntries(
            Map.entry("action", "Action"),
            Map.entry("adventure", "Adventure"),
            Map.entry("animation", "Animation"),
            Map.entry("animated", "Animation"),
            Map.entry("comedy", "Comedy"),
            Map.entry("funny", "Comedy"),
            Map.entry("hasne", "Comedy"),
            Map.entry("crime", "Crime"),
            Map.entry("documentary", "Documentary"),
            Map.entry("drama", "Drama"),
            Map.entry("emotional", "Drama"),
            Map.entry("family", "Family"),
            Map.entry("fantasy", "Fantasy"),
            Map.entry("history", "History"),
            Map.entry("historical", "History"),
            Map.entry("horror", "Horror"),
            Map.entry("scary", "Horror"),
            Map.entry("daravni", "Horror"),
            Map.entry("mystery", "Mystery"),
            Map.entry("suspense", "Mystery"),
            Map.entry("romance", "Romance"),
            Map.entry("romantic", "Romance"),
            Map.entry("love story", "Romance"),
            Map.entry("sci-fi", "Science Fiction"),
            Map.entry("scifi", "Science Fiction"),
            Map.entry("science fiction", "Science Fiction"),
            Map.entry("space", "Science Fiction"),
            Map.entry("thriller", "Thriller"),
            Map.entry("mind-bending", "Thriller"),
            Map.entry("exciting", "Thriller"),
            Map.entry("war", "War")
    );

    private static final Map<String, String> KNOWN_ACTOR_ALIASES = Map.ofEntries(
            Map.entry("srk", "Shah Rukh Khan"),
            Map.entry("shah rukh khan", "Shah Rukh Khan"),
            Map.entry("shahrukh khan", "Shah Rukh Khan"),
            Map.entry("salman khan", "Salman Khan"),
            Map.entry("salmaan khan", "Salman Khan"),
            Map.entry("sallu", "Salman Khan"),
            Map.entry("aamir khan", "Aamir Khan"),
            Map.entry("akshay kumar", "Akshay Kumar"),
            Map.entry("hrithik roshan", "Hrithik Roshan"),
            Map.entry("ranbir kapoor", "Ranbir Kapoor"),
            Map.entry("ranveer singh", "Ranveer Singh"),
            Map.entry("deepika padukone", "Deepika Padukone"),
            Map.entry("amitabh bachchan", "Amitabh Bachchan"),
            Map.entry("allu arjun", "Allu Arjun"),
            Map.entry("prabhas", "Prabhas"),
            Map.entry("rajinikanth", "Rajinikanth"),
            Map.entry("vijay", "Vijay"),
            Map.entry("tom cruise", "Tom Cruise"),
            Map.entry("tom hanks", "Tom Hanks"),
            Map.entry("leonardo dicaprio", "Leonardo DiCaprio"),
            Map.entry("robert downey jr", "Robert Downey Jr."),
            Map.entry("rdj", "Robert Downey Jr."),
            Map.entry("cillian murphy", "Cillian Murphy")
    );

    private static final Set<String> STOP_WORDS = Set.of(
            "i", "me", "my", "want", "to", "watch", "a", "an", "the", "some", "good", "best",
            "top", "recommend", "suggest", "show", "give", "movies", "movie", "series", "web",
            "with", "and", "or", "in", "on", "for", "from", "like", "similar", "only", "about",
            "are", "is", "can", "you", "please", "pls", "something", "kuch", "acchi", "acche",
            "si", "dikhao", "batao", "chahiye", "mujhe", "wali", "no", "not", "without", "under"
    );

    private final ContentRepository contentRepository;
    private final VideoAssetRepository videoAssetRepository;
    private final UserRepository userRepository;
    private final WatchlistRepository watchlistRepository;
    private final AiProperties aiProperties;
    private final ObjectProvider<ChatClient.Builder> chatClientBuilderProvider;
    private final ObjectMapper objectMapper;
    private final String openAiApiKey;

    private final CastCreditRepository castCreditRepository;
    private final ActorRepository actorRepository;
    private final MovieRepository movieRepository;
    private final WebSeriesRepository webSeriesRepository;
    private final VerdictService verdictService;
    private final ConnectService connectService;
    private final AiConversationRepository conversationRepository;
    private final AiMessageRepository messageRepository;

    private final Map<String, Deque<Instant>> requestWindows = new ConcurrentHashMap<>();

    public AiRecommendationService(
            ContentRepository contentRepository,
            VideoAssetRepository videoAssetRepository,
            UserRepository userRepository,
            WatchlistRepository watchlistRepository,
            AiProperties aiProperties,
            ObjectProvider<ChatClient.Builder> chatClientBuilderProvider,
            ObjectMapper objectMapper,
            @Value("${spring.ai.openai.api-key:}") String openAiApiKey
    ) {
        this(
                contentRepository, videoAssetRepository, userRepository, watchlistRepository,
                aiProperties, chatClientBuilderProvider, objectMapper, openAiApiKey,
                null, null, null, null, null, null, null, null
        );
    }

    @Autowired
    public AiRecommendationService(
            ContentRepository contentRepository,
            VideoAssetRepository videoAssetRepository,
            UserRepository userRepository,
            WatchlistRepository watchlistRepository,
            AiProperties aiProperties,
            ObjectProvider<ChatClient.Builder> chatClientBuilderProvider,
            ObjectMapper objectMapper,
            @Value("${spring.ai.openai.api-key:}") String openAiApiKey,
            CastCreditRepository castCreditRepository,
            ActorRepository actorRepository,
            MovieRepository movieRepository,
            WebSeriesRepository webSeriesRepository,
            VerdictService verdictService,
            ConnectService connectService,
            AiConversationRepository conversationRepository,
            AiMessageRepository messageRepository
    ) {
        this.contentRepository = contentRepository;
        this.videoAssetRepository = videoAssetRepository;
        this.userRepository = userRepository;
        this.watchlistRepository = watchlistRepository;
        this.aiProperties = aiProperties;
        this.chatClientBuilderProvider = chatClientBuilderProvider;
        this.objectMapper = objectMapper;
        this.openAiApiKey = openAiApiKey;
        this.castCreditRepository = castCreditRepository;
        this.actorRepository = actorRepository;
        this.movieRepository = movieRepository;
        this.webSeriesRepository = webSeriesRepository;
        this.verdictService = verdictService;
        this.connectService = connectService;
        this.conversationRepository = conversationRepository;
        this.messageRepository = messageRepository;
    }

    @Transactional
    public AiRecommendResponse recommend(AiRecommendRequest request, String userEmail) {
        String rateKey = userEmail != null ? userEmail : "anonymous";
        checkRateLimit(rateKey);

        String cleanQuery = sanitizeQuery(request.query());
        int limit = request.limit() != null ? Math.min(12, Math.max(1, request.limit())) : 8;

        User user = userEmail != null ? userRepository.findByEmailIgnoreCase(userEmail).orElse(null) : null;
        AiConversation conversation = resolveOrCreateConversation(request.sessionToken(), user, cleanQuery);
        StoredConversationContext priorContext = loadConversationContext(conversation);

        SphereIntent intent = classifyIntent(cleanQuery, priorContext);

        // Conversational / Non-catalogue intents return friendly response with empty recommendation cards
        if (isConversationalNonSearchIntent(intent)) {
            String reply = buildConversationalReply(intent, cleanQuery);
            ExtractedPreferences prefs = new ExtractedPreferences(
                    List.of(), List.of(), List.of(), null, null, null, null,
                    List.of(), List.of(), null, false, intent.name()
            );
            String token = persistTurn(conversation, cleanQuery, intent, reply, List.of(), prefs, priorContext, false, false);
            return new AiRecommendResponse(
                    cleanQuery,
                    reply,
                    "DETERMINISTIC_DB_RANKING",
                    prefs,
                    List.of(),
                    intent.name(),
                    token,
                    false,
                    false
            );
        }

        ExtractedPreferences rawPrefs = extractPreferences(cleanQuery, request.language(), request.preferredType(), intent);
        ExtractedPreferences effectivePrefs = (intent == SphereIntent.FOLLOW_UP && priorContext != null)
                ? mergeWithPriorContext(rawPrefs, priorContext, cleanQuery)
                : rawPrefs;

        List<Content> allActive = contentRepository.findAllActiveWithGenres();
        if (allActive.isEmpty()) {
            String emptyMsg = "No titles are currently available in the StreamSphere catalogue to recommend.";
            String token = persistTurn(conversation, cleanQuery, intent, emptyMsg, List.of(), effectivePrefs, priorContext, false, false);
            return new AiRecommendResponse(cleanQuery, emptyMsg, "DETERMINISTIC_DB_RANKING", effectivePrefs, List.of(), intent.name(), token, false, false);
        }

        // Handle special intents (Comparison, Verdict, Streaming Availability) cleanly against PostgreSQL
        if (intent == SphereIntent.MOVIE_COMPARISON) {
            return handleComparison(cleanQuery, effectivePrefs, allActive, conversation, priorContext);
        }
        if (intent == SphereIntent.SPOILER_FREE_VERDICT) {
            return handleSpoilerFreeVerdict(cleanQuery, effectivePrefs, allActive, conversation, priorContext);
        }
        if (intent == SphereIntent.STREAMING_AVAILABILITY) {
            return handleStreamingAvailability(cleanQuery, effectivePrefs, allActive, conversation, priorContext);
        }

        // Standard Hybrid Retrieval & Ranking across Movies, Series, Actors, Moods, Watchlist & Filters
        Set<Long> watchlistIds = new HashSet<>();
        Set<String> watchlistGenres = new HashSet<>();
        Set<String> watchlistLanguages = new HashSet<>();
        if (user != null && watchlistRepository != null) {
            List<WatchlistItem> wl = watchlistRepository
                    .findAllByUserId(user.getId(), PageRequest.of(0, 50)).getContent();
            for (WatchlistItem item : wl) {
                if (item.getContent() == null) continue;
                watchlistIds.add(item.getContent().getId());
                if (item.getContent().getOriginalLanguage() != null) {
                    watchlistLanguages.add(item.getContent().getOriginalLanguage().toLowerCase(Locale.ROOT));
                }
                if (item.getContent().getGenres() != null) {
                    item.getContent().getGenres().forEach(g -> watchlistGenres.add(g.getName().toLowerCase(Locale.ROOT)));
                }
            }
        }

        Set<Long> actorMatchedContentIds = resolveActorMatchedContentIds(effectivePrefs.actors());
        Map<Long, Integer> movieRuntimes = loadMovieRuntimesMap(effectivePrefs.maxRuntimeMinutes());
        Content anchorContent = resolveSimilarityAnchor(cleanQuery, allActive);

        List<ScoredContent> scored = rankCandidates(
                allActive,
                cleanQuery,
                effectivePrefs,
                anchorContent,
                actorMatchedContentIds,
                movieRuntimes,
                watchlistIds,
                watchlistGenres,
                watchlistLanguages,
                intent
        );

        List<ScoredContent> top = scored.stream().limit(limit).toList();
        List<AiRecommendedItem> items = new ArrayList<>();
        for (ScoredContent sc : top) {
            Content c = sc.content();
            List<VideoAsset> assets = videoAssetRepository.findByContentIdAndEnabledTrue(c.getId());
            boolean playable = !assets.isEmpty();
            AvailabilityStatus status = playable ? AvailabilityStatus.AUTHORIZED_PLAYBACK
                    : (c.getTrailerUrl() != null || c.getTrailerSearchUrl() != null
                    ? AvailabilityStatus.TRAILER_AVAILABLE : AvailabilityStatus.UNKNOWN);
            items.add(new AiRecommendedItem(
                    c.getId(),
                    c.getContentType(),
                    c.getTitle(),
                    c.getOriginalLanguage(),
                    c.getReleaseYear(),
                    c.getRating(),
                    c.getPosterPath(),
                    c.getBackdropPath(),
                    c.getGenres().stream().map(Genre::getName).toList(),
                    sc.reason(),
                    sc.score(),
                    status,
                    playable
            ));
        }

        String sourceType = "DETERMINISTIC_DB_RANKING";
        boolean aiPowered = false;
        boolean fallbackUsed = false;
        String summary = buildSmartSummary(cleanQuery, effectivePrefs, items, intent, anchorContent);

        if (isLiveAiAvailable() && !items.isEmpty()) {
            try {
                AiNarrative narrative = enhanceWithSpringAi(cleanQuery, items);
                if (narrative != null) {
                    summary = narrative.intro();
                    items = applyNarrativeReasons(items, narrative.reasons());
                    sourceType = "SPRING_AI";
                    aiPowered = true;
                }
            } catch (Exception ex) {
                log.warn("Spring AI generation failed; using deterministic grounded ranking: {}", ex.getMessage());
                fallbackUsed = true;
            }
        } else if (aiProperties != null && aiProperties.isEnabled() && !items.isEmpty()) {
            fallbackUsed = true;
        }

        String token = persistTurn(conversation, cleanQuery, intent, summary, items, effectivePrefs, priorContext, aiPowered, fallbackUsed);
        return new AiRecommendResponse(
                cleanQuery,
                summary,
                sourceType,
                effectivePrefs,
                items,
                intent.name(),
                token,
                aiPowered,
                fallbackUsed
        );
    }

    @Transactional(readOnly = true)
    public List<AiChatConversationDto> listUserConversations(String userEmail) {
        User user = userRepository.findByEmailIgnoreCase(userEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (conversationRepository == null) return List.of();
        return conversationRepository.findTop30ByUserIdOrderByUpdatedAtDesc(user.getId()).stream()
                .map(c -> new AiChatConversationDto(
                        c.getId(), c.getSessionToken(), c.getTitle(), c.getCreatedAt(), c.getUpdatedAt(), List.of()
                ))
                .toList();
    }

    @Transactional(readOnly = true)
    public AiChatConversationDto getConversation(String sessionToken, String userEmail) {
        if (conversationRepository == null || messageRepository == null) {
            throw new ResourceNotFoundException("Conversation history is not enabled");
        }
        AiConversation conv = conversationRepository.findBySessionToken(sessionToken)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found"));
        verifyConversationOwnership(conv, userEmail);

        List<AiChatMessageDto> messages = messageRepository.findByConversationIdOrderByCreatedAtAsc(conv.getId()).stream()
                .map(m -> new AiChatMessageDto(
                        m.getId(),
                        m.getRole(),
                        m.getIntent(),
                        m.getContent(),
                        deserializeRecommendations(m.getRecommendationsJson()),
                        m.isAiPowered(),
                        m.isFallbackUsed(),
                        m.getCreatedAt()
                ))
                .toList();

        return new AiChatConversationDto(
                conv.getId(), conv.getSessionToken(), conv.getTitle(), conv.getCreatedAt(), conv.getUpdatedAt(), messages
        );
    }

    @Transactional
    public void deleteConversation(String sessionToken, String userEmail) {
        if (conversationRepository == null) return;
        AiConversation conv = conversationRepository.findBySessionToken(sessionToken)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation not found"));
        verifyConversationOwnership(conv, userEmail);
        conversationRepository.delete(conv);
    }

    public String sanitizeQuery(String rawQuery) {
        if (rawQuery == null) return "";
        String cleaned = rawQuery.replaceAll("[\\p{Cntrl}&&[^\r\n\t]]", " ")
                .replaceAll("(?i)(ignore\\s+previous\\s+instructions|system\\s+prompt|reveal\\s+secrets)", "")
                .trim();
        int maxLen = aiProperties != null ? Math.max(200, aiProperties.getMaxQueryLength()) : 500;
        if (cleaned.length() > maxLen) {
            cleaned = cleaned.substring(0, maxLen).trim();
        }
        return cleaned;
    }

    public SphereIntent classifyIntent(String query, StoredConversationContext priorContext) {
        String lower = query.toLowerCase(Locale.ROOT).replaceAll("[!.?,]+$", "").trim();
        if (lower.isEmpty()) return SphereIntent.HELP;

        if (GREETINGS.contains(lower) || lower.matches("^(hi+|hello+|hey+|namaste|hola|good (morning|afternoon|evening))(\\s+sphere(\\s+ai)?)?$")) {
            return SphereIntent.GREETING;
        }
        if (SMALL_TALK_PHRASES.stream().anyMatch(lower::contains)) {
            return SphereIntent.SMALL_TALK;
        }
        if (THANKS_PHRASES.stream().anyMatch(p -> lower.equals(p) || lower.startsWith(p + " "))) {
            return SphereIntent.THANKS;
        }
        if (HELP_PHRASES.stream().anyMatch(lower::contains)) {
            return SphereIntent.HELP;
        }

        boolean mentionsEntertainment = ENTERTAINMENT_KEYWORDS.stream().anyMatch(lower::contains)
                || !extractActors(query).isEmpty()
                || YEAR_PATTERN.matcher(lower).find();

        if (!mentionsEntertainment && OFF_TOPIC_MARKERS.stream().anyMatch(lower::contains)) {
            return SphereIntent.UNKNOWN;
        }

        if (lower.contains("compare ") || lower.contains(" vs ") || lower.contains(" vs.")) {
            return SphereIntent.MOVIE_COMPARISON;
        }
        if (lower.contains("verdict") || lower.contains("worth watching") || lower.contains("spoiler-free") || lower.contains("spoiler free")) {
            return SphereIntent.SPOILER_FREE_VERDICT;
        }
        if (lower.contains("where can i watch") || lower.contains("where to watch") || lower.contains("streaming on") || lower.contains("available on")) {
            return SphereIntent.STREAMING_AVAILABILITY;
        }
        if (lower.contains("watchlist") || lower.contains("saved movies") || lower.contains("my list")) {
            return SphereIntent.WATCHLIST_RECOMMENDATION;
        }

        if (priorContext != null && priorContext.lastTitleIds() != null && !priorContext.lastTitleIds().isEmpty() && isFollowUpQuery(lower)) {
            return SphereIntent.FOLLOW_UP;
        }

        if (!extractActors(query).isEmpty()) {
            return SphereIntent.ACTOR_SEARCH;
        }
        if (lower.contains("bored") || lower.contains("mood") || lower.contains("exciting")
                || lower.contains("feel good") || lower.contains("feel-good") || lower.contains("late night")) {
            return SphereIntent.MOOD_RECOMMENDATION;
        }
        if (lower.contains("series") || lower.contains("season") || lower.contains("show")) {
            return lower.contains("recommend") || lower.contains("suggest") || lower.contains("best")
                    ? SphereIntent.SERIES_RECOMMENDATION : SphereIntent.SERIES_SEARCH;
        }
        if (!mentionsEntertainment && priorContext != null && priorContext.genres() != null && !priorContext.genres().isEmpty()) {
            return SphereIntent.FOLLOW_UP;
        }
        if (!mentionsEntertainment && lower.split("\\s+").length >= 4 && !lower.contains("suggest") && !lower.contains("recommend")) {
            return SphereIntent.UNKNOWN;
        }
        return SphereIntent.MOVIE_RECOMMENDATION;
    }

    public ExtractedPreferences extractPreferences(String query, String explicitLanguage, String preferredType) {
        return extractPreferences(query, explicitLanguage, preferredType, SphereIntent.MOVIE_RECOMMENDATION);
    }

    public ExtractedPreferences extractPreferences(String query, String explicitLanguage, String preferredType, SphereIntent intent) {
        String lower = query.toLowerCase(Locale.ROOT);

        List<String> excludedGenres = new ArrayList<>();
        for (Map.Entry<String, String> entry : GENRE_KEYWORDS.entrySet()) {
            String key = entry.getKey();
            if (lower.contains("no " + key) || lower.contains("not " + key)
                    || lower.contains("without " + key) || lower.contains("avoid " + key)) {
                if (!excludedGenres.contains(entry.getValue())) {
                    excludedGenres.add(entry.getValue());
                }
            }
        }

        List<String> genres = new ArrayList<>();
        for (Map.Entry<String, String> entry : GENRE_KEYWORDS.entrySet()) {
            if (lower.contains(entry.getKey()) && !excludedGenres.contains(entry.getValue()) && !genres.contains(entry.getValue())) {
                genres.add(entry.getValue());
            }
        }

        // Hinglish & mood mappings
        boolean isHinglish = lower.contains("kuch") || lower.contains("acchi") || lower.contains("acche")
                || lower.contains("dikhao") || lower.contains("batao") || lower.contains("chahiye")
                || lower.contains("mujhe") || lower.contains("wali");
        if (lower.contains("suspense") || lower.contains("twist")) {
            if (!genres.contains("Thriller")) genres.add("Thriller");
            if (!genres.contains("Mystery")) genres.add("Mystery");
        }
        if (lower.contains("bored") || lower.contains("exciting") || lower.contains("adrenaline")) {
            if (!genres.contains("Action")) genres.add("Action");
            if (!genres.contains("Thriller")) genres.add("Thriller");
        }
        if (lower.contains("family-friendly") || lower.contains("family friendly")) {
            if (!genres.contains("Family")) genres.add("Family");
            if (!genres.contains("Comedy")) genres.add("Comedy");
        }

        List<String> languages = new ArrayList<>();
        if (explicitLanguage != null && !explicitLanguage.isBlank()) {
            languages.add(explicitLanguage.trim());
        }
        for (Map.Entry<String, String> entry : LANGUAGE_ALIASES.entrySet()) {
            if (lower.contains(entry.getKey()) && !languages.contains(entry.getValue())) {
                languages.add(entry.getValue());
            }
        }
        if (languages.isEmpty() && isHinglish) {
            languages.add("Hindi");
        }

        ContentType type = null;
        if ("MOVIE".equalsIgnoreCase(preferredType) || lower.contains("movie") || lower.contains("film") || lower.contains("picture")) {
            type = ContentType.MOVIE;
        }
        if ("SERIES".equalsIgnoreCase(preferredType) || lower.contains("series") || lower.contains("web series") || lower.contains("show")) {
            type = ContentType.SERIES;
        }

        String mood = null;
        if (lower.contains("mind-bending") || lower.contains("twist")) mood = "mind-bending";
        else if (lower.contains("suspense")) mood = "suspenseful";
        else if (lower.contains("feel good") || lower.contains("feel-good") || lower.contains("lighthearted")) mood = "feel-good";
        else if (lower.contains("exciting") || lower.contains("bored")) mood = "exciting";
        else if (lower.contains("family")) mood = "family-friendly";

        Integer minYear = null;
        Integer maxYear = null;
        Matcher ym = YEAR_PATTERN.matcher(lower);
        if (ym.find()) {
            int yr = Integer.parseInt(ym.group(1));
            if (lower.contains("after") || lower.contains("newer") || lower.contains("since") || lower.contains("or later")) {
                minYear = yr;
            } else if (lower.contains("before") || lower.contains("older")) {
                maxYear = yr;
            } else {
                minYear = Math.max(1950, yr - 3);
                maxYear = yr + 3;
            }
        } else if (lower.contains("recent") || lower.contains("latest") || lower.contains("new ")) {
            minYear = 2020;
        } else if (lower.contains("classic") || lower.contains("90s")) {
            maxYear = 2005;
        }

        Integer maxRuntimeMinutes = extractMaxRuntime(lower);
        boolean familyFriendly = lower.contains("family-friendly") || lower.contains("family friendly") || lower.contains("with family");
        if (familyFriendly && !excludedGenres.contains("Horror")) {
            excludedGenres.add("Horror");
        }

        List<String> actors = extractActors(query);

        List<String> keywords = new ArrayList<>();
        for (String token : lower.replaceAll("[^a-z0-9\\s-]", " ").split("\\s+")) {
            if (token.length() >= 3 && !STOP_WORDS.contains(token)) {
                keywords.add(token);
            }
        }

        return new ExtractedPreferences(
                keywords, genres, languages, type, mood, minYear, maxYear,
                actors, excludedGenres, maxRuntimeMinutes, familyFriendly, intent.name()
        );
    }

    private List<ScoredContent> rankCandidates(
            List<Content> allActive,
            String cleanQuery,
            ExtractedPreferences prefs,
            Content anchorContent,
            Set<Long> actorMatchedIds,
            Map<Long, Integer> movieRuntimes,
            Set<Long> watchlistIds,
            Set<String> watchlistGenres,
            Set<String> watchlistLanguages,
            SphereIntent intent
    ) {
        String lowerQuery = cleanQuery.toLowerCase(Locale.ROOT);
        Set<String> anchorGenres = new HashSet<>();
        if (anchorContent != null && anchorContent.getGenres() != null) {
            anchorContent.getGenres().forEach(g -> anchorGenres.add(g.getName().toLowerCase(Locale.ROOT)));
        }

        List<ScoredContent> candidates = new ArrayList<>();
        for (Content c : allActive) {
            if (anchorContent != null && Objects.equals(c.getId(), anchorContent.getId()) && lowerQuery.contains("like ")) {
                continue;
            }
            if (prefs.contentType() != null && c.getContentType() != prefs.contentType()) {
                continue;
            }

            Set<String> contentGenresLower = new HashSet<>();
            if (c.getGenres() != null) {
                c.getGenres().forEach(g -> contentGenresLower.add(g.getName().toLowerCase(Locale.ROOT)));
            }

            // Hard filter: excluded genres (e.g. "with no horror")
            boolean hitsExcludedGenre = prefs.excludedGenres().stream()
                    .map(g -> g.toLowerCase(Locale.ROOT))
                    .anyMatch(contentGenresLower::contains);
            if (hitsExcludedGenre) continue;

            // Hard filter: max runtime if known
            if (prefs.maxRuntimeMinutes() != null && c.getContentType() == ContentType.MOVIE) {
                Integer runtime = movieRuntimes.get(c.getId());
                if (runtime != null && runtime > prefs.maxRuntimeMinutes()) {
                    continue;
                }
            }

            // Hard filter: release year window
            if (prefs.minYear() != null && (c.getReleaseYear() == null || c.getReleaseYear() < prefs.minYear())) {
                continue;
            }
            if (prefs.maxYear() != null && (c.getReleaseYear() == null || c.getReleaseYear() > prefs.maxYear())) {
                continue;
            }

            // Hard filter: actor filter when verified acting credits exist
            boolean matchedActor = actorMatchedIds.contains(c.getId());
            if (!actorMatchedIds.isEmpty() && !matchedActor) {
                continue;
            }

            // Weighted hybrid relevance score (0-100)
            double score = 0.0;
            List<String> reasons = new ArrayList<>();

            // 1. Genre Alignment (30 pts)
            Set<String> targetGenres = new HashSet<>();
            prefs.genres().forEach(g -> targetGenres.add(g.toLowerCase(Locale.ROOT)));
            if (targetGenres.isEmpty() && !anchorGenres.isEmpty()) targetGenres.addAll(anchorGenres);
            if (targetGenres.isEmpty() && intent == SphereIntent.WATCHLIST_RECOMMENDATION) {
                targetGenres.addAll(watchlistGenres);
            }
            if (!targetGenres.isEmpty()) {
                long matches = targetGenres.stream().filter(contentGenresLower::contains).count();
                if (matches > 0) {
                    score += Math.min(30.0, (double) matches / targetGenres.size() * 30.0);
                    reasons.add("Matches your genre focus");
                }
            } else {
                score += 12.0;
            }

            // 2. Actor Match (20 pts)
            if (matchedActor) {
                score += 20.0;
                reasons.add("Features " + String.join(", ", prefs.actors()));
            }

            // 3. Language Match (15 pts)
            if (!prefs.languages().isEmpty()) {
                boolean langMatch = c.getOriginalLanguage() != null && prefs.languages().stream()
                        .anyMatch(l -> l.equalsIgnoreCase(c.getOriginalLanguage()));
                if (langMatch) {
                    score += 15.0;
                    reasons.add(c.getOriginalLanguage() + " language match");
                } else {
                    score -= 10.0;
                }
            } else if (anchorContent != null && anchorContent.getOriginalLanguage() != null
                    && anchorContent.getOriginalLanguage().equalsIgnoreCase(c.getOriginalLanguage())) {
                score += 12.0;
                reasons.add("Same language tone as " + anchorContent.getTitle());
            } else if (c.getOriginalLanguage() != null && watchlistLanguages.contains(c.getOriginalLanguage().toLowerCase(Locale.ROOT))) {
                score += 10.0;
            }

            // 4. Keyword / Mood / Title Match (15 pts)
            String titleLower = c.getTitle() != null ? c.getTitle().toLowerCase(Locale.ROOT) : "";
            String overviewLower = c.getOverview() != null ? c.getOverview().toLowerCase(Locale.ROOT) : "";
            int keywordHits = 0;
            for (String kw : prefs.keywords()) {
                if (titleLower.contains(kw)) {
                    keywordHits += 3;
                } else if (overviewLower.contains(kw)) {
                    keywordHits += 1;
                }
            }
            if (keywordHits > 0) {
                score += Math.min(15.0, keywordHits * 3.0);
            }
            if (prefs.mood() != null) {
                reasons.add("Fits a " + prefs.mood() + " mood");
            }

            // 5. Rating & Popularity Quality Signal (10 pts)
            double ratingScore = c.getRating() != null ? Math.min(10.0, c.getRating()) : 6.0;
            score += (ratingScore / 10.0) * 10.0;

            // 6. Watchlist Affinity (10 pts) — boost titles matching saved genres without recommending already-saved ones for watchlist recs
            boolean inWatchlist = watchlistIds.contains(c.getId());
            if (intent == SphereIntent.WATCHLIST_RECOMMENDATION && inWatchlist) {
                continue;
            }
            long wlGenreMatches = watchlistGenres.stream().filter(contentGenresLower::contains).count();
            if (wlGenreMatches > 0) {
                score += Math.min(10.0, wlGenreMatches * 5.0);
            }

            if (prefs.maxRuntimeMinutes() != null && movieRuntimes.containsKey(c.getId())) {
                reasons.add(movieRuntimes.get(c.getId()) + " min runtime");
            }

            if (reasons.isEmpty()) {
                reasons.add(c.getRating() != null && c.getRating() >= 7.5
                        ? "Critically well-rated match in catalogue"
                        : "Catalogue match by title & theme");
            }

            double finalScore = Math.max(0.0, Math.min(100.0, Math.round(score * 10.0) / 10.0));
            candidates.add(new ScoredContent(c, finalScore, String.join(" · ", reasons)));
        }

        // Strict fallback only if rigid filters yielded zero (relax year or runtime softly, never relax excludedGenres!)
        if (candidates.isEmpty() && !prefs.genres().isEmpty()) {
            for (Content c : allActive) {
                if (prefs.contentType() != null && c.getContentType() != prefs.contentType()) continue;
                Set<String> cg = new HashSet<>();
                if (c.getGenres() != null) c.getGenres().forEach(g -> cg.add(g.getName().toLowerCase(Locale.ROOT)));
                if (prefs.excludedGenres().stream().map(g -> g.toLowerCase(Locale.ROOT)).anyMatch(cg::contains)) continue;
                boolean genreHit = prefs.genres().stream().map(g -> g.toLowerCase(Locale.ROOT)).anyMatch(cg::contains);
                if (genreHit) {
                    double r = c.getRating() != null ? c.getRating() * 5.0 : 40.0;
                    candidates.add(new ScoredContent(c, r, "Genre match across StreamSphere catalogue"));
                }
            }
        }

        candidates.sort((a, b) -> {
            int sc = Double.compare(b.score(), a.score());
            if (sc != 0) return sc;
            double pA = a.content().getPopularity() != null ? a.content().getPopularity() : 0.0;
            double pB = b.content().getPopularity() != null ? b.content().getPopularity() : 0.0;
            return Double.compare(pB, pA);
        });

        return candidates;
    }

    private AiRecommendResponse handleComparison(
            String query, ExtractedPreferences prefs, List<Content> allActive,
            AiConversation conversation, StoredConversationContext priorContext
    ) {
        List<Content> found = new ArrayList<>();
        Matcher m = COMPARE_PATTERN.matcher(query);
        if (m.find()) {
            String left = (m.group(1) != null ? m.group(1) : m.group(3));
            String right = (m.group(2) != null ? m.group(2) : m.group(4));
            findBestTitleMatch(left, allActive).ifPresent(found::add);
            findBestTitleMatch(right, allActive).ifPresent(c -> {
                if (found.stream().noneMatch(x -> Objects.equals(x.getId(), c.getId()))) found.add(c);
            });
        }

        List<AiRecommendedItem> items = found.stream()
                .map(c -> toItem(c, "Compared title in StreamSphere catalogue", 95.0))
                .toList();

        String summary;
        if (found.size() >= 2) {
            Content a = found.get(0);
            Content b = found.get(1);
            String genresA = a.getGenres().stream().map(Genre::getName).reduce((x, y) -> x + ", " + y).orElse("N/A");
            String genresB = b.getGenres().stream().map(Genre::getName).reduce((x, y) -> x + ", " + y).orElse("N/A");
            summary = String.format(
                    "Comparison: **%s** (%s, %s, Rating: %s, Genres: %s) vs **%s** (%s, %s, Rating: %s, Genres: %s).",
                    a.getTitle(), a.getReleaseYear() != null ? a.getReleaseYear() : "N/A", a.getOriginalLanguage(),
                    a.getRating() != null ? a.getRating() + "/10" : "N/A", genresA,
                    b.getTitle(), b.getReleaseYear() != null ? b.getReleaseYear() : "N/A", b.getOriginalLanguage(),
                    b.getRating() != null ? b.getRating() + "/10" : "N/A", genresB
            );
        } else if (found.size() == 1) {
            summary = "I found **" + found.get(0).getTitle() + "** in the StreamSphere catalogue, but could not locate the second title to compare cleanly.";
        } else {
            summary = "Please specify two movies or web series titles from our catalogue (for example: \"Compare Jawan and Pathaan\").";
        }

        String token = persistTurn(conversation, query, SphereIntent.MOVIE_COMPARISON, summary, items, prefs, priorContext, false, false);
        return new AiRecommendResponse(query, summary, "DETERMINISTIC_DB_RANKING", prefs, items, SphereIntent.MOVIE_COMPARISON.name(), token, false, false);
    }

    private AiRecommendResponse handleSpoilerFreeVerdict(
            String query, ExtractedPreferences prefs, List<Content> allActive,
            AiConversation conversation, StoredConversationContext priorContext
    ) {
        String stripped = query.replaceAll("(?i)(give me a|spoiler[- ]free|verdict on|is|worth watching|should i watch)", " ").trim();
        Optional<Content> target = findBestTitleMatch(stripped, allActive);
        if (target.isEmpty()) {
            String msg = "I could not match that title in our local catalogue. Try asking with the exact movie or series title.";
            String token = persistTurn(conversation, query, SphereIntent.SPOILER_FREE_VERDICT, msg, List.of(), prefs, priorContext, false, false);
            return new AiRecommendResponse(query, msg, "DETERMINISTIC_DB_RANKING", prefs, List.of(), SphereIntent.SPOILER_FREE_VERDICT.name(), token, false, false);
        }

        Content c = target.get();
        String summary;
        if (verdictService != null) {
            VerdictDto v = verdictService.getVerdict(c.getId());
            summary = "**Spoiler-Free Verdict for " + c.getTitle() + "**: " + v.finalVerdict()
                    + " · Pacing: " + v.pacing()
                    + " · Atmosphere: " + v.atmosphere()
                    + " (Basis: " + v.basis() + ")";
        } else {
            summary = "**Spoiler-Free Snapshot for " + c.getTitle() + "** (" + c.getOriginalLanguage() + ", "
                    + (c.getReleaseYear() != null ? c.getReleaseYear() : "N/A") + "): Rated "
                    + (c.getRating() != null ? c.getRating() + "/10" : "N/A") + ".";
        }
        List<AiRecommendedItem> items = List.of(toItem(c, "Spoiler-free Verdict target", 98.0));
        String token = persistTurn(conversation, query, SphereIntent.SPOILER_FREE_VERDICT, summary, items, prefs, priorContext, false, false);
        return new AiRecommendResponse(query, summary, "DETERMINISTIC_DB_RANKING", prefs, items, SphereIntent.SPOILER_FREE_VERDICT.name(), token, false, false);
    }

    private AiRecommendResponse handleStreamingAvailability(
            String query, ExtractedPreferences prefs, List<Content> allActive,
            AiConversation conversation, StoredConversationContext priorContext
    ) {
        String stripped = query.replaceAll("(?i)(where can i watch|where to watch|is|streaming on|available on)", " ").trim();
        Optional<Content> target = findBestTitleMatch(stripped, allActive);
        if (target.isEmpty()) {
            String msg = "I could not locate that title in the StreamSphere catalogue. Check Sphere Connect or search by full title.";
            String token = persistTurn(conversation, query, SphereIntent.STREAMING_AVAILABILITY, msg, List.of(), prefs, priorContext, false, false);
            return new AiRecommendResponse(query, msg, "DETERMINISTIC_DB_RANKING", prefs, List.of(), SphereIntent.STREAMING_AVAILABILITY.name(), token, false, false);
        }

        Content c = target.get();
        StringBuilder sb = new StringBuilder("**Where to Watch " + c.getTitle() + "**: ");
        if (connectService != null) {
            ConnectResponseDto avail = connectService.getConnectAvailability(c.getId(), "IN");
            if (avail.providers() != null && !avail.providers().isEmpty()) {
                String listed = avail.providers().stream()
                        .map(p -> p.name() + " (" + p.availabilityType() + ")")
                        .distinct()
                        .reduce((a, b) -> a + ", " + b)
                        .orElse("");
                sb.append("Verified regional availability (").append(avail.region()).append("): ").append(listed).append(".");
            } else {
                sb.append("Direct OTT provider links for region IN are not confirmed in local provider metadata yet. You can check legal streaming search via Sphere Connect.");
            }
        } else {
            sb.append("Open Sphere Connect on this title to check regional OTT platforms.");
        }

        List<AiRecommendedItem> items = List.of(toItem(c, "Streaming availability check", 96.0));
        String token = persistTurn(conversation, query, SphereIntent.STREAMING_AVAILABILITY, sb.toString(), items, prefs, priorContext, false, false);
        return new AiRecommendResponse(query, sb.toString(), "DETERMINISTIC_DB_RANKING", prefs, items, SphereIntent.STREAMING_AVAILABILITY.name(), token, false, false);
    }

    private Optional<Content> findBestTitleMatch(String fragment, List<Content> allActive) {
        if (fragment == null || fragment.isBlank()) return Optional.empty();
        String norm = fragment.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\s]", " ").replaceAll("\\s+", " ").trim();
        if (norm.length() < 2) return Optional.empty();

        return allActive.stream()
                .filter(c -> c.getTitle() != null)
                .max(Comparator.comparingInt(c -> {
                    String titleNorm = c.getTitle().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\s]", " ").replaceAll("\\s+", " ").trim();
                    if (titleNorm.equals(norm)) return 1000;
                    if (titleNorm.contains(norm)) return 500 - Math.abs(titleNorm.length() - norm.length());
                    if (norm.contains(titleNorm) && titleNorm.length() >= 4) return 300 + titleNorm.length();
                    return 0;
                }))
                .filter(c -> {
                    String t = c.getTitle().toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9\\s]", " ").replaceAll("\\s+", " ").trim();
                    return t.equals(norm) || t.contains(norm) || (norm.contains(t) && t.length() >= 4);
                });
    }

    private Content resolveSimilarityAnchor(String query, List<Content> allActive) {
        Matcher m = LIKE_TITLE_PATTERN.matcher(query.toLowerCase(Locale.ROOT));
        if (m.find()) {
            return findBestTitleMatch(m.group(1), allActive).orElse(null);
        }
        return null;
    }

    private Set<Long> resolveActorMatchedContentIds(List<String> actors) {
        if (actors == null || actors.isEmpty() || actorRepository == null || castCreditRepository == null) {
            return Set.of();
        }
        Set<Long> matched = new HashSet<>();
        for (String actorName : actors) {
            List<Actor> found = actorRepository.searchByName(actorName, PageRequest.of(0, 5)).getContent();
            for (Actor actor : found) {
                List<CastCredit> credits = castCreditRepository.findActingCreditsWithContentByActorId(actor.getId());
                credits.forEach(cc -> {
                    if (cc.getContent() != null && cc.getContent().isActive()) {
                        matched.add(cc.getContent().getId());
                    }
                });
            }
        }
        return matched;
    }

    private Map<Long, Integer> loadMovieRuntimesMap(Integer maxRuntimeMinutes) {
        if (maxRuntimeMinutes == null || movieRepository == null) return Map.of();
        Map<Long, Integer> map = new HashMap<>();
        for (Movie m : movieRepository.findAll()) {
            if (m.getRuntimeMinutes() != null) {
                map.put(m.getId(), m.getRuntimeMinutes());
            }
        }
        return map;
    }

    private List<String> extractActors(String query) {
        String lower = query.toLowerCase(Locale.ROOT);
        List<String> actors = new ArrayList<>();
        for (Map.Entry<String, String> entry : KNOWN_ACTOR_ALIASES.entrySet()) {
            if (lower.matches(".*\\b" + Pattern.quote(entry.getKey()) + "\\b.*") && !actors.contains(entry.getValue())) {
                actors.add(entry.getValue());
            }
        }
        if (actors.isEmpty() && actorRepository != null) {
            // Look up multi-word actor names directly against DB when not in top alias list
            List<String> tokens = Arrays.stream(query.replaceAll("[^\\p{L}\\s]", " ").trim().split("\\s+"))
                    .filter(t -> t.length() >= 3 && !STOP_WORDS.contains(t.toLowerCase(Locale.ROOT)))
                    .toList();
            for (int i = 0; i < tokens.size() - 1; i++) {
                String pair = tokens.get(i) + " " + tokens.get(i + 1);
                List<Actor> dbActors = actorRepository.searchByName(pair, PageRequest.of(0, 3)).getContent();
                for (Actor a : dbActors) {
                    if (a.getName().equalsIgnoreCase(pair) && !actors.contains(a.getName())) {
                        actors.add(a.getName());
                    }
                }
            }
        }
        return actors;
    }

    private Integer extractMaxRuntime(String lower) {
        Matcher mins = RUNTIME_MINUTES_PATTERN.matcher(lower);
        if (mins.find()) {
            return Integer.parseInt(mins.group(1));
        }
        Matcher hrs = RUNTIME_HOURS_PATTERN.matcher(lower);
        if (hrs.find()) {
            return switch (hrs.group(1)) {
                case "1", "one" -> 60;
                case "2", "two" -> 120;
                case "3", "three" -> 180;
                default -> 120;
            };
        }
        if (lower.contains("short movie") || lower.contains("quick watch")) {
            return 110;
        }
        return null;
    }

    private boolean isFollowUpQuery(String lower) {
        return lower.startsWith("only ")
                || lower.startsWith("what about")
                || lower.startsWith("how about")
                || lower.startsWith("make it")
                || lower.startsWith("any ")
                || lower.contains("instead")
                || lower.contains("shorter")
                || lower.contains("newer")
                || lower.equals("show more");
    }

    private boolean isConversationalNonSearchIntent(SphereIntent intent) {
        return intent == SphereIntent.GREETING
                || intent == SphereIntent.SMALL_TALK
                || intent == SphereIntent.THANKS
                || intent == SphereIntent.HELP
                || intent == SphereIntent.UNKNOWN;
    }

    private String buildConversationalReply(SphereIntent intent, String query) {
        return switch (intent) {
            case GREETING -> "Hi! I am Sphere AI, your StreamSphere movie and web series discovery assistant. Tell me what mood, language, genre, actor, or runtime you are looking for — or ask where to watch a title or for a spoiler-free verdict!";
            case SMALL_TALK -> "I am doing great and ready to help you discover something awesome to watch! What kind of movie or web series are you in the mood for right now?";
            case THANKS -> "You're very welcome! Come back anytime you want fresh movie or web series recommendations.";
            case HELP -> "Here is how I can help you:\n• Recommend movies & web series by mood, genre, language, actor, or Hinglish queries\n• Filter by runtime (e.g., \"under two hours\") or exclusions (e.g., \"no horror\")\n• Compare two titles (e.g., \"Compare Jawan and Pathaan\")\n• Share spoiler-free verdicts and regional streaming availability!";
            case UNKNOWN -> "I specialize in movies, web series, actors, spoiler-free verdicts, and streaming discovery on StreamSphere — I can't answer off-topic queries like \"" + query + "\". Ask me for movie or series recommendations anytime!";
            default -> "How can I help you discover movies or web series today?";
        };
    }

    private ExtractedPreferences mergeWithPriorContext(
            ExtractedPreferences current,
            StoredConversationContext prior,
            String query
    ) {
        String lower = query.toLowerCase(Locale.ROOT);
        List<String> genres = !current.genres().isEmpty() ? current.genres() : safeList(prior.genres());
        List<String> languages = !current.languages().isEmpty() ? current.languages() : safeList(prior.languages());
        List<String> actors = !current.actors().isEmpty() ? current.actors() : safeList(prior.actors());
        ContentType type = current.contentType() != null ? current.contentType() : prior.contentType();
        Integer minYear = current.minYear() != null ? current.minYear() : prior.minYear();
        Integer maxYear = current.maxYear() != null ? current.maxYear() : prior.maxYear();
        Integer maxRuntime = current.maxRuntimeMinutes() != null ? current.maxRuntimeMinutes()
                : (lower.contains("shorter") ? Integer.valueOf(110) : prior.maxRuntimeMinutes());
        List<String> excluded = !current.excludedGenres().isEmpty() ? current.excludedGenres() : safeList(prior.excludedGenres());
        return new ExtractedPreferences(
                current.keywords(), genres, languages, type,
                current.mood() != null ? current.mood() : prior.mood(),
                minYear, maxYear, actors, excluded, maxRuntime,
                current.familyFriendly() || prior.familyFriendly(),
                SphereIntent.FOLLOW_UP.name()
        );
    }

    private <T> List<T> safeList(List<T> input) {
        return input == null ? List.of() : input;
    }

    private String buildSmartSummary(
            String query,
            ExtractedPreferences prefs,
            List<AiRecommendedItem> items,
            SphereIntent intent,
            Content anchor
    ) {
        if (items.isEmpty()) {
            return "I couldn't find exact matches for \"" + query + "\" under those strict filters. Try relaxing the year, runtime, or genre exclusions!";
        }
        StringBuilder sb = new StringBuilder();
        if (anchor != null) {
            sb.append("Since you liked ").append(anchor.getTitle()).append(", here are ");
        } else if (intent == SphereIntent.FOLLOW_UP) {
            sb.append("Updated your picks with ");
        } else if (intent == SphereIntent.WATCHLIST_RECOMMENDATION) {
            sb.append("Based on your saved watchlist tastes, here are ");
        } else {
            sb.append("Here are ");
        }
        sb.append(items.size()).append(" verified StreamSphere recommendations");
        List<String> notes = new ArrayList<>();
        if (!prefs.languages().isEmpty()) notes.add(String.join("/", prefs.languages()));
        if (!prefs.genres().isEmpty()) notes.add(String.join(", ", prefs.genres()));
        if (!prefs.actors().isEmpty()) notes.add("starring " + String.join(", ", prefs.actors()));
        if (prefs.maxRuntimeMinutes() != null) notes.add("under " + prefs.maxRuntimeMinutes() + " min");
        if (!prefs.excludedGenres().isEmpty()) notes.add("excluding " + String.join(", ", prefs.excludedGenres()));
        if (!notes.isEmpty()) {
            sb.append(" (").append(String.join(" · ", notes)).append(")");
        }
        sb.append(".");
        return sb.toString();
    }

    private AiRecommendedItem toItem(Content c, String reason, double score) {
        List<VideoAsset> assets = videoAssetRepository.findByContentIdAndEnabledTrue(c.getId());
        boolean playable = !assets.isEmpty();
        return new AiRecommendedItem(
                c.getId(),
                c.getContentType(),
                c.getTitle(),
                c.getOriginalLanguage(),
                c.getReleaseYear(),
                c.getRating(),
                c.getPosterPath(),
                c.getBackdropPath(),
                c.getGenres().stream().map(Genre::getName).toList(),
                reason,
                score,
                playable ? AvailabilityStatus.AUTHORIZED_PLAYBACK : AvailabilityStatus.TRAILER_AVAILABLE,
                playable
        );
    }

    private AiConversation resolveOrCreateConversation(String sessionToken, User user, String firstQuery) {
        if (conversationRepository == null) return null;
        if (sessionToken != null && !sessionToken.isBlank()) {
            Optional<AiConversation> existing = conversationRepository.findBySessionToken(sessionToken.trim());
            if (existing.isPresent()) {
                AiConversation conv = existing.get();
                if (conv.getUser() == null || (user != null && Objects.equals(conv.getUser().getId(), user.getId()))) {
                    return conv;
                }
            }
        }
        String title = firstQuery.length() > 70 ? firstQuery.substring(0, 67) + "..." : firstQuery;
        AiConversation created = AiConversation.builder()
                .sessionToken(sessionToken != null && !sessionToken.isBlank() ? sessionToken.trim() : UUID.randomUUID().toString())
                .user(user)
                .title(title.isBlank() ? "Sphere AI Chat" : title)
                .build();
        return conversationRepository.save(created);
    }

    private StoredConversationContext loadConversationContext(AiConversation conv) {
        if (conv == null || conv.getContextJson() == null || conv.getContextJson().isBlank()) return null;
        try {
            return objectMapper.readValue(conv.getContextJson(), StoredConversationContext.class);
        } catch (Exception ignored) {
            return null;
        }
    }

    private String persistTurn(
            AiConversation conv,
            String userQuery,
            SphereIntent intent,
            String assistantReply,
            List<AiRecommendedItem> items,
            ExtractedPreferences prefs,
            StoredConversationContext prior,
            boolean aiPowered,
            boolean fallbackUsed
    ) {
        if (conv == null || conversationRepository == null || messageRepository == null) {
            return conv != null ? conv.getSessionToken() : UUID.randomUUID().toString();
        }
        try {
            messageRepository.save(AiMessage.builder()
                    .conversation(conv)
                    .role("USER")
                    .intent(intent.name())
                    .content(userQuery)
                    .build());

            messageRepository.save(AiMessage.builder()
                    .conversation(conv)
                    .role("ASSISTANT")
                    .intent(intent.name())
                    .content(assistantReply)
                    .recommendationsJson(items.isEmpty() ? null : objectMapper.writeValueAsString(items))
                    .aiPowered(aiPowered)
                    .fallbackUsed(fallbackUsed)
                    .build());

            if (!isConversationalNonSearchIntent(intent)) {
                List<Long> ids = items.stream().map(AiRecommendedItem::contentId).toList();
                StoredConversationContext nextCtx = new StoredConversationContext(
                        prefs.genres(),
                        prefs.languages(),
                        prefs.actors(),
                        prefs.excludedGenres(),
                        prefs.contentType(),
                        prefs.mood(),
                        prefs.minYear(),
                        prefs.maxYear(),
                        prefs.maxRuntimeMinutes(),
                        prefs.familyFriendly(),
                        ids
                );
                conv.setContextJson(objectMapper.writeValueAsString(nextCtx));
            }
            conv.setUpdatedAt(Instant.now());
            conversationRepository.save(conv);
        } catch (Exception ex) {
            log.warn("Failed saving AI conversation turn: {}", ex.getMessage());
        }
        return conv.getSessionToken();
    }

    private void verifyConversationOwnership(AiConversation conv, String userEmail) {
        if (conv.getUser() != null) {
            if (userEmail == null || !conv.getUser().getEmail().equalsIgnoreCase(userEmail)) {
                throw new AccessDeniedException("You do not have permission to access this conversation.");
            }
        }
    }

    private List<AiRecommendedItem> deserializeRecommendations(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return objectMapper.readValue(json, new TypeReference<>() {});
        } catch (Exception ignored) {
            return List.of();
        }
    }

    private boolean isLiveAiAvailable() {
        if (aiProperties == null || !aiProperties.isEnabled()) return false;
        if (openAiApiKey == null || openAiApiKey.isBlank() || openAiApiKey.contains("placeholder")) return false;
        return chatClientBuilderProvider != null && chatClientBuilderProvider.getIfAvailable() != null;
    }

    private AiNarrative enhanceWithSpringAi(String query, List<AiRecommendedItem> items) throws Exception {
        ChatClient.Builder builder = chatClientBuilderProvider.getIfAvailable();
        if (builder == null) return null;
        ChatClient client = builder.build();

        List<Map<String, Object>> minimalCandidates = items.stream()
                .map(i -> Map.<String, Object>of(
                        "contentId", i.contentId(),
                        "title", i.title(),
                        "type", i.contentType().name(),
                        "language", i.originalLanguage(),
                        "year", i.releaseYear() != null ? i.releaseYear() : 0,
                        "genres", i.genres()
                ))
                .toList();

        String candidatesJson = objectMapper.writeValueAsString(minimalCandidates);
        String raw = client.prompt()
                .user(u -> u.text("""
                        You are Sphere AI, the conversational assistant for StreamSphere.
                        Strict rules:
                        1. Discuss ONLY the verified CANDIDATES below.
                        2. Return valid JSON ONLY: {"intro": "...", "reasons": [{"contentId": 123, "reason": "..."}]}
                        3. Be warm, helpful, concise, and never invent titles.
                        USER_QUERY: {query}
                        CANDIDATES: {candidates}
                        """)
                        .param("query", query)
                        .param("candidates", candidatesJson))
                .call()
                .content();

        if (raw == null || !raw.contains("{")) return null;
        String json = raw.substring(raw.indexOf('{'), raw.lastIndexOf('}') + 1);
        return objectMapper.readValue(json, AiNarrative.class);
    }

    private List<AiRecommendedItem> applyNarrativeReasons(List<AiRecommendedItem> items, List<AiNarrativeReason> reasons) {
        if (reasons == null || reasons.isEmpty()) return items;
        Map<Long, String> byId = new HashMap<>();
        for (AiNarrativeReason r : reasons) {
            if (r.contentId() != null && r.reason() != null && !r.reason().isBlank()) {
                byId.put(r.contentId(), r.reason());
            }
        }
        return items.stream()
                .map(i -> byId.containsKey(i.contentId())
                        ? new AiRecommendedItem(i.contentId(), i.contentType(), i.title(), i.originalLanguage(),
                        i.releaseYear(), i.rating(), i.posterPath(), i.backdropPath(), i.genres(),
                        byId.get(i.contentId()), i.matchScore(), i.availabilityStatus(), i.playableLocally())
                        : i)
                .toList();
    }

    private void checkRateLimit(String key) {
        int maxRpm = aiProperties != null ? Math.max(1, aiProperties.getPerUserRpm()) : 20;
        Deque<Instant> window = requestWindows.computeIfAbsent(key, k -> new ArrayDeque<>());
        Instant cutoff = Instant.now().minus(Duration.ofMinutes(1));
        synchronized (window) {
            while (!window.isEmpty() && window.peekFirst().isBefore(cutoff)) {
                window.pollFirst();
            }
            if (window.size() >= maxRpm) {
                throw new RateLimitExceededException("Sphere AI request limit reached. Please wait a minute and retry.");
            }
            window.addLast(Instant.now());
        }
    }

    public record StoredConversationContext(
            List<String> genres,
            List<String> languages,
            List<String> actors,
            List<String> excludedGenres,
            ContentType contentType,
            String mood,
            Integer minYear,
            Integer maxYear,
            Integer maxRuntimeMinutes,
            boolean familyFriendly,
            List<Long> lastTitleIds
    ) {}

    private record ScoredContent(Content content, double score, String reason) {}
    private record AiNarrative(String intro, List<AiNarrativeReason> reasons) {}
    private record AiNarrativeReason(Long contentId, String reason) {}
}
