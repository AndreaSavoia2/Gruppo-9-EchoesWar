package it.echoeswar.management.pack.repository;

import it.echoeswar.management.pack.entity.PackageOpening;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.UUID;

public interface PackageOpeningRepository extends JpaRepository<PackageOpening, Long> {

    boolean existsByPackagePurchaseId(Long packagePurchaseId);

    /**
     * Counts completed openings for the global account opening number.
     *
     * @param userId account identifier
     * @return total number of packages already opened by the account
     */
    @Query("""
            select count(opening)
            from PackageOpening opening
            where opening.packagePurchase.creditTransaction.wallet.user.id = :userId
            """)
    long countByUserId(@Param("userId") UUID userId);

    @Query("""
            select count(opening)
            from PackageOpening opening
            where opening.packagePurchase.creditTransaction.wallet.user.id = :userId
              and opening.packagePurchase.packageVersion.id = :versionId
            """)
    long countByUserIdAndVersionId(@Param("userId") UUID userId, @Param("versionId") Long versionId);
}
