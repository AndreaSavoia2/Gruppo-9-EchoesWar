package it.echoeswar.management.backoffice.payload.request;

import jakarta.validation.Validation;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CardRequestTest {

    @Test
    void descriptionsCountUtf16UnitsAndSpaces() {
        String atLimit = Character.toString(0x1F600).repeat(99) + "a ";
        try (ValidatorFactory factory = Validation.buildDefaultValidatorFactory()) {
            var validator = factory.getValidator();

            for (String property : new String[]{"descriptionIt", "descriptionEn"}) {
                assertTrue(validator.validateValue(CardRequest.class, property, null).isEmpty());
                assertTrue(validator.validateValue(CardRequest.class, property, atLimit).isEmpty());
                assertEquals(1, validator.validateValue(CardRequest.class, property, atLimit + " ").size());
            }
        }
    }
}
