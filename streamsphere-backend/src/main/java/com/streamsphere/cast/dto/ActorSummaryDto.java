package com.streamsphere.cast.dto;

import com.streamsphere.cast.entity.Actor;

public record ActorSummaryDto(
        Long id,
        String slug,
        String externalSource,
        String externalId,
        String name,
        String profileUrl,
        String characterName,
        String knownForDepartment,
        long titleCount,
        String biography,
        String birthday,
        String birthplace,
        long movieCount,
        long seriesCount,
        String aliases,
        String sourceLayer
) {
    public ActorSummaryDto(
            Long id,
            String slug,
            String externalSource,
            String externalId,
            String name,
            String profileUrl,
            String characterName,
            String knownForDepartment,
            long titleCount
    ) {
        this(id, slug, externalSource, externalId, name, profileUrl, characterName, knownForDepartment,
                titleCount, null, null, null, 0L, 0L, null, "POSTGRESQL");
    }

    public static ActorSummaryDto from(Actor actor, String characterName) {
        return new ActorSummaryDto(
                actor.getId(),
                actor.getSlug(),
                actor.getExternalSource(),
                actor.getExternalId(),
                actor.getName(),
                actor.getProfilePath(),
                characterName,
                actor.getKnownForDepartment(),
                0L,
                actor.getBiography(),
                actor.getBirthday(),
                actor.getBirthplace(),
                0L,
                0L,
                actor.getAliases(),
                "POSTGRESQL"
        );
    }

    public static ActorSummaryDto withCount(Actor actor, long count) {
        return withBreakdown(actor, count, 0L, 0L);
    }

    public static ActorSummaryDto withBreakdown(Actor actor, long totalCount, long movieCount, long seriesCount) {
        return new ActorSummaryDto(
                actor.getId(),
                actor.getSlug(),
                actor.getExternalSource(),
                actor.getExternalId(),
                actor.getName(),
                actor.getProfilePath(),
                null,
                actor.getKnownForDepartment(),
                totalCount,
                actor.getBiography(),
                actor.getBirthday(),
                actor.getBirthplace(),
                movieCount,
                seriesCount,
                actor.getAliases(),
                "POSTGRESQL"
        );
    }
}
