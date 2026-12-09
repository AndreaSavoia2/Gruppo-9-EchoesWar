package it.echoeswar.management.deck.model;



import it.echoeswar.management.catalog.entity.Faction;
import it.echoeswar.management.deck.service.DeckService;

import java.util.List;
import java.util.Map;

/**
 * Calculated composition of a deck, including card totals and cost.
 */
public record DeckComposition(
        int totalCards,
        int totalCost,
        Map<Byte, Faction> selectedFactionsById,
        List<ResolvedDeckCard> cards
) {
}
