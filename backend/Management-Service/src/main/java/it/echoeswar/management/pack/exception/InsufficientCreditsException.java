package it.echoeswar.management.pack.exception;

/**
 * Exception raised when a wallet has fewer credits than required for a package purchase.
 */
public final class InsufficientCreditsException extends RuntimeException {

    public InsufficientCreditsException() {
        super("Insufficient credits to purchase this package.");
    }
}
