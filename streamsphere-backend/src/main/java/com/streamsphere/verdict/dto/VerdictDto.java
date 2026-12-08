package com.streamsphere.verdict.dto;

import com.streamsphere.common.ContentType;
import com.streamsphere.verdict.entity.Verdict;

import java.time.Instant;
import java.util.List;

public record VerdictDto(
        Long id,
        Long contentId,
        String title,
        ContentType contentType,
        String storytelling,
        String pacing,
        String atmosphere,
        String complexity,
        List<String> suitableFor,
        List<String> strengths,
        List<String> limitations,
        String finalVerdict,
        String episodePacing,
        String narrativeConsistency,
        String viewingCommitment,
        String seriesStatus,
        boolean spoilerFree,
        Verdict.SourceType sourceType,
        String basis,
        String modelName,
        Instant generatedAt
) {
    public static VerdictDto from(Verdict v) {
        return new VerdictDto(
                v.getId(),
                v.getContent().getId(),
                v.getContent().getTitle(),
                v.getContent().getContentType(),
                v.getStorytelling(),
                v.getPacing(),
                v.getAtmosphere(),
                v.getComplexity(),
                v.getSuitableFor(),
                v.getStrengths(),
                v.getLimitations(),
                v.getFinalVerdict(),
                v.getEpisodePacing(),
                v.getNarrativeConsistency(),
                v.getViewingCommitment(),
                v.getSeriesStatus(),
                v.isSpoilerFree(),
                v.getSourceType(),
                v.getBasis(),
                v.getModelName(),
                v.getGeneratedAt()
        );
    }
}
