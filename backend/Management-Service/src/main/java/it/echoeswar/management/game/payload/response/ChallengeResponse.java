package it.echoeswar.management.game.payload.response;

import io.swagger.v3.oas.annotations.media.Schema;
import it.echoeswar.management.game.enumerated.ChallengeStatus;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Public representation of a friend challenge and its lifecycle.
 *
 * @param id challenge identifier
 * @param challengerUserId identifier of the player who sent the challenge
 * @param challengerUsername username of the player who sent the challenge
 * @param challengedUserId identifier of the invited player
 * @param challengedUsername username of the invited player
 * @param challengerDeckId identifier of the deck selected by the challenger
 * @param challengedDeckId identifier of the deck selected by the invited player, or {@code null} if none was selected
 * @param status current challenge status
 * @param matchId identifier of the resulting match, or {@code null} if no match was created
 * @param createdAt time at which the challenge was created
 * @param acceptedAt acceptance time, or {@code null} if the challenge was never accepted
 * @param rejectedAt rejection time, or {@code null} if the challenge was never rejected
 * @param cancelledAt cancellation time, or {@code null} if the challenge was never cancelled
 * @param expiresAt time after which the challenge expires
 */
@Schema(
        name = "ChallengeResponse",
        description = "Friend challenge, selected decks, and the match created after acceptance."
)
public record ChallengeResponse(

        @Schema(description = "Challenge identifier.", example = "88")
        Long id,

        @Schema(description = "Identifier of the player who sent the challenge.", format = "uuid")
        UUID challengerUserId,

        @Schema(description = "Username of the player who sent the challenge.", example = "andrea.savoia")
        String challengerUsername,

        @Schema(description = "Identifier of the invited friend.", format = "uuid")
        UUID challengedUserId,

        @Schema(description = "Username of the invited friend.", example = "mario.rossi")
        String challengedUsername,

        @Schema(description = "Deck selected by the challenger.", example = "42")
        Long challengerDeckId,

        @Schema(description = "Deck selected by the invited player; null while pending.", example = "57")
        Long challengedDeckId,

        @Schema(description = "Current challenge lifecycle status.", example = "PENDING")
        ChallengeStatus status,

        @Schema(description = "Match created after acceptance; null while pending.", example = "101")
        Long matchId,

        @Schema(description = "Time at which the challenge was created.", format = "date-time")
        LocalDateTime createdAt,

        @Schema(description = "Time at which the challenge was accepted.", format = "date-time")
        LocalDateTime acceptedAt,

        @Schema(description = "Time at which the challenge was rejected.", format = "date-time")
        LocalDateTime rejectedAt,

        @Schema(description = "Time at which the challenge was cancelled.", format = "date-time")
        LocalDateTime cancelledAt,

        @Schema(description = "Time after which the challenge is no longer valid.", format = "date-time")
        LocalDateTime expiresAt
) {
}
