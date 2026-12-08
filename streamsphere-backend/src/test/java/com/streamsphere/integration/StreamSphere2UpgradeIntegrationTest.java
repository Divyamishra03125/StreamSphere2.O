package com.streamsphere.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.streamsphere.catalogue.service.CatalogueImportService;
import com.streamsphere.movie.repository.MovieRepository;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestInstance(TestInstance.Lifecycle.PER_CLASS)
class StreamSphere2UpgradeIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private CatalogueImportService catalogueImportService;
    @Autowired private MovieRepository movieRepository;

    @BeforeAll
    void ensureSeeded() {
        if (movieRepository.count() < 1200) {
            catalogueImportService.importBundledCatalogue();
        }
    }

    @Test
    void sphereCastResolvesFullActorCreditsAliasesAndTypos() throws Exception {
        // 1. Alias "SRK" -> Shah Rukh Khan with full PostgreSQL acting credits
        MvcResult srkSearch = mockMvc.perform(get("/api/actors/search?q=SRK"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode srkJson = objectMapper.readTree(srkSearch.getResponse().getContentAsString());
        assertThat(srkJson.get("results")).isNotEmpty();
        long srkId = srkJson.get("results").get(0).get("id").asLong();
        assertThat(srkJson.get("results").get(0).get("titleCount").asLong()).isGreaterThanOrEqualTo(10L);

        // 2. Typo "Salmaan Khan" -> Salman Khan with full filmography credits
        MvcResult salmanSearch = mockMvc.perform(get("/api/actors/search?q=Salmaan Khan"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode salmanJson = objectMapper.readTree(salmanSearch.getResponse().getContentAsString());
        assertThat(salmanJson.get("results")).isNotEmpty();
        assertThat(salmanJson.get("results").get(0).get("name").asText()).isEqualTo("Salman Khan");
        long salmanId = salmanJson.get("results").get(0).get("id").asLong();

        MvcResult creditsRes = mockMvc.perform(get("/api/actors/" + salmanId + "/credits?size=60"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode credits = objectMapper.readTree(creditsRes.getResponse().getContentAsString());
        assertThat(credits.get("totalElements").asLong()).isGreaterThanOrEqualTo(15L);
        assertThat(credits.get("moviesInCatalogueCount").asLong()).isGreaterThanOrEqualTo(15L);
        assertThat(srkId).isPositive();
    }

    @Test
    void sphereAiChatHandlesGreetingsActorSearchAndMultiTurnFollowUps() throws Exception {
        // Greeting -> zero fake movie cards
        MvcResult hiRes = mockMvc.perform(post("/api/ai/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"query\":\"Hii\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.intent").value("GREETING"))
                .andReturn();
        JsonNode hiData = objectMapper.readTree(hiRes.getResponse().getContentAsString()).get("data");
        assertThat(hiData.get("recommendations")).isEmpty();
        String sessionToken = hiData.get("sessionToken").asText();
        assertThat(sessionToken).isNotBlank();

        // Actor recommendation + follow-up refinement preserving session context
        MvcResult actorTurn = mockMvc.perform(post("/api/ai/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"query\":\"Best Shah Rukh Khan movies\",\"sessionToken\":\"" + sessionToken + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode actorData = objectMapper.readTree(actorTurn.getResponse().getContentAsString()).get("data");
        assertThat(actorData.get("recommendations")).isNotEmpty();

        MvcResult followUp = mockMvc.perform(post("/api/ai/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"query\":\"Only comedy movies\",\"sessionToken\":\"" + sessionToken + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode followData = objectMapper.readTree(followUp.getResponse().getContentAsString()).get("data");
        assertThat(followData.get("recommendations")).isNotEmpty();
    }

    @Test
    void popularVerdictsSearchSuggestionsAndAdminMetadataQualityEndpointsWork() throws Exception {
        mockMvc.perform(get("/api/verdicts/popular?limit=12"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(12));

        // Typo tolerance in unified search + grouped suggestions
        mockMvc.perform(get("/api/search/suggestions?q=SRK"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.actors[0].name").value("Shah Rukh Khan"));

        mockMvc.perform(get("/api/recommendations?limit=8"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(8));

        // Admin security boundary check (non-admin denied)
        mockMvc.perform(get("/api/admin/stats").with(user("user@test.local").roles("USER")))
                .andExpect(status().isForbidden());

        // Admin endpoints return verified PostgreSQL metrics cleanly
        mockMvc.perform(get("/api/admin/stats").with(user("admin@streamsphere.local").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalMovies").isNumber())
                .andExpect(jsonPath("$.data.totalSeries").isNumber())
                .andExpect(jsonPath("$.data.totalActors").isNumber());

        mockMvc.perform(get("/api/admin/catalogue/metadata-quality").with(user("admin@streamsphere.local").roles("ADMIN")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.placeholderSynopsesCount").value(0));
    }
}
