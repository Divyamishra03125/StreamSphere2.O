package com.streamsphere.recommendation.entity;

import com.streamsphere.catalogue.entity.Content;
import com.streamsphere.user.entity.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "content_interactions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ContentInteraction {

    public enum InteractionType {
        VIEW, WATCHLIST_ADD, WATCHLIST_REMOVE, SEARCH_CLICK, TRAILER_CLICK, VERDICT_VIEW, AI_CLICK
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "content_id", nullable = false)
    private Content content;

    @Enumerated(EnumType.STRING)
    @Column(name = "interaction_type", nullable = false, length = 40)
    private InteractionType interactionType;

    @Column(nullable = false)
    @Builder.Default
    private double weight = 1.0;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
