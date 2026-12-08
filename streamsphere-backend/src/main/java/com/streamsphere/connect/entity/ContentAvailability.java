package com.streamsphere.connect.entity;

import com.streamsphere.catalogue.entity.Content;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "content_availability",
        uniqueConstraints = @UniqueConstraint(name = "uq_availability_content_provider_region",
                columnNames = {"content_id", "provider_id", "country_code", "availability_type"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContentAvailability {

    public enum AvailabilityType { SUBSCRIPTION, RENT, PURCHASE, FREE, ADS, UNKNOWN }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "content_id", nullable = false)
    private Content content;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "provider_id", nullable = false)
    private StreamingProvider provider;

    @Column(name = "country_code", nullable = false, length = 10)
    @Builder.Default
    private String countryCode = "IN";

    @Enumerated(EnumType.STRING)
    @Column(name = "availability_type", nullable = false, length = 30)
    private AvailabilityType availabilityType;

    @Column(name = "viewing_url", length = 1000)
    private String viewingUrl;

    @Column(nullable = false, length = 60)
    private String source;

    @Column(name = "checked_at", nullable = false)
    @Builder.Default
    private Instant checkedAt = Instant.now();
}
