package it.echoeswar.management.notification;

import it.echoeswar.management.security.session.service.AuthenticationSessionService;
import jakarta.websocket.CloseReason;
import jakarta.websocket.CloseReason.CloseCodes;
import jakarta.websocket.Session;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentMap;

/** Tracks connections per user and dispatches notifications after the request commits. */
@Service
@RequiredArgsConstructor
@Slf4j
public class NotificationWebSocketService {
    private final ObjectMapper objectMapper;
    private final AuthenticationSessionService authenticationSessions;
    private final ConcurrentMap<UUID, Set<Connection>> connections = new ConcurrentHashMap<>();

    void register(UUID userId, UUID authenticationSessionId, Instant expiresAt, Session session) {
        session.setMaxIdleTimeout(Math.max(1, Duration.between(Instant.now(), expiresAt).toMillis()));
        session.setMaxTextMessageBufferSize(1024);
        session.setMaxBinaryMessageBufferSize(1024);
        session.getUserProperties().put("org.apache.tomcat.websocket.BLOCKING_SEND_TIMEOUT", 5000L);
        session.addMessageHandler(String.class, ignored -> disconnect(userId, session, CloseCodes.CANNOT_ACCEPT));
        session.addMessageHandler(byte[].class, ignored -> disconnect(userId, session, CloseCodes.CANNOT_ACCEPT));
        connections.compute(userId, (key, existing) -> {
            Set<Connection> userConnections = existing == null ? ConcurrentHashMap.newKeySet() : existing;
            userConnections.add(new Connection(authenticationSessionId, expiresAt, session));
            return userConnections;
        });
    }

    void unregister(UUID userId, Session session) {
        connections.computeIfPresent(userId, (key, userConnections) -> {
            userConnections.removeIf(connection -> connection.session() == session);
            return userConnections.isEmpty() ? null : userConnections;
        });
    }

    void disconnect(UUID userId, Session session, CloseCodes code) {
        unregister(userId, session);
        try {
            session.close(new CloseReason(code, ""));
        } catch (IOException exception) {
            log.debug("Could not close notification WebSocket [socketId={}]", session.getId(), exception);
        }
    }

    @Async("notificationExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void send(RequestNotificationEvent event) {
        Set<Connection> recipients = connections.get(event.recipientId());
        if (recipients == null) {
            return;
        }
        String message = objectMapper.writeValueAsString(event.notification());
        for (Connection connection : recipients) {
            sendToConnection(event.recipientId(), connection, message);
        }
    }

    private void sendToConnection(UUID userId, Connection connection, String message) {
        Session session = connection.session();
        synchronized (connection) {
            if (!session.isOpen()) {
                unregister(userId, session);
                return;
            }
            if (!Instant.now().isBefore(connection.expiresAt())
                    || !authenticationSessions.isSessionActive(userId, connection.authenticationSessionId())) {
                disconnect(userId, session, CloseCodes.VIOLATED_POLICY);
                return;
            }
            try {
                session.getBasicRemote().sendText(message);
            } catch (IOException | IllegalStateException exception) {
                log.debug("Notification WebSocket send failed [socketId={}]", session.getId(), exception);
                disconnect(userId, session, CloseCodes.UNEXPECTED_CONDITION);
            }
        }
    }

    private record Connection(UUID authenticationSessionId, Instant expiresAt, Session session) {
    }
}
