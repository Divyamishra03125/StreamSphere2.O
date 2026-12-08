package com.streamsphere.connect.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "streaming_providers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StreamingProvider {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "external_provider_id", unique = true)
    private Integer externalProviderId;

    @Column(nullable = false, unique = true, length = 150)
    private String name;

    @Column(name = "logo_path", length = 1000)
    private String logoPath;
}
