package com.streamsphere.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.streamsphere.catalogue.service.CatalogueImportService;
import com.streamsphere.movie.repository.MovieRepository;
import com.streamsphere.series.repository.EpisodeRepository;
import com.streamsphere.series.repository.SeasonRepository;
import com.streamsphere.series.repository.WebSeriesRepository;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestInstance;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.HashSet;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class CatalogueAcceptanceIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private CatalogueImportService catalogueImportService;
    @Autowired private MovieRepository movieRepository;
    @Autowired private WebSeriesRepository webSeriesRepository;
    @Autowired private SeasonRepository seasonRepository;
    @Autowired private EpisodeRepository episodeRepository;

    @BeforeAll
    void seedVerifiedCatalogueOnce() {
        if (movieRepository.count() < 1200) {
            catalogueImportService.importBundledCatalogue();
        }
    }

    @Test
    void bundledCatalogueSeedsFullVerifiedCounts() {
        assertThat(movieRepository.count()).isGreaterThanOrEqualTo(1200L);
        assertThat(webSeriesRepository.count()).isGreaterThanOrEqualTo(430L);
        assertThat(seasonRepository.count()).isGreaterThan(500L);
        assertThat(episodeRepository.count()).isGreaterThan(5000L);
    }

    @Test
    void moviesPaginationIsDeterministicAndNonOverlapping() throws Exception {
        MvcResult page0Res = mockMvc.perform(get("/api/movies?page=0&size=24"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").isNumber())
                .andReturn();
        MvcResult page1Res = mockMvc.perform(get("/api/movies?page=1&size=24"))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode page0 = objectMapper.readTree(page0Res.getResponse().getContentAsString());
        JsonNode page1 = objectMapper.readTree(page1Res.getResponse().getContentAsString());
        assertThat(page0.get("totalElements").asLong()).isGreaterThanOrEqualTo(1200L);
        assertThat(page0.get("content")).hasSize(24);
        assertThat(page1.get("content")).hasSize(24);

        Set<Long> p0Ids = new HashSet<>();
        page0.get("content").forEach(n -> p0Ids.add(n.get("id").asLong()));
        page1.get("content").forEach(n -> assertThat(p0Ids).doesNotContain(n.get("id").asLong()));
    }

    @Test
    void hindiCatalogueFilterAndSeriesDetailsReturnVerifiedData() throws Exception {
        mockMvc.perform(get("/api/movies?language=Hindi&page=0&size=12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(org.hamcrest.Matchers.greaterThan(0)))
                .andExpect(jsonPath("$.content[0].language").value("Hindi"));

        MvcResult seriesList = mockMvc.perform(get("/api/series?page=0&size=5"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(org.hamcrest.Matchers.greaterThanOrEqualTo(430)))
                .andReturn();

        long firstSeriesId = objectMapper.readTree(seriesList.getResponse().getContentAsString())
                .get("content").get(0).get("id").asLong();

        mockMvc.perform(get("/api/series/{id}", firstSeriesId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(firstSeriesId))
                .andExpect(jsonPath("$.seasons").isArray());
    }

    @Test
    void partialActorSearchAndFilmographyDeduplicatesCredits() throws Exception {
        MvcResult actorSearch = mockMvc.perform(get("/api/actors/search?q=salman"))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode results = objectMapper.readTree(actorSearch.getResponse().getContentAsString()).get("results");
        assertThat(results.isArray()).isTrue();
        assertThat(results.size()).isGreaterThan(0);

        String slugOrId = results.get(0).get("slug").asText();
        MvcResult creditsRes = mockMvc.perform(get("/api/actors/{id}/credits", slugOrId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.actorName").isString())
                .andReturn();

        JsonNode items = objectMapper.readTree(creditsRes.getResponse().getContentAsString())
                .get("content");
        assertThat(items.isArray()).isTrue();
        assertThat(items.size()).isGreaterThan(0);

        Set<Long> seenIds = new HashSet<>();
        items.forEach(item -> {
            long cid = item.get("id").asLong();
            assertThat(seenIds.add(cid)).as("Duplicate credit ID %s for actor %s", cid, slugOrId).isTrue();
        });
    }

    @Test
    void unifiedSearchVerdictConnectAndAiReturnGroundedResponses() throws Exception {
        MvcResult searchRes = mockMvc.perform(get("/api/search").queryParam("q", "3 Idiots"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.results").isArray())
                .andReturn();

        JsonNode results = objectMapper.readTree(searchRes.getResponse().getContentAsString()).get("results");
        assertThat(results.size()).isGreaterThan(0);
        long movieId = results.get(0).get("id").asLong();

        mockMvc.perform(get("/api/verdicts/{id}", movieId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.spoilerFree").value(true))
                .andExpect(jsonPath("$.data.basis").value("AVAILABLE_METADATA"));

        mockMvc.perform(get("/api/connect/{id}?region=IN", movieId))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.region").value("IN"));

        mockMvc.perform(post("/api/ai/recommend")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"query\":\"Hindi thriller or drama movie\",\"limit\":5}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.recommendations").isArray())
                .andExpect(jsonPath("$.data.recommendations[0].contentId").isNumber());

        mockMvc.perform(get("/api/movies/99999999"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("CONTENT_NOT_FOUND"));
    }
}
