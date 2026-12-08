package com.streamsphere.series.controller;

import com.streamsphere.cast.dto.ActorSummaryDto;
import com.streamsphere.common.PagedResponse;
import com.streamsphere.series.dto.EpisodeDto;
import com.streamsphere.series.dto.SeasonDto;
import com.streamsphere.series.dto.SeriesDetailsDto;
import com.streamsphere.series.dto.SeriesSummaryDto;
import com.streamsphere.series.entity.SeriesStatus;
import com.streamsphere.series.service.SeriesService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequiredArgsConstructor
@Tag(name = "Web Series", description = "Verified web series catalogue, seasons, and episodes")
public class SeriesController {

    private final SeriesService seriesService;

    @GetMapping("/api/series")
    @Operation(summary = "Browse and filter paginated web series")
    public PagedResponse<SeriesSummaryDto> getSeries(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) String genre,
            @RequestParam(required = false) SeriesStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size,
            @RequestParam(defaultValue = "popularity,desc") String sort
    ) {
        return seriesService.getSeries(q, language, genre, status, page, size, sort);
    }

    @GetMapping("/api/series/{id}")
    public SeriesDetailsDto getSeriesById(@PathVariable Long id) {
        return seriesService.getSeriesById(id);
    }

    @GetMapping("/api/series/trending")
    public PagedResponse<SeriesSummaryDto> getTrending(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size
    ) {
        return seriesService.getSeries(null, null, null, null, page, size, "popularity,desc");
    }

    @GetMapping("/api/series/popular")
    public PagedResponse<SeriesSummaryDto> getPopular(
            @RequestParam(required = false) String language,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size
    ) {
        return seriesService.getSeries(null, language, null, null, page, size, "popularity,desc");
    }

    @GetMapping("/api/series/top-rated")
    public PagedResponse<SeriesSummaryDto> getTopRated(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "24") int size
    ) {
        return seriesService.getSeries(null, null, null, null, page, size, "rating,desc");
    }

    @GetMapping("/api/series/{id}/seasons")
    public List<SeasonDto> getSeasons(@PathVariable Long id) {
        return seriesService.getSeasons(id);
    }

    @GetMapping("/api/series/{id}/similar")
    public List<SeriesSummaryDto> getSimilar(@PathVariable Long id, @RequestParam(defaultValue = "8") int limit) {
        return seriesService.getSimilarSeries(id, limit);
    }

    @GetMapping("/api/series/{id}/cast")
    public List<ActorSummaryDto> getCast(@PathVariable Long id) {
        return seriesService.getSeriesById(id).castDetails();
    }

    @GetMapping("/api/seasons/{id}")
    public SeasonDto getSeasonById(@PathVariable Long id) {
        return seriesService.getSeasonById(id);
    }

    @GetMapping("/api/seasons/{id}/episodes")
    public List<EpisodeDto> getEpisodes(@PathVariable Long id) {
        return seriesService.getEpisodes(id);
    }

    @GetMapping("/api/episodes/{id}")
    public EpisodeDto getEpisodeById(@PathVariable Long id) {
        return seriesService.getEpisodeById(id);
    }
}
