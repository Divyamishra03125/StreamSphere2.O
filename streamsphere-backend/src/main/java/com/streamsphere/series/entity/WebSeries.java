package com.streamsphere.series.entity;

import com.streamsphere.catalogue.entity.Content;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

@Entity
@Table(name = "web_series")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WebSeries {

    @Id
    @Column(name = "content_id")
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId
    @JoinColumn(name = "content_id")
    private Content content;

    @Column(name = "first_air_date")
    private LocalDate firstAirDate;

    @Column(name = "last_air_date")
    private LocalDate lastAirDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "series_status", nullable = false, length = 40)
    @Builder.Default
    private SeriesStatus seriesStatus = SeriesStatus.UNKNOWN;

    @Column(name = "number_of_seasons")
    private Integer numberOfSeasons;

    @Column(name = "number_of_episodes")
    private Integer numberOfEpisodes;

    @Column(length = 300)
    private String creator;
}
