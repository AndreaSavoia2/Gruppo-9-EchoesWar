package it.echoeswar.management.deck.model;

import it.echoeswar.management.catalog.entity.Card;

/**
 * Resolved catalog card and quantity used during deck validation.
 */
public record ResolvedDeckCard(Card card, int quantity) {
}
