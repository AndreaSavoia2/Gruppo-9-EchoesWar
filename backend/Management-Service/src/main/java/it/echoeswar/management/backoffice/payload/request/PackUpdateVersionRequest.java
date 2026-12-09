package it.echoeswar.management.backoffice.payload.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.PositiveOrZero;

/**
 * Request payload used to create a new version of an existing pack
 * with updated pricing and pull-rule configuration.
 *
 * @param packageId unique package identifier
 * @param cardsPerPackage number of cards in one package
 * @param guaranteCommonCards guaranteed number of common cards
 * @param guaranteRareCards guaranteed number of rare cards
 * @param cycleLength number of packs in the guarantee cycle
 * @param randomCommonThreshold random common-card threshold
 * @param randomRareThreshold random rare-card threshold
 * @param priceCredits pack price in credits
 */
@Schema(name = "PackUpdateVersionRequest", description = "Payload for updating a pack version")
public record PackUpdateVersionRequest(
        @Schema(description = "Unique package identifier",
                example = "5", requiredMode = Schema.RequiredMode.REQUIRED)
        @Positive
        long packageId,

        @Schema(description = "Number of cards in one package",
                example = "5", requiredMode = Schema.RequiredMode.REQUIRED)
        @Positive
        int cardsPerPackage,

        @Schema(description = "Guaranteed number of common cards",
                example = "5", nullable = true)
        @PositiveOrZero
        int guaranteCommonCards,

        @Schema(description = "Guaranteed number of rare cards",
                example = "3", nullable = true)
        @PositiveOrZero
        int guaranteRareCards,

        @Schema(description = "number of cycle before have a legendary card in the package",
                example = "5", nullable = true)
        @Positive
        int cycleLength,

        @Schema(description = "percentage of random to have a common card",
                example = "5", nullable = true)
        @PositiveOrZero
        int  randomCommonThreshold,

        @Schema(description = "percentage of random to have a rare card",
                example = "5", nullable = true)
        @Positive
        int  randomRareThreshold,

        @Schema(description = "Pack price in credits",
                example = "250", requiredMode = Schema.RequiredMode.REQUIRED)
        @Min(0)
        @Max(10000)
        Long priceCredits
) {

}
