package it.echoeswar.management.notification;

import io.swagger.v3.oas.annotations.Hidden;
import it.echoeswar.management.security.jwt.authentication.JwtSessionAuthenticationToken;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.websocket.CloseReason;
import jakarta.websocket.DeploymentException;
import jakarta.websocket.Endpoint;
import jakarta.websocket.EndpointConfig;
import jakarta.websocket.Session;
import jakarta.websocket.server.ServerContainer;
import jakarta.websocket.server.ServerEndpointConfig;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Upgrades an authenticated HTTP request to the user's notification stream.
 * Browser clients offer the notification protocol and {@code bearer.<access-token>}.
 * Only the notification protocol is negotiated in the upgrade response.
 */
@Hidden
@RestController
@RequiredArgsConstructor
public class NotificationWebSocketController {
    public static final String PATH = "/api/v1/private/notifications/ws";
    private static final String PROTOCOL = "echoeswars.notifications.v1";

    private final NotificationWebSocketService notifications;

    @GetMapping(PATH)
    public void connect(JwtSessionAuthenticationToken authentication,
                        HttpServletRequest request, HttpServletResponse response)
            throws IOException, DeploymentException {
        if (!"websocket".equalsIgnoreCase(request.getHeader(HttpHeaders.UPGRADE))) {
            throw new ResponseStatusException(HttpStatus.UPGRADE_REQUIRED);
        }
        Instant expiresAt = authentication == null ? null : authentication.getExpiresAt();
        if (expiresAt == null || !Instant.now().isBefore(expiresAt)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        }

        NotificationEndpoint endpoint = new NotificationEndpoint(
                authentication.getPrincipal().getId(), authentication.getSessionId(), expiresAt);
        ServerEndpointConfig configuration = ServerEndpointConfig.Builder.create(NotificationEndpoint.class, PATH)
                .subprotocols(List.of(PROTOCOL))
                .configurator(new ServerEndpointConfig.Configurator() {
                    @Override
                    public <T> T getEndpointInstance(Class<T> endpointClass) {
                        return endpointClass.cast(endpoint);
                    }
                })
                .build();
        ServerContainer container = (ServerContainer) request.getServletContext()
                .getAttribute(ServerContainer.class.getName());
        container.upgradeHttpToWebSocket(request, response, configuration, Map.of());
    }

    public final class NotificationEndpoint extends Endpoint {
        private final UUID userId;
        private final UUID sessionId;
        private final Instant expiresAt;

        private NotificationEndpoint(UUID userId, UUID sessionId, Instant expiresAt) {
            this.userId = userId;
            this.sessionId = sessionId;
            this.expiresAt = expiresAt;
        }

        @Override
        public void onOpen(Session session, EndpointConfig config) {
            notifications.register(userId, sessionId, expiresAt, session);
        }

        @Override
        public void onClose(Session session, CloseReason reason) {
            notifications.unregister(userId, session);
        }

        @Override
        public void onError(Session session, Throwable error) {
            notifications.disconnect(userId, session, CloseReason.CloseCodes.UNEXPECTED_CONDITION);
        }
    }
}
