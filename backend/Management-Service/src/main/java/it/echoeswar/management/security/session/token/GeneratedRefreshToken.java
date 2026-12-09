package it.echoeswar.management.security.session.token;

import java.util.Objects;

/**
 * Holds a newly issued raw refresh token and its persistent hash.
 *
 * <p>The raw token is transient and must never be persisted or logged.</p>
 *
 * @param rawToken the generated refresh token value delivered to the client
 * @param tokenHash the hash stored to look up the token when it is presented
 */
public record GeneratedRefreshToken(
        String rawToken,
        String tokenHash
) {

    public GeneratedRefreshToken {
        Objects.requireNonNull(rawToken, "rawToken must not be null");
        Objects.requireNonNull(tokenHash, "tokenHash must not be null");
    }

    @Override
    public String toString() {
        return "GeneratedRefreshToken[rawToken=<redacted>, tokenHash=<redacted>]";
    }
}
