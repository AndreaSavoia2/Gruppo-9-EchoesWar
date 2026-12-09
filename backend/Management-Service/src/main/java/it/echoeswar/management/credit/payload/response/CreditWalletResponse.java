package it.echoeswar.management.credit.payload.response;

import it.echoeswar.management.credit.entity.CreditWallet;
import it.echoeswar.management.security.auth.dto.response.UserResponse;
import it.echoeswar.management.user.entity.User;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.Builder;

/**
 * Public representation of a user's credit wallet.
 *
 * @param id unique wallet identifier
 * @param user wallet owner
 * @param balance current wallet balance
 */
@Builder
@Schema(name = "CreditWalletResponse", description = "Public representation of a user's credit wallet")
public record CreditWalletResponse(
        @Schema(description = "Unique wallet identifier", example = "20", accessMode = Schema.AccessMode.READ_ONLY)
        Long id,

        @Schema(description = "Wallet owner", accessMode = Schema.AccessMode.READ_ONLY)
        UserResponse user,

        @Schema(description = "Current wallet balance", example = "250", accessMode = Schema.AccessMode.READ_ONLY)
        long balance
) {
    /**
     * Creates a wallet response from a persisted wallet.
     *
     * @param creditWallet persisted wallet
     * @return public wallet representation
     */
    public static CreditWalletResponse from(CreditWallet creditWallet){
        return CreditWalletResponse.builder()
                .id(creditWallet.getId())
                .user(UserResponse.toUserResponse(creditWallet.getUser()))
                .balance(creditWallet.getBalance())
                .build();
    }
}
