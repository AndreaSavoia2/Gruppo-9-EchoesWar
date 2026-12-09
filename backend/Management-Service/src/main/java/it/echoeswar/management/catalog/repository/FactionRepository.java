package it.echoeswar.management.catalog.repository;

import it.echoeswar.management.catalog.entity.Faction;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

/**
 * Repository for querying and persisting factions.
 */
public interface FactionRepository extends JpaRepository<Faction, Byte> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select faction from Faction faction where faction.id = :id")
    Optional<Faction> findByIdForUpdate(@Param("id") Byte id);
}
