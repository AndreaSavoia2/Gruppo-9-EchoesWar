package it.echoeswar.management.user.exception;

/**
 * Indicates that the application has no active deck rule configured.
 */
public final class AccountConflictException extends RuntimeException {

    /** Creates an exception for an account whose username or email is already in use. */
    public AccountConflictException() {
        super( "An account with the provided username or email already exists.");
    }
}
