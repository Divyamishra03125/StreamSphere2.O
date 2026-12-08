package com.streamsphere.series.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "seasons",
        uniqueConstraints = @UniqueConstraint(name = "uq_seasons_series_num", columnNames = {"series_id", "season_number"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Season {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "series_id", nullable = false)
    private WebSeries series;

    @Column(name = "external_id", length = 80)
    private String externalId;

    @Column(name = "season_number", nullable = false)
    private Integer seasonNumber;

    @Column(nullable = false, length = 255)
    private String name;

    @Column(columnDefinition = "TEXT")
    private String overview;

    @Column(name = "air_date")
    private LocalDate airDate;

    @Column(name = "release_year")
    private Integer releaseYear;

    @Column(name = "poster_path", length = 1000)
    private String posterPath;

    @Column(name = "episode_count")
    private Integer episodeCount;
}
