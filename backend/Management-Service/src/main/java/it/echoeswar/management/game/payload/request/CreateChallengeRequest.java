package it.echoeswar.management.game.payload.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.util.UUID;

/**
 * Data required to invite a friend to a match.
 *
 * @param challengedUserId identifier of the accepted friend to invite
 * @param deckId identifier of the challenger's selected READY deck
 */
@Schema(
        name = "CreateChallengeRequest",
        description = "The friend and READY deck selected by the authenticated challenger."
)
public record CreateChallengeRequest(

        @Schema(
                description = "UUID of the accepted friend to invite.",
                format = "uuid",
                example = "550e8400-e29b-41d4-a716-446655440000",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull(message = "The friend identifier is required.")
        UUID challengedUserId,

        @Schema(
                description = "Identifier of the READY deck owned by the authenticated challenger.",
                example = "42",
                requiredMode = Schema.RequiredMode.REQUIRED
        )
        @NotNull(message = "The deck identifier is required.")
        @Positive(message = "The deck identifier must be positive.")
        Long deckId
) {
}
