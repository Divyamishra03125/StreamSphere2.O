package com.streamsphere.cast.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "actors",
        uniqueConstraints = {
                @UniqueConstraint(name = "uq_actors_external", columnNames = {"external_source", "external_id"}),
                @UniqueConstraint(name = "uq_actors_slug", columnNames = {"slug"})
        })
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Actor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "external_source", nullable = false, length = 40)
    private String externalSource;

    @Column(name = "external_id", nullable = false, length = 120)
    private String externalId;

    @Column(nullable = false, length = 180)
    private String slug;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(name = "original_name", length = 200)
    private String originalName;

    @Column(name = "profile_path", length = 1000)
    private String profilePath;

    @Column(columnDefinition = "TEXT")
    private String biography;

    @Column(name = "known_for_department", length = 80)
    private String knownForDepartment;

    @Column(length = 40)
    private String birthday;

    @Column(length = 255)
    private String birthplace;

    @Column(columnDefinition = "TEXT")
    private String aliases;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }
}
