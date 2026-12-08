package com.streamsphere.series.dto;

import com.streamsphere.cast.dto.ActorSummaryDto;
import com.streamsphere.cast.entity.CastCredit;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.common.AvailabilityStatus;
import com.streamsphere.series.entity.Episode;
import com.streamsphere.series.entity.Season;
import com.streamsphere.series.entity.WebSeries;
import com.streamsphere.streaming.entity.VideoAsset;
import lombok.RequiredArgsConstructor;
import org.modelmapper.ModelMapper;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class SeriesMapper {

    private final ModelMapper modelMapper;

    public SeriesSummaryDto toSummary(WebSeries ws, List<CastCredit> credits) {
        Content c = ws.getContent();
        return new SeriesSummaryDto(
                c.getId(),
                c.getExternalId(),
                "TMDB".equals(c.getExternalSource()) ? c.getExternalId() : null,
                c.getContentType(),
                c.getTitle(),
                c.getOriginalTitle(),
                c.getOverview(),
                c.getOverview(),
                c.getOriginalLanguage(),
                c.getReleaseYear(),
                ws.getSeriesStatus(),
                ws.getNumberOfSeasons(),
                ws.getNumberOfEpisodes(),
                ws.getCreator(),
                ws.getCreator(),
                c.getPosterPath(),
                c.getBackdropPath(),
                c.getRating(),
                c.getRatingSource(),
                c.getPopularity(),
                c.getTrailerUrl(),
                c.getTrailerSearchUrl(),
                c.getLegalWatchUrl(),
                c.getLegalWatchSearchUrl(),
                resolveStatus(c),
                c.getGenres().stream().map(Genre::getName).toList(),
                credits.stream().map(cc -> cc.getActor().getName()).toList()
        );
    }

    public SeriesDetailsDto toDetails(WebSeries ws, List<CastCredit> credits, List<SeasonDto> seasons) {
        Content c = ws.getContent();
        List<ActorSummaryDto> castDetails = credits.stream()
                .map(cc -> ActorSummaryDto.from(cc.getActor(), cc.getCharacterName()))
                .toList();

        return new SeriesDetailsDto(
                c.getId(),
                c.getExternalSource(),
                c.getExternalId(),
                c.getImdbId(),
                c.getContentType(),
                c.getTitle(),
                c.getOriginalTitle(),
                c.getOverview(),
                c.getOverview(),
                c.getOriginalLanguage(),
                c.getReleaseYear(),
                ws.getSeriesStatus(),
                ws.getNumberOfSeasons(),
                ws.getNumberOfEpisodes(),
                ws.getCreator(),
                ws.getCreator(),
                c.getPosterPath(),
                c.getBackdropPath(),
                c.getRating(),
                c.getVoteCount(),
                c.getRatingSource(),
                c.getPopularity(),
                c.getTrailerUrl(),
                c.getTrailerSearchUrl(),
                c.getLegalWatchUrl(),
                c.getLegalWatchSearchUrl(),
                resolveStatus(c),
                c.getGenres().stream().map(Genre::getName).toList(),
                castDetails,
                castDetails.stream().map(ActorSummaryDto::name).toList(),
                seasons
        );
    }

    public SeasonDto toSeasonDto(Season s, List<EpisodeDto> episodes) {
        SeasonDto dto = modelMapper.map(s, SeasonDto.class);
        dto.setEpisodeCount(s.getEpisodeCount() != null ? s.getEpisodeCount() : episodes.size());
        dto.setEpisodes(episodes);
        return dto;
    }

    public EpisodeDto toEpisodeDto(Episode e, VideoAsset authorizedAsset) {
        EpisodeDto dto = modelMapper.map(e, EpisodeDto.class);
        String url = null;
        AvailabilityStatus status = AvailabilityStatus.UNAVAILABLE;
        if (authorizedAsset != null && authorizedAsset.isEnabled()
                && "AUTHORIZED".equalsIgnoreCase(authorizedAsset.getAuthorizationStatus())) {
            url = authorizedAsset.getStorageType() == VideoAsset.StorageType.LOCAL_FILE
                    ? "/api/stream/" + authorizedAsset.getId()
                    : authorizedAsset.getStorageKey();
            status = AvailabilityStatus.AUTHORIZED_PLAYBACK;
        }
        dto.setStreamAssetId(authorizedAsset != null ? authorizedAsset.getId() : null);
        dto.setPlaybackUrl(url);
        dto.setPlaybackAvailability(status);
        return dto;
    }

    private AvailabilityStatus resolveStatus(Content c) {
        if (c.getTrailerUrl() != null && !c.getTrailerUrl().isBlank()) return AvailabilityStatus.TRAILER_AVAILABLE;
        if (c.getLegalWatchUrl() != null && !c.getLegalWatchUrl().isBlank()) return AvailabilityStatus.EXTERNAL_VIEWING;
        return AvailabilityStatus.UNAVAILABLE;
    }
}
