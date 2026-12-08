package com.streamsphere.cast.entity;

import com.streamsphere.catalogue.entity.Content;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "cast_credits",
        uniqueConstraints = @UniqueConstraint(name = "uq_cast_credit_role", columnNames = {"content_id", "actor_id", "credit_type", "external_credit_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CastCredit {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "content_id", nullable = false)
    private Content content;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "actor_id", nullable = false)
    private Actor actor;

    @Column(name = "external_credit_id", length = 160)
    private String externalCreditId;

    @Column(name = "character_name", length = 250)
    private String characterName;

    @Column(name = "cast_order", nullable = false)
    @Builder.Default
    private int castOrder = 0;

    @Column(name = "credit_type", nullable = false, length = 40)
    @Builder.Default
    private String creditType = "ACTING";

    @Column(name = "role_category", nullable = false, length = 40)
    @Builder.Default
    private String roleCategory = "ACTING";
}
