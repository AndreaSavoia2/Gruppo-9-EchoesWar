package it.echoeswar.management.credit.service;

import it.echoeswar.management.common.exception.ResourceNotFoundException;
import it.echoeswar.management.common.utils.BuildPageableResponse;
import it.echoeswar.management.credit.entity.CreditTransaction;
import it.echoeswar.management.credit.entity.CreditWallet;
import it.echoeswar.management.credit.enumerated.TransactionType;
import it.echoeswar.management.credit.payload.response.CreditBalanceResponse;
import it.echoeswar.management.credit.payload.response.CreditTransactionResponse;
import it.echoeswar.management.credit.repository.CreditTransactionRepository;
import it.echoeswar.management.credit.repository.CreditWalletRepository;
import it.echoeswar.management.security.userdetails.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Map;
import java.util.UUID;

/**
 * Read service for credit transaction history and current balances.
 */
@RequiredArgsConstructor
@Slf4j
@Service
public class CreditTransactionService {

    private final CreditTransactionRepository creditTransactionRepository;
    private final CreditWalletRepository creditWalletRepository;

    /**
     * Retrieves one paginated and sorted page of transactions for a user.
     *
     * @param user authenticated transaction owner
     * @param pageNumber zero-based page index
     * @param pageSize number of transactions per page
     * @param sortBy transaction property used for sorting
     * @param direction sorting direction, ASC or DESC
     * @return page content and pagination metadata
     */
    @Transactional(readOnly = true)
    public Map<String, Object> getAllTransactionForUser(CustomUserDetails user,
                                                        int pageNumber,
                                                        int pageSize,
                                                        String sortBy,
                                                        String direction){
        Pageable pageable = PageRequest.of(
                pageNumber,
                pageSize,
                Sort.Direction.valueOf(direction.toUpperCase()),
                sortBy);
        Map<String, Object> response = BuildPageableResponse.buildPage(
                creditTransactionRepository.findAllByWalletUserId(user.getId(), pageable
                        ).map(CreditTransactionResponse::from));

        log.debug("Credit transaction history retrieved [userId={}, page={}, size={}, sort={}, direction={}]",
                user.getId(), pageNumber, pageSize, sortBy, direction);
        return response;

    }

    /**
     * Retrieves the current credit balance for the authenticated user.
     *
     * @param user authenticated user whose wallet is being read
     * @return current wallet balance
     * @throws ResourceNotFoundException if the user has no credit wallet
     */
    @Transactional(readOnly = true)
    public CreditBalanceResponse getCurrentCreditBalance(CustomUserDetails user) {
        CreditWallet wallet = creditWalletRepository.findByUserId(user.getId())
                .orElseGet(() -> {
                    log.warn("Credit balance lookup failed because the wallet was not found [userId={}]",
                            user.getId());
                    return null;
                });

        if (wallet == null) {
            throw new ResourceNotFoundException("Credit wallet", "user id", user.getId());
        }

        log.debug("Credit balance retrieved [userId={}, balance={}]", user.getId(), wallet.getBalance());

        return CreditBalanceResponse.from(wallet);
    }
}
