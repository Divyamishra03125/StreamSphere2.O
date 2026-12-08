package com.streamsphere.config;

import com.streamsphere.admin.dto.AdminActorRequest;
import com.streamsphere.admin.dto.AdminMovieRequest;
import com.streamsphere.admin.dto.AdminSeriesRequest;
import com.streamsphere.admin.dto.AdminVideoAssetRequest;
import com.streamsphere.admin.dto.VideoAssetDto;
import com.streamsphere.cast.entity.Actor;
import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.connect.dto.StreamingProviderDto;
import com.streamsphere.connect.entity.StreamingProvider;
import com.streamsphere.series.dto.EpisodeDto;
import com.streamsphere.series.dto.SeasonDto;
import com.streamsphere.series.entity.Episode;
import com.streamsphere.series.entity.Season;
import com.streamsphere.streaming.entity.VideoAsset;
import org.modelmapper.ModelMapper;
import org.modelmapper.convention.MatchingStrategies;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MapperConfig {

    @Bean
    public ModelMapper modelMapper() {
        ModelMapper mapper = new ModelMapper();
        mapper.getConfiguration()
                .setMatchingStrategy(MatchingStrategies.STANDARD)
                .setFieldMatchingEnabled(true)
                .setFieldAccessLevel(org.modelmapper.config.Configuration.AccessLevel.PRIVATE)
                .setSkipNullEnabled(true)
                .setAmbiguityIgnored(true);

        mapper.typeMap(Season.class, SeasonDto.class).addMappings(m -> {
            m.map(src -> src.getSeries().getId(), SeasonDto::setSeriesId);
            m.map(Season::getName, SeasonDto::setSeasonTitle);
        });

        mapper.typeMap(Episode.class, EpisodeDto.class).addMappings(m -> {
            m.map(src -> src.getSeason().getId(), EpisodeDto::setSeasonId);
            m.map(Episode::getOverview, EpisodeDto::setDescription);
            m.map(Episode::getStillPath, EpisodeDto::setThumbnailUrl);
        });

        mapper.typeMap(VideoAsset.class, VideoAssetDto.class).addMappings(m -> {
            m.map(src -> src.getContent().getId(), VideoAssetDto::setContentId);
            m.map(src -> src.getEpisode() != null ? src.getEpisode().getId() : null, VideoAssetDto::setEpisodeId);
        });

        mapper.typeMap(AdminMovieRequest.class, Content.class).addMappings(m -> {
            m.skip(Content::setId);
            m.skip(Content::setGenres);
        });

        mapper.typeMap(AdminSeriesRequest.class, Content.class).addMappings(m -> {
            m.skip(Content::setId);
            m.skip(Content::setGenres);
        });

        mapper.typeMap(AdminActorRequest.class, Actor.class).addMappings(m -> m.skip(Actor::setId));
        mapper.typeMap(AdminVideoAssetRequest.class, VideoAsset.class).addMappings(m -> m.skip(VideoAsset::setId));

        mapper.createTypeMap(StreamingProvider.class, StreamingProviderDto.class);
        return mapper;
    }
}
