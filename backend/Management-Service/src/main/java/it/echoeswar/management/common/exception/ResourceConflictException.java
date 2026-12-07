package it.echoeswar.management.common.exception;

/**
 * Indicates that a request conflicts with the current application state.
 */
public class ResourceConflictException extends RuntimeException {

    /**
     * Creates a conflict exception with a user-facing description.
     *
     * @param message description of the conflicting state
     */
    public ResourceConflictException(String message) {
        super(message);
    }
}
