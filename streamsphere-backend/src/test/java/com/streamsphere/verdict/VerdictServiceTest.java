package com.streamsphere.verdict;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.catalogue.repository.ContentRepository;
import com.streamsphere.common.ContentType;
import com.streamsphere.config.AiProperties;
import com.streamsphere.exception.ResourceNotFoundException;
import com.streamsphere.series.entity.SeriesStatus;
import com.streamsphere.series.entity.WebSeries;
import com.streamsphere.series.repository.WebSeriesRepository;
import com.streamsphere.verdict.dto.VerdictDto;
import com.streamsphere.verdict.entity.Verdict;
import com.streamsphere.verdict.repository.VerdictRepository;
import com.streamsphere.verdict.service.VerdictService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.beans.factory.ObjectProvider;

import java.util.Optional;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VerdictServiceTest {

    @Mock private VerdictRepository verdictRepository;
    @Mock private ContentRepository contentRepository;
    @Mock private WebSeriesRepository webSeriesRepository;
    @Mock private ObjectProvider<ChatClient.Builder> chatClientBuilderProvider;

    private VerdictService verdictService;

    @BeforeEach
    void setUp() {
        AiProperties props = new AiProperties();
        props.setEnabled(false);
        verdictService = new VerdictService(
                verdictRepository, contentRepository, webSeriesRepository, props,
                chatClientBuilderProvider, new ObjectMapper(), "disabled-placeholder-key", "gpt-4o-mini");
    }

    @Test
    void generatesSpoilerFreeMetadataVerdictForSeries() {
        Genre crime = Genre.builder().id(1L).name("Crime").slug("crime").build();
        Content content = Content.builder()
                .id(55L)
                .contentType(ContentType.SERIES)
                .title("Mirzapur")
                .originalLanguage("Hindi")
                .releaseYear(2018)
                .rating(8.4)
                .genres(Set.of(crime))
                .active(true)
                .build();
        WebSeries ws = WebSeries.builder()
                .id(55L)
                .content(content)
                .numberOfSeasons(3)
                .numberOfEpisodes(29)
                .seriesStatus(SeriesStatus.RETURNING)
                .build();

        when(contentRepository.findByIdAndActiveTrue(55L)).thenReturn(Optional.of(content));
        when(verdictRepository.findTopByContentIdOrderByGeneratedAtDesc(55L)).thenReturn(Optional.empty());
        when(webSeriesRepository.findDetailedById(55L)).thenReturn(Optional.of(ws));
        when(verdictRepository.save(any(Verdict.class))).thenAnswer(inv -> {
            Verdict v = inv.getArgument(0);
            v.setId(9L);
            return v;
        });

        VerdictDto dto = verdictService.getVerdict(55L);
        assertThat(dto.spoilerFree()).isTrue();
        assertThat(dto.basis()).isEqualTo("AVAILABLE_METADATA");
        assertThat(dto.sourceType()).isEqualTo(Verdict.SourceType.DEMO);
        assertThat(dto.viewingCommitment()).contains("3 seasons").contains("29 episodes");
        assertThat(dto.seriesStatus()).isEqualTo("RETURNING");
    }

    @Test
    void throwsNotFoundForMissingContent() {
        when(contentRepository.findByIdAndActiveTrue(9999L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> verdictService.getVerdict(9999L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
