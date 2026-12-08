package com.streamsphere.catalogue.entity;

import com.streamsphere.common.ContentType;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.time.LocalDate;
import java.util.LinkedHashSet;
import java.util.Set;

@Entity
@Table(name = "contents",
        uniqueConstraints = @UniqueConstraint(name = "uq_contents_external", columnNames = {"external_source", "external_id", "content_type"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Content {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "external_source", nullable = false, length = 40)
    private String externalSource;

    @Column(name = "external_id", nullable = false, length = 80)
    private String externalId;

    @Column(name = "imdb_id", length = 40)
    private String imdbId;

    @Enumerated(EnumType.STRING)
    @Column(name = "content_type", nullable = false, length = 20)
    private ContentType contentType;

    @Column(nullable = false, length = 300)
    private String title;

    @Column(name = "original_title", length = 300)
    private String originalTitle;

    @Column(columnDefinition = "TEXT")
    private String overview;

    @Column(name = "original_language", nullable = false, length = 80)
    private String originalLanguage;

    @Column(name = "release_date")
    private LocalDate releaseDate;

    @Column(name = "release_year")
    private Integer releaseYear;

    @Column(name = "poster_path", length = 1000)
    private String posterPath;

    @Column(name = "backdrop_path", length = 1000)
    private String backdropPath;

    private Double rating;

    @Column(name = "vote_count")
    private Integer voteCount;

    @Column(name = "rating_source", length = 60)
    private String ratingSource;

    @Builder.Default
    private Double popularity = 70.0;

    @Column(name = "trailer_url", length = 1000)
    private String trailerUrl;

    @Column(name = "trailer_search_url", length = 1000)
    private String trailerSearchUrl;

    @Column(name = "legal_watch_url", length = 1000)
    private String legalWatchUrl;

    @Column(name = "legal_watch_search_url", length = 1000)
    private String legalWatchSearchUrl;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private Instant updatedAt = Instant.now();

    @Column(name = "metadata_updated_at")
    private Instant metadataUpdatedAt;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "content_genres",
            joinColumns = @JoinColumn(name = "content_id"),
            inverseJoinColumns = @JoinColumn(name = "genre_id")
    )
    @Builder.Default
    private Set<Genre> genres = new LinkedHashSet<>();

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = Instant.now();
    }
}
