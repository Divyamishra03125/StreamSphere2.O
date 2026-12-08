package com.streamsphere.movie.dto;

import com.streamsphere.cast.dto.ActorSummaryDto;
import com.streamsphere.cast.entity.CastCredit;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.catalogue.entity.Genre;
import com.streamsphere.common.AvailabilityStatus;
import com.streamsphere.movie.entity.Movie;
import com.streamsphere.security.JwtService;
import com.streamsphere.streaming.entity.VideoAsset;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
@RequiredArgsConstructor
public class MovieMapper {

    private final JwtService jwtService;

    public MovieSummaryDto toSummary(
            Movie movie,
            List<CastCredit> credits,
            List<VideoAsset> assets,
            String viewerEmail
    ) {
        Content c = movie.getContent();
        StreamResolution res = resolveStream(c, assets, viewerEmail);

        return new MovieSummaryDto(
                c.getId(),
                c.getExternalId(),
                "TMDB".equals(c.getExternalSource()) ? c.getExternalId() : null,
                c.getImdbId(),
                c.getContentType(),
                c.getTitle(),
                c.getOriginalTitle(),
                c.getOverview(),
                c.getOriginalLanguage(),
                c.getReleaseYear(),
                movie.getRuntimeMinutes(),
                movie.getDirector(),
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
                res.videoUrl(),
                res.status(),
                movie.getLicenseInformation(),
                c.getGenres().stream().map(Genre::getName).toList(),
                credits.stream().map(cc -> cc.getActor().getName()).toList()
        );
    }

    public MovieDetailsDto toDetails(
            Movie movie,
            List<CastCredit> credits,
            List<VideoAsset> assets,
            String viewerEmail
    ) {
        Content c = movie.getContent();
        StreamResolution res = resolveStream(c, assets, viewerEmail);

        List<ActorSummaryDto> castList = credits.stream()
                .map(cc -> ActorSummaryDto.from(cc.getActor(), cc.getCharacterName()))
                .toList();

        return new MovieDetailsDto(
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
                c.getReleaseDate(),
                c.getReleaseYear(),
                movie.getRuntimeMinutes(),
                movie.getDirector(),
                movie.getCertification(),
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
                res.videoUrl(),
                res.assetId(),
                res.status(),
                movie.getLicenseInformation(),
                c.getGenres().stream().map(Genre::getName).toList(),
                castList,
                castList.stream().map(ActorSummaryDto::name).toList()
        );
    }

    private record StreamResolution(String videoUrl, Long assetId, AvailabilityStatus status) {}

    private StreamResolution resolveStream(Content c, List<VideoAsset> assets, String viewerEmail) {
        VideoAsset fullAsset = assets.stream()
                .filter(VideoAsset::isEnabled)
                .filter(a -> a.getAssetType() == VideoAsset.AssetType.FULL_MOVIE
                        || a.getAssetType() == VideoAsset.AssetType.DEMO_VIDEO)
                .findFirst()
                .orElse(null);

        if (fullAsset != null && "AUTHORIZED".equalsIgnoreCase(fullAsset.getAuthorizationStatus())) {
            String url = fullAsset.getStorageType() == VideoAsset.StorageType.LOCAL_FILE
                    ? "/api/stream/" + fullAsset.getId()
                            + (fullAsset.isRequiresAuth()
                                ? "?playbackToken=" + jwtService.generatePlaybackToken(fullAsset.getId(), viewerEmail)
                                : "")
                    : fullAsset.getStorageKey();
            return new StreamResolution(url, fullAsset.getId(), AvailabilityStatus.AUTHORIZED_PLAYBACK);
        }

        if (c.getTrailerUrl() != null && !c.getTrailerUrl().isBlank()) {
            return new StreamResolution(null, null, AvailabilityStatus.TRAILER_AVAILABLE);
        }
        if (c.getLegalWatchUrl() != null && !c.getLegalWatchUrl().isBlank()) {
            return new StreamResolution(null, null, AvailabilityStatus.EXTERNAL_VIEWING);
        }
        return new StreamResolution(null, null, AvailabilityStatus.UNAVAILABLE);
    }
}
