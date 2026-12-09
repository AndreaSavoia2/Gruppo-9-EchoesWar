package it.echoeswar.management.credit.payload.response;

import it.echoeswar.management.common.utils.FormatterString;
import it.echoeswar.management.credit.entity.CreditTransaction;
import it.echoeswar.management.credit.entity.CreditWallet;
import it.echoeswar.management.credit.enumerated.TransactionType;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * Public representation of a credit-wallet transaction.
 *
 * @param id unique transaction identifier
 * @param amount credited or debited amount
 * @param description human-readable transaction description
 * @param createdAt transaction creation time
 * @param transactionType transaction category
 */
@Builder
@Schema(name = "CreditTransactionResponse", description = "Public representation of a credit transaction")
public record CreditTransactionResponse(
        @Schema(description = "Unique transaction identifier", example = "100", accessMode = Schema.AccessMode.READ_ONLY)
        Long id,

        @Schema(description = "Credited or debited amount", example = "10", accessMode = Schema.AccessMode.READ_ONLY)
        long amount,

        @Schema(description = "Human-readable transaction description", example = "Match reward", nullable = true, accessMode = Schema.AccessMode.READ_ONLY)
        String description,

        @Schema(description = "Transaction creation time", format = "date-time", accessMode = Schema.AccessMode.READ_ONLY)
        LocalDateTime createdAt,

        @Schema(description = "Transaction category", example = "MATCH_REWARD", accessMode = Schema.AccessMode.READ_ONLY)
        TransactionType transactionType
) {

    /**
     * Creates a transaction response from a persisted transaction.
     *
     * @param creditTransaction persisted transaction
     * @return public transaction representation
     */
    public static CreditTransactionResponse from(CreditTransaction creditTransaction){
        return CreditTransactionResponse.builder()
                .id(creditTransaction.getId())
                .amount(creditTransaction.getAmount())
                .description(FormatterString.capitalizeFirstLetter(creditTransaction.getDescription()))
                .createdAt(creditTransaction.getCreatedAt())
                .transactionType(creditTransaction.getTransactionType())
                .build();
    }
}
