package com.streamsphere.integration;

import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.movie.entity.Movie;
import com.streamsphere.movie.repository.MovieRepository;
import com.streamsphere.security.JwtService;
import com.streamsphere.streaming.entity.VideoAsset;
import com.streamsphere.streaming.repository.VideoAssetRepository;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.asyncDispatch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.head;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class VideoStreamingIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ContentRepository contentRepository;
    @Autowired private MovieRepository movieRepository;
    @Autowired private VideoAssetRepository videoAssetRepository;
    @Autowired private JwtService jwtService;
    @Autowired private TransactionTemplate transactionTemplate;

    private Long publicAssetId;
    private Long authAssetId;
    private Long traversalAssetId;
    private long sampleFileLength;

    @BeforeAll
    void setupVideoAssets() throws Exception {
        Path sample = Path.of("./videos/playback-test.mp4");
        assertThat(Files.exists(sample)).isTrue();
        sampleFileLength = Files.size(sample);

        transactionTemplate.executeWithoutResult(status -> {
            Content c = contentRepository.save(Content.builder()
                    .externalSource("TEST_STREAM")
                    .externalId("stream-" + UUID.randomUUID())
                    .contentType(ContentType.MOVIE)
                    .title("StreamSphere Sample Feature")
                    .originalLanguage("English")
                    .releaseYear(2025)
                    .active(true)
                    .build());
            movieRepository.save(Movie.builder().content(c).runtimeMinutes(1).build());

            publicAssetId = videoAssetRepository.save(VideoAsset.builder()
                    .content(c)
                    .assetType(VideoAsset.AssetType.DEMO_VIDEO)
                    .storageType(VideoAsset.StorageType.LOCAL_FILE)
                    .storageKey("playback-test.mp4")
                    .mimeType("video/mp4")
                    .fileSize(sampleFileLength)
                    .authorizationStatus("AUTHORIZED")
                    .requiresAuth(false)
                    .enabled(true)
                    .build()).getId();

            authAssetId = videoAssetRepository.save(VideoAsset.builder()
                    .content(c)
                    .assetType(VideoAsset.AssetType.FULL_MOVIE)
                    .storageType(VideoAsset.StorageType.LOCAL_FILE)
                    .storageKey("playback-test.mp4")
                    .mimeType("video/mp4")
                    .fileSize(sampleFileLength)
                    .authorizationStatus("AUTHORIZED")
                    .requiresAuth(true)
                    .enabled(true)
                    .build()).getId();

            traversalAssetId = videoAssetRepository.save(VideoAsset.builder()
                    .content(c)
                    .assetType(VideoAsset.AssetType.DEMO_VIDEO)
                    .storageType(VideoAsset.StorageType.LOCAL_FILE)
                    .storageKey("../pom.xml")
                    .mimeType("video/mp4")
                    .authorizationStatus("AUTHORIZED")
                    .requiresAuth(false)
                    .enabled(true)
                    .build()).getId();
        });
    }

    @Test
    void streamsFullFileAndSupportsHead() throws Exception {
        MvcResult pending = mockMvc.perform(get("/api/stream/{id}", publicAssetId))
                .andExpect(request().asyncStarted())
                .andReturn();
        MvcResult full = mockMvc.perform(asyncDispatch(pending))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCEPT_RANGES, "bytes"))
                .andExpect(header().string(HttpHeaders.CONTENT_LENGTH, String.valueOf(sampleFileLength)))
                .andReturn();
        assertThat(full.getResponse().getContentAsByteArray()).hasSize((int) sampleFileLength);

        mockMvc.perform(head("/api/stream/{id}", publicAssetId))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCEPT_RANGES, "bytes"))
                .andExpect(header().string(HttpHeaders.CONTENT_LENGTH, String.valueOf(sampleFileLength)));
    }

    @Test
    void streamsPartialByteRangesAndRejectsUnsatisfiableRange() throws Exception {
        MvcResult first1kPending = mockMvc.perform(get("/api/stream/{id}", publicAssetId)
                        .header(HttpHeaders.RANGE, "bytes=0-1023"))
                .andExpect(request().asyncStarted())
                .andReturn();
        MvcResult first1k = mockMvc.perform(asyncDispatch(first1kPending))
                .andExpect(status().isPartialContent())
                .andExpect(header().string(HttpHeaders.CONTENT_RANGE, "bytes 0-1023/" + sampleFileLength))
                .andExpect(header().string(HttpHeaders.CONTENT_LENGTH, "1024"))
                .andReturn();
        assertThat(first1k.getResponse().getContentAsByteArray()).hasSize(1024);

        MvcResult suffixPending = mockMvc.perform(get("/api/stream/{id}", publicAssetId)
                        .header(HttpHeaders.RANGE, "bytes=-512"))
                .andExpect(request().asyncStarted())
                .andReturn();
        MvcResult suffix = mockMvc.perform(asyncDispatch(suffixPending))
                .andExpect(status().isPartialContent())
                .andExpect(header().string(HttpHeaders.CONTENT_LENGTH, "512"))
                .andReturn();
        assertThat(suffix.getResponse().getContentAsByteArray()).hasSize(512);

        mockMvc.perform(get("/api/stream/{id}", publicAssetId)
                        .header(HttpHeaders.RANGE, "bytes=99999999-"))
                .andExpect(status().isRequestedRangeNotSatisfiable())
                .andExpect(header().string(HttpHeaders.CONTENT_RANGE, "bytes */" + sampleFileLength));
    }

    @Test
    void enforcesAuthPlaybackTokenPathTraversalAndNotFound() throws Exception {
        mockMvc.perform(get("/api/stream/{id}", authAssetId))
                .andExpect(status().isForbidden());

        String playbackToken = jwtService.generatePlaybackToken(authAssetId, "viewer@streamsphere.local");
        mockMvc.perform(get("/api/stream/{id}", authAssetId)
                        .param("playbackToken", playbackToken)
                        .header(HttpHeaders.RANGE, "bytes=0-511"))
                .andExpect(status().isPartialContent())
                .andExpect(header().string(HttpHeaders.CONTENT_LENGTH, "512"));

        mockMvc.perform(get("/api/stream/{id}", traversalAssetId))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/stream/9999999"))
                .andExpect(status().isNotFound());
    }
}
