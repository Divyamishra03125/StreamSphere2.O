package com.streamsphere.series.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "episodes",
        uniqueConstraints = @UniqueConstraint(name = "uq_episodes_season_num", columnNames = {"season_id", "episode_number"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Episode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "season_id", nullable = false)
    private Season season;

    @Column(name = "external_id", length = 80)
    private String externalId;

    @Column(name = "episode_number", nullable = false)
    private Integer episodeNumber;

    @Column(nullable = false, length = 300)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String overview;

    @Column(name = "runtime_minutes")
    private Integer runtimeMinutes;

    @Column(name = "air_date")
    private LocalDate airDate;

    @Column(name = "still_path", length = 1000)
    private String stillPath;

    private Double rating;
}
