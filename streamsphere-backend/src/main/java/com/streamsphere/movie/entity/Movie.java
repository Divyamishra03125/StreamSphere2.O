package com.streamsphere.movie.entity;

import com.streamsphere.catalogue.entity.Content;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "movies")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Movie {

    @Id
    @Column(name = "content_id")
    private Long id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @MapsId
    @JoinColumn(name = "content_id")
    private Content content;

    @Column(name = "runtime_minutes")
    private Integer runtimeMinutes;

    @Column(length = 300)
    private String director;

    @Column(length = 40)
    private String certification;

    @Column(name = "production_status", length = 60)
    private String productionStatus;

    @Column(name = "license_information", length = 300)
    private String licenseInformation;
}
