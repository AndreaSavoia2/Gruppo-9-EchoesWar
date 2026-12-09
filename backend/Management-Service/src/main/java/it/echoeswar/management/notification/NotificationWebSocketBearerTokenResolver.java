package it.echoeswar.management.notification;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.security.oauth2.server.resource.InvalidBearerTokenException;
import org.springframework.security.oauth2.server.resource.web.BearerTokenResolver;
import org.springframework.security.oauth2.server.resource.web.DefaultBearerTokenResolver;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.security.web.util.matcher.RequestMatcher;

import java.util.Arrays;
import java.util.Collections;
import java.util.List;

/** Accepts the browser's bearer credential only during a notification WebSocket upgrade. */
public class NotificationWebSocketBearerTokenResolver implements BearerTokenResolver {
    private static final String BEARER_PREFIX = "bearer.";

    private final BearerTokenResolver defaultResolver = new DefaultBearerTokenResolver();
    private final RequestMatcher handshake = PathPatternRequestMatcher.pathPattern(
            HttpMethod.GET, NotificationWebSocketController.PATH);

    @Override
    public String resolve(HttpServletRequest request) {
        String headerToken = defaultResolver.resolve(request);
        if (!handshake.matches(request) || !"websocket".equalsIgnoreCase(request.getHeader(HttpHeaders.UPGRADE))) {
            return headerToken;
        }

        List<String> protocolTokens = Collections.list(request.getHeaders("Sec-WebSocket-Protocol"))
                .stream()
                .flatMap(value -> Arrays.stream(value.split(",")))
                .map(String::strip)
                .filter(protocol -> protocol.startsWith(BEARER_PREFIX))
                .toList();
        if (protocolTokens.isEmpty()) {
            return headerToken;
        }
        if (headerToken != null || protocolTokens.size() != 1 || protocolTokens.getFirst().equals(BEARER_PREFIX)) {
            throw new InvalidBearerTokenException("Invalid WebSocket bearer credential.");
        }
        return protocolTokens.getFirst().substring(BEARER_PREFIX.length());
    }
}
