package it.echoeswar.management.catalog.repository;

import it.echoeswar.management.catalog.entity.Effect;
import org.springframework.data.jpa.repository.JpaRepository;

/**
 * Repository for querying and persisting card effects.
 */
public interface EffectRepository extends JpaRepository<Effect, Integer> {
}
