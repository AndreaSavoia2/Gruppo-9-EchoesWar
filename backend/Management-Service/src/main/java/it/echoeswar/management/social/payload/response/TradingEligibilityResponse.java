package it.echoeswar.management.social.payload.response;

import io.swagger.v3.oas.annotations.media.Schema;

import java.time.Instant;

/**
 * Explains whether the authenticated user may currently create a card-trade proposal.
 *
 * @param tradingUnlocked whether the completed-match requirement has been met
 * @param completedValidMatches number of valid matches the user has completed
 * @param requiredValidMatches number of valid matches required to unlock trading
 * @param cooldownActive whether a completed trade is still blocking new proposals
 * @param nextEligibleAt time when the cooldown ends, or {@code null} if no cooldown applies
 * @param hasActiveOutgoingProposal whether the user has a pending outgoing proposal
 * @param canCreateProposal whether the user may create a proposal before recipient and card checks
 */
@Schema(
        name = "TradingEligibilityResponse",
        description = "Trading-unlock, cooldown, and active-proposal state for the authenticated user."
)
public record TradingEligibilityResponse(

        @Schema(description = "Whether the completed-valid-match requirement has been met.", example = "true")
        boolean tradingUnlocked,

        @Schema(description = "Number of valid completed matches currently recorded.", example = "13")
        long completedValidMatches,

        @Schema(description = "Number of valid completed matches required to unlock trading.", example = "10")
        int requiredValidMatches,

        @Schema(description = "Whether a previously completed trade still prevents another one.", example = "false")
        boolean cooldownActive,

        @Schema(description = "Earliest instant at which the cooldown permits trading; absent if no cooldown applies.", format = "date-time")
        Instant nextEligibleAt,

        @Schema(description = "Whether the user currently has a pending outgoing proposal.", example = "false")
        boolean hasActiveOutgoingProposal,

        @Schema(description = "Whether the user can currently create a proposal, before recipient/card-specific checks.", example = "true")
        boolean canCreateProposal
) {
}
