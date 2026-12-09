package it.echoeswar.management.pack.payload.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;

/**
 * Account opening-cycle status relative to the guaranteed legendary defined
 * by the historical rule of a specific purchase.
 *
 * @param packagePurchaseId identifier of the unopened purchase
 * @param packageVersionId identifier of the purchased package version
 * @param packageId identifier of the catalog package
 * @param cycleLength number of openings per cycle under the purchased version's rule
 * @param completedOpenings total openings of this package version by the account
 * @param completedOpeningsInCurrentCycle openings already completed in the current cycle
 * @param openingsUntilGuaranteedLegendary openings remaining in the cycle, including the guaranteed opening
 * @param guaranteedOpeningNumber sequence number of the guaranteed opening for this package version
 * @param legendaryGuaranteedIfOpenedNext whether opening this purchase next guarantees a legendary card
 */
@Schema(
        name = "PackageLegendaryProgressResponse",
        description = "Account progress toward the next guaranteed legendary."
)
@Builder
public record PackageLegendaryProgressResponse(
        @Schema(description = "Identifier of the unopened package purchase.", example = "42")
        long packagePurchaseId,

        @Schema(description = "Identifier of the historical package version.", example = "7")
        long packageVersionId,

        @Schema(description = "Identifier of the catalog package.", example = "7")
        long packageId,

        @Schema(description = "Cycle length defined by the version rule.", example = "10")
        int cycleLength,

        @Schema(description = "Number of packages of this version already opened by the account.", example = "19")
        long completedOpenings,

        @Schema(description = "Openings already completed in the current cycle.", example = "9")
        int completedOpeningsInCurrentCycle,

        @Schema(
                description = "Number of openings remaining until the guarantee, including the next legendary opening.",
                example = "1"
        )
        int openingsUntilGuaranteedLegendary,

        @Schema(
                description = "Version-specific sequence number of the opening that will receive the guaranteed legendary.",
                example = "20"
        )
        long guaranteedOpeningNumber,

        @Schema(
                description = "Whether the selected purchase receives the legendary if opened immediately.",
                example = "true"
        )
        boolean legendaryGuaranteedIfOpenedNext
) {
}
