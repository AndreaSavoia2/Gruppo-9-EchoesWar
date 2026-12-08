UPDATE effects
SET description_it = $it$Una volta per round, se danneggiata da un attacco, anche se distrutta, infligge 1 danno speciale alla carta avversaria. Protezione e poi DEF lo assorbono; non causa overflow né attiva altri Riflessi.$it$,
    description_en = $en$Once per round, if damaged by an attack, it deals 1 special damage to the opposing card, even if the attack destroys it. Protection then DEF absorb the damage; no overflow; triggers no other Reflects.$en$
WHERE code = 'REFLECT';

UPDATE effects
SET description_en = $en$On entering the field, it reduces the current DEF of the opposing card already on the field by 2 (minimum 1). It does not destroy the card or damage HP, and ignores Protection without consuming it.$en$
WHERE code = 'CURSE';
