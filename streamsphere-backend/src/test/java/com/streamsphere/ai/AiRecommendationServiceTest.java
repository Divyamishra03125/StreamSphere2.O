package com.streamsphere.ai;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.streamsphere.ai.dto.AiRecommendRequest;
import com.streamsphere.ai.dto.AiRecommendResponse;
import com.streamsphere.ai.service.AiRecommendationService;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.config.AiProperties;
import com.streamsphere.exception.RateLimitExceededException;
import com.streamsphere.streaming.repository.VideoAssetRepository;
import com.streamsphere.user.repository.UserRepository;
import com.streamsphere.watchlist.repository.WatchlistRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;

import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AiRecommendationServiceTest {

    @Mock private ContentRepository contentRepository;
    @Mock private VideoAssetRepository videoAssetRepository;
    @Mock private UserRepository userRepository;
    @Mock private WatchlistRepository watchlistRepository;
    @Mock private ObjectProvider<ChatClient.Builder> chatClientBuilderProvider;

    private AiProperties aiProperties;
    private AiRecommendationService service;

    @BeforeEach
    void setUp() {
        aiProperties = new AiProperties();
        aiProperties.setEnabled(false);
        aiProperties.setMaxQueryLength(300);
        aiProperties.setPerUserRpm(3);
        service = new AiRecommendationService(
                contentRepository,
                videoAssetRepository,
                userRepository,
                watchlistRepository,
                aiProperties,
                chatClientBuilderProvider,
                new ObjectMapper(),
                "disabled-placeholder-key"
        );
    }

    @Test
    void extractsPreferencesAndReturnsOnlyVerifiedCatalogueItems() {
        Genre thriller = Genre.builder().id(1L).name("Thriller").slug("thriller").build();
        Genre comedy = Genre.builder().id(2L).name("Comedy").slug("comedy").build();

        Content drishyam = Content.builder()
                .id(101L)
                .contentType(ContentType.MOVIE)
                .title("Drishyam")
                .originalLanguage("Hindi")
                .releaseYear(2015)
                .rating(8.2)
                .popularity(90.0)
                .overview("A suspense thriller about protecting a family.")
                .genres(Set.of(thriller))
                .active(true)
                .build();

        Content sitcom = Content.builder()
                .id(102L)
                .contentType(ContentType.SERIES)
                .title("Panchayat")
                .originalLanguage("Hindi")
                .releaseYear(2020)
                .rating(8.9)
                .popularity(88.0)
                .overview("Lighthearted rural comedy drama.")
                .genres(Set.of(comedy))
                .active(true)
                .build();

        when(contentRepository.findAllActiveWithGenres()).thenReturn(List.of(drishyam, sitcom));
        when(videoAssetRepository.findByContentIdAndEnabledTrue(anyLong())).thenReturn(List.of());

        AiRecommendResponse response = service.recommend(
                new AiRecommendRequest("Hindi suspense thriller movie", null, null, 5), null);

        assertThat(response.sourceType()).isEqualTo("DETERMINISTIC_DB_RANKING");
        assertThat(response.extractedPreferences().languages()).contains("Hindi");
        assertThat(response.extractedPreferences().genres()).contains("Thriller");
        assertThat(response.extractedPreferences().contentType()).isEqualTo(ContentType.MOVIE);
        assertThat(response.recommendations()).hasSize(1);
        assertThat(response.recommendations().get(0).contentId()).isEqualTo(101L);
        assertThat(response.recommendations().get(0).title()).isEqualTo("Drishyam");
    }

    @Test
    void enforcesPerUserRateLimit() {
        when(contentRepository.findAllActiveWithGenres()).thenReturn(List.of());
        AiRecommendRequest req = new AiRecommendRequest("action movie", null, null, 5);

        service.recommend(req, "user@example.com");
        service.recommend(req, "user@example.com");
        service.recommend(req, "user@example.com");

        assertThatThrownBy(() -> service.recommend(req, "user@example.com"))
                .isInstanceOf(RateLimitExceededException.class);
    }

    @Test
    void handlesGreetingsSmallTalkAndOffTopicWithoutFakeMovieCards() {
        AiRecommendResponse hi = service.recommend(new AiRecommendRequest("Hii", null, null, 5), null);
        assertThat(hi.intent()).isEqualTo("GREETING");
        assertThat(hi.recommendations()).isEmpty();
        assertThat(hi.summary()).contains("Sphere AI");

        AiRecommendResponse smallTalk = service.recommend(new AiRecommendRequest("How are you?", null, null, 5), null);
        assertThat(smallTalk.intent()).isEqualTo("SMALL_TALK");
        assertThat(smallTalk.recommendations()).isEmpty();

        AiRecommendResponse offTopic = service.recommend(
                new AiRecommendRequest("Who won yesterday's cricket match?", null, null, 5), null);
        assertThat(offTopic.intent()).isEqualTo("UNKNOWN");
        assertThat(offTopic.recommendations()).isEmpty();
    }

    @Test
    void excludesForbiddenGenresAndSupportsHinglishQueries() {
        Genre thriller = Genre.builder().id(1L).name("Thriller").slug("thriller").build();
        Genre horror = Genre.builder().id(3L).name("Horror").slug("horror").build();

        Content cleanThriller = Content.builder()
                .id(201L).contentType(ContentType.MOVIE).title("Andhadhun")
                .originalLanguage("Hindi").releaseYear(2018).rating(8.3).popularity(92.0)
                .overview("A blind pianist becomes entangled in a suspense mystery.")
                .genres(Set.of(thriller)).active(true).build();

        Content horrorThriller = Content.builder()
                .id(202L).contentType(ContentType.MOVIE).title("Bhoot")
                .originalLanguage("Hindi").releaseYear(2020).rating(6.5).popularity(70.0)
                .overview("A haunted ship suspense horror thriller.")
                .genres(Set.of(thriller, horror)).active(true).build();

        when(contentRepository.findAllActiveWithGenres()).thenReturn(List.of(cleanThriller, horrorThriller));
        when(videoAssetRepository.findByContentIdAndEnabledTrue(anyLong())).thenReturn(List.of());

        AiRecommendResponse noHorror = service.recommend(
                new AiRecommendRequest("Good suspense movies with no horror", null, null, 5), null);
        assertThat(noHorror.extractedPreferences().excludedGenres()).contains("Horror");
        assertThat(noHorror.recommendations()).extracting(r -> r.title()).containsExactly("Andhadhun");

        AiRecommendResponse hinglish = service.recommend(
                new AiRecommendRequest("Kuch acchi si thriller movie dikhao", null, null, 5), null);
        assertThat(hinglish.extractedPreferences().languages()).contains("Hindi");
        assertThat(hinglish.extractedPreferences().genres()).contains("Thriller");
        assertThat(hinglish.recommendations()).isNotEmpty();
    }
}
