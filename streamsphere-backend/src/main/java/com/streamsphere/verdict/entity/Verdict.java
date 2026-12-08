package com.streamsphere.verdict.entity;

import com.streamsphere.catalogue.entity.Content;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;

@Entity
@Table(name = "verdicts")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Verdict {

    public enum SourceType { EDITORIAL, AI_GENERATED, DEMO }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "content_id", nullable = false)
    private Content content;

    @Column(nullable = false, length = 300)
    private String storytelling;

    @Column(nullable = false, length = 200)
    private String pacing;

    @Column(nullable = false, length = 200)
    private String atmosphere;

    @Column(nullable = false, length = 120)
    private String complexity;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "suitable_for", nullable = false)
    private List<String> suitableFor;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false)
    private List<String> strengths;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false)
    private List<String> limitations;

    @Column(name = "final_verdict", nullable = false, columnDefinition = "TEXT")
    private String finalVerdict;

    @Column(name = "episode_pacing", length = 200)
    private String episodePacing;

    @Column(name = "narrative_consistency", length = 200)
    private String narrativeConsistency;

    @Column(name = "viewing_commitment", length = 160)
    private String viewingCommitment;

    @Column(name = "series_status", length = 80)
    private String seriesStatus;

    @Column(name = "spoiler_free", nullable = false)
    @Builder.Default
    private boolean spoilerFree = true;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 40)
    private SourceType sourceType;

    @Column(nullable = false, length = 60)
    @Builder.Default
    private String basis = "AVAILABLE_METADATA";

    @Column(name = "model_name", length = 100)
    private String modelName;

    @Column(name = "prompt_version", length = 40)
    private String promptVersion;

    @Column(name = "generated_at", nullable = false)
    @Builder.Default
    private Instant generatedAt = Instant.now();
}
