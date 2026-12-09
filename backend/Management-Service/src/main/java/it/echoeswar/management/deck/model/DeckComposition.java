package it.echoeswar.management.deck.model;



import it.echoeswar.management.catalog.entity.Faction;
import it.echoeswar.management.deck.service.DeckService;

import java.util.List;
import java.util.Map;

/**
 * Calculated composition of a deck, including card totals and cost.
 *
 * @param totalCards total number of card copies in the deck
 * @param totalCost sum of the play costs of all card copies in the deck
 * @param selectedFactionsById selected factions indexed by their identifiers
 * @param cards distinct resolved catalog cards and their quantities
 */
public record DeckComposition(
        int totalCards,
        int totalCost,
        Map<Byte, Faction> selectedFactionsById,
        List<ResolvedDeckCard> cards
) {
}
