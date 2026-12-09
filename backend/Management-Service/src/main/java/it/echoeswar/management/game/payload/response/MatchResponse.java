package it.echoeswar.management.game.payload.response;

import io.swagger.v3.oas.annotations.media.Schema;
import it.echoeswar.management.catalog.payload.response.CardResponse;
import it.echoeswar.management.game.enumerated.MatchResult;
import it.echoeswar.management.game.enumerated.MatchStatus;
import tools.jackson.databind.JsonNode;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

/**
 * Public result of a match accessible to one of its participants.
 * Card definitions are listed once and referenced by code from card instances and replay events.
 *
 * @param id match identifier
 * @param challengeId identifier of the challenge associated with the match
 * @param status current match status
 * @param result match result, or {@code null} before a result is available
 * @param winnerUserId winner identifier, or {@code null} for a draw or when no result is available
 * @param playerOneFinalLife final life total of the first player, when available
 * @param playerTwoFinalLife final life total of the second player, when available
 * @param totalRounds number of rounds played, when available
 * @param engineVersion version of the engine that produced the result, when available
 * @param failureReason reported reason for a failed execution, when available
 * @param replay replay state and events, or {@code null} when no replay is available
 * @param startedAt time at which execution started, when available
 * @param endedAt time at which execution ended, when available
 * @param createdAt match creation time
 * @param challengerDeckName name of the challenger's deck, when available
 * @param challengedDeckName name of the invited player's deck, when available
 * @param cardDefinitions one card definition per replay card code, empty before a replay is available
 */
@Schema(
        name = "MatchResponse",
        description = "Status, result, deduplicated card definitions, and replay of a match."
)
public record MatchResponse(

        @Schema(description = "Match identifier.", example = "101")
        long id,

        @Schema(description = "Identifier of the challenge that created this match.", example = "88")
        long challengeId,

        @Schema(description = "Match lifecycle status.", example = "COMPLETED")
        MatchStatus status,

        @Schema(description = "Match result, available only after completion.", example = "PLAYER_ONE_WIN")
        MatchResult result,

        @Schema(description = "Winner identifier; absent for a draw or an unfinished match.")
        UUID winnerUserId,

        @Schema(description = "First player's final life.", example = "12")
        Integer playerOneFinalLife,

        @Schema(description = "Second player's final life.", example = "0")
        Integer playerTwoFinalLife,

        @Schema(description = "Total number of rounds played.", example = "18")
        Integer totalRounds,

        @Schema(description = "Engine version that produced the result.", example = "1.0.0")
        String engineVersion,

        @Schema(description = "Reason provided when match execution fails.")
        String failureReason,

        @Schema(description = "Replay state and events. Card instances reference cardDefinitions by cardCode; "
                + "static card attributes are omitted from the state to avoid repetition.")
        JsonNode replay,

        @Schema(description = "Time at which execution started.", format = "date-time")
        LocalDateTime startedAt,

        @Schema(description = "Time at which execution ended.", format = "date-time")
        LocalDateTime endedAt,

        @Schema(description = "Match creation time.", format = "date-time")
        LocalDateTime createdAt,

        @Schema(description = "Name of the challenger's deck.", example = "Flames and Shadows")
        String challengerDeckName,

        @Schema(description = "Name of the challenged player's deck.", example = "Wind Guardians")
        String challengedDeckName,

        @Schema(description = "One complete CardResponse per card code used by the replay. "
                + "Combat values come from the match snapshot; names, artwork, and icons come "
                + "from the current catalog. Empty before a replay exists.",
                accessMode = Schema.AccessMode.READ_ONLY)
        List<CardResponse> cardDefinitions
) {

    /**
     * Creates a match detail with an empty list of replay card definitions.
     *
     * @param id match identifier
     * @param challengeId identifier of the challenge associated with the match
     * @param status current match status
     * @param result match result, when available
     * @param winnerUserId winner identifier, when available
     * @param playerOneFinalLife final life total of the first player, when available
     * @param playerTwoFinalLife final life total of the second player, when available
     * @param totalRounds number of rounds played, when available
     * @param engineVersion version of the engine that produced the result, when available
     * @param failureReason reported reason for a failed execution, when available
     * @param replay replay state and events, when available
     * @param startedAt time at which execution started, when available
     * @param endedAt time at which execution ended, when available
     * @param createdAt match creation time
     * @param challengerDeckName name of the challenger's deck, when available
     * @param challengedDeckName name of the invited player's deck, when available
     */
    public MatchResponse(
            long id,
            long challengeId,
            MatchStatus status,
            MatchResult result,
            UUID winnerUserId,
            Integer playerOneFinalLife,
            Integer playerTwoFinalLife,
            Integer totalRounds,
            String engineVersion,
            String failureReason,
            JsonNode replay,
            LocalDateTime startedAt,
            LocalDateTime endedAt,
            LocalDateTime createdAt,
            String challengerDeckName,
            String challengedDeckName
    ) {
        this(id, challengeId, status, result, winnerUserId, playerOneFinalLife,
                playerTwoFinalLife, totalRounds, engineVersion, failureReason, replay,
                startedAt, endedAt, createdAt, challengerDeckName, challengedDeckName, List.of());
    }

    /**
     * Creates a match detail with null deck names and an empty list of replay card definitions.
     *
     * @param id match identifier
     * @param challengeId identifier of the challenge associated with the match
     * @param status current match status
     * @param result match result, when available
     * @param winnerUserId winner identifier, when available
     * @param playerOneFinalLife final life total of the first player, when available
     * @param playerTwoFinalLife final life total of the second player, when available
     * @param totalRounds number of rounds played, when available
     * @param engineVersion version of the engine that produced the result, when available
     * @param failureReason reported reason for a failed execution, when available
     * @param replay replay state and events, when available
     * @param startedAt time at which execution started, when available
     * @param endedAt time at which execution ended, when available
     * @param createdAt match creation time
     */
    public MatchResponse(
            long id,
            long challengeId,
            MatchStatus status,
            MatchResult result,
            UUID winnerUserId,
            Integer playerOneFinalLife,
            Integer playerTwoFinalLife,
            Integer totalRounds,
            String engineVersion,
            String failureReason,
            JsonNode replay,
            LocalDateTime startedAt,
            LocalDateTime endedAt,
            LocalDateTime createdAt
    ) {
        this(
                id,
                challengeId,
                status,
                result,
                winnerUserId,
                playerOneFinalLife,
                playerTwoFinalLife,
                totalRounds,
                engineVersion,
                failureReason,
                replay,
                startedAt,
                endedAt,
                createdAt,
                null,
                null,
                List.of()
        );
    }
}
