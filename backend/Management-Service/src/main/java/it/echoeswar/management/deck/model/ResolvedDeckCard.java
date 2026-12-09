package it.echoeswar.management.deck.model;

import it.echoeswar.management.catalog.entity.Card;

/**
 * Resolved catalog card and quantity used during deck validation.
 *
 * @param card catalog card resolved for the deck entry
 * @param quantity number of copies requested for this card
 */
public record ResolvedDeckCard(Card card, int quantity) {
}
