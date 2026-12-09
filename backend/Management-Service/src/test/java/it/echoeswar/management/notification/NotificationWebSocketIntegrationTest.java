package it.echoeswar.management.notification;

import it.echoeswar.management.security.config.CorsConfig;
import it.echoeswar.management.security.config.SecurityConfig;
import it.echoeswar.management.security.handler.RestAccessDeniedHandler;
import it.echoeswar.management.security.handler.RestAuthenticationEntryPoint;
import it.echoeswar.management.security.jwt.converter.CustomJwtAuthenticationConverter;
import it.echoeswar.management.security.session.config.RefreshTokenCookieProperties;
import it.echoeswar.management.security.session.service.AuthenticationSessionService;
import it.echoeswar.management.security.userdetails.CustomUserDetails;
import it.echoeswar.management.security.userdetails.CustomUserDetailsService;
import it.echoeswar.management.user.entity.Role;
import it.echoeswar.management.user.entity.User;
import it.echoeswar.management.user.enumerated.RoleName;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.EnableAutoConfiguration;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.data.jpa.autoconfigure.DataJpaRepositoriesAutoConfiguration;
import org.springframework.boot.flyway.autoconfigure.FlywayAutoConfiguration;
import org.springframework.boot.hibernate.autoconfigure.HibernateJpaAutoConfiguration;
import org.springframework.boot.jdbc.autoconfigure.DataSourceAutoConfiguration;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestComponent;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.datasource.DataSourceTransactionManager;
import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.EnableTransactionManagement;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.net.http.WebSocketHandshakeException;
import java.nio.ByteBuffer;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.when;

@SpringBootTest(
        classes = NotificationWebSocketIntegrationTest.WebApplication.class,
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "security.cors.allowed-origins=http://localhost:5173"
)
class NotificationWebSocketIntegrationTest {

    private static final String ORIGIN = "http://localhost:5173";
    private static final String PROTOCOL = "echoeswars.notifications.v1";
    private static final String SENDER_TOKEN = "sender.access.token";
    private static final String RECIPIENT_TOKEN = "recipient.access.token";
    private final UUID senderId = UUID.randomUUID();
    private final UUID recipientId = UUID.randomUUID();

    @LocalServerPort
    private int port;
    @Autowired
    private ApplicationEventPublisher events;
    @Autowired
    private TransactionTemplate transactions;
    @Autowired
    private ObjectMapper objectMapper;
    @MockitoBean
    private JwtDecoder jwtDecoder;
    @MockitoBean
    private CustomUserDetailsService userDetailsService;
    @MockitoBean
    private AuthenticationSessionService sessionService;

    @BeforeEach
    void authenticateBothUsers() {
        registerToken(SENDER_TOKEN, senderId);
        registerToken(RECIPIENT_TOKEN, recipientId);
    }

    @Test
    void requiresAuthenticationAndAnAllowedOrigin() {
        try (HttpClient client = HttpClient.newHttpClient()) {
            assertRejected(401, client.newWebSocketBuilder()
                    .header(HttpHeaders.ORIGIN, ORIGIN)
                    .subprotocols(PROTOCOL));
            assertRejected(403, client.newWebSocketBuilder()
                    .header(HttpHeaders.ORIGIN, "http://untrusted.example")
                    .subprotocols(PROTOCOL, "bearer." + RECIPIENT_TOKEN));
        }
    }

    @Test
    void sendsCommittedRequestsOnlyToTheirAuthenticatedRecipients() throws Exception {
        try (HttpClient client = HttpClient.newHttpClient()) {
            SocketListener recipientListener = new SocketListener();
            SocketListener senderListener = new SocketListener();
            WebSocket recipientSocket = connect(client.newWebSocketBuilder()
                    .header(HttpHeaders.ORIGIN, ORIGIN)
                    .subprotocols(PROTOCOL, "bearer." + RECIPIENT_TOKEN), recipientListener);
            WebSocket senderSocket = null;
            try {
                senderSocket = connect(client.newWebSocketBuilder()
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + SENDER_TOKEN)
                        .subprotocols(PROTOCOL), senderListener);

                transactions.executeWithoutResult(status -> {
                    events.publishEvent(new RequestNotificationEvent(recipientId,
                            new RequestNotification(RequestNotification.Type.FRIENDSHIP_REQUEST, 0L, senderId)));
                    assertDoesNotThrow(() -> assertNull(recipientListener.messages.poll(200, TimeUnit.MILLISECONDS)));
                    status.setRollbackOnly();
                });
                assertNull(recipientListener.messages.poll(200, TimeUnit.MILLISECONDS));

                long requestId = 1;
                for (RequestNotification.Type type : RequestNotification.Type.values()) {
                    publishCommitted(recipientId, new RequestNotification(type, requestId, senderId));
                    assertNotification(recipientListener, type, requestId, senderId);
                    requestId++;
                }

                publishCommitted(senderId, new RequestNotification(
                        RequestNotification.Type.FRIENDSHIP_REQUEST, requestId, recipientId));
                assertNotification(senderListener, RequestNotification.Type.FRIENDSHIP_REQUEST, requestId, recipientId);
                assertNull(recipientListener.messages.poll(200, TimeUnit.MILLISECONDS));
            } finally {
                recipientSocket.abort();
                if (senderSocket != null) {
                    senderSocket.abort();
                }
            }
        }
    }

    private void publishCommitted(UUID recipient, RequestNotification notification) {
        transactions.executeWithoutResult(status ->
                events.publishEvent(new RequestNotificationEvent(recipient, notification)));
    }

    private void assertRejected(int expectedStatus, WebSocket.Builder builder) {
        ExecutionException failure = assertThrows(ExecutionException.class,
                () -> builder.buildAsync(endpoint(), new SocketListener()).get(5, TimeUnit.SECONDS));
        WebSocketHandshakeException handshake = assertInstanceOf(WebSocketHandshakeException.class, failure.getCause());
        assertEquals(expectedStatus, handshake.getResponse().statusCode());
    }

    private WebSocket connect(WebSocket.Builder builder, SocketListener listener) throws Exception {
        WebSocket socket = builder.connectTimeout(Duration.ofSeconds(5))
                .buildAsync(endpoint(), listener).get(5, TimeUnit.SECONDS);
        try {
            assertEquals(PROTOCOL, socket.getSubprotocol());
            socket.sendPing(ByteBuffer.wrap(new byte[]{1})).get(5, TimeUnit.SECONDS);
            assertTrue(listener.pong.await(5, TimeUnit.SECONDS), "WebSocket did not respond to ping");
            return socket;
        } catch (Exception | AssertionError failure) {
            socket.abort();
            throw failure;
        }
    }

    private void assertNotification(SocketListener listener, RequestNotification.Type type, long requestId, UUID sourceId)
            throws InterruptedException {
        String text = listener.messages.poll(5, TimeUnit.SECONDS);
        assertNotNull(text, "WebSocket did not receive a notification");
        JsonNode message = objectMapper.readTree(text);
        assertEquals(type.name(), message.path("type").asText());
        assertEquals(requestId, message.path("requestId").asLong());
        assertEquals(sourceId.toString(), message.path("senderId").asText());
    }

    private void registerToken(String token, UUID userId) {
        UUID sessionId = UUID.randomUUID();
        Instant now = Instant.now();
        Jwt jwt = Jwt.withTokenValue(token)
                .header("alg", "RS256")
                .subject(userId.toString())
                .claim("sid", sessionId.toString())
                .issuedAt(now)
                .expiresAt(now.plusSeconds(60))
                .build();
        User user = User.builder()
                .id(userId)
                .email(userId + "@example.test")
                .role(new Role(RoleName.ROLE_USER))
                .build();
        when(jwtDecoder.decode(token)).thenReturn(jwt);
        when(userDetailsService.loadUserById(userId)).thenReturn(CustomUserDetails.forJwtAuthentication(user));
        when(sessionService.isSessionActive(userId, sessionId)).thenReturn(true);
    }

    private URI endpoint() {
        return URI.create("ws://localhost:" + port + "/api/v1/private/notifications/ws");
    }

    private static class SocketListener implements WebSocket.Listener {
        private final BlockingQueue<String> messages = new LinkedBlockingQueue<>();
        private final StringBuilder fragments = new StringBuilder();
        private final CountDownLatch pong = new CountDownLatch(1);

        @Override
        public CompletionStage<?> onText(WebSocket socket, CharSequence content, boolean last) {
            fragments.append(content);
            if (last) {
                messages.add(fragments.toString());
                fragments.setLength(0);
            }
            return WebSocket.Listener.super.onText(socket, content, last);
        }

        @Override
        public CompletionStage<?> onPong(WebSocket socket, ByteBuffer message) {
            pong.countDown();
            return WebSocket.Listener.super.onPong(socket, message);
        }
    }

    @Configuration(proxyBeanMethods = false)
    @TestComponent
    @EnableAutoConfiguration(exclude = {
            DataSourceAutoConfiguration.class,
            DataJpaRepositoriesAutoConfiguration.class,
            FlywayAutoConfiguration.class,
            HibernateJpaAutoConfiguration.class
    })
    @EnableConfigurationProperties(RefreshTokenCookieProperties.class)
    @EnableTransactionManagement
    @Import({
            CorsConfig.class,
            SecurityConfig.class,
            RestAuthenticationEntryPoint.class,
            RestAccessDeniedHandler.class,
            CustomJwtAuthenticationConverter.class,
            NotificationConfiguration.class,
            NotificationWebSocketController.class,
            NotificationWebSocketService.class
    })
    static class WebApplication {
        @Bean
        DataSourceTransactionManager transactionManager() {
            return new DataSourceTransactionManager(new DriverManagerDataSource("jdbc:h2:mem:notification-websocket"));
        }
    }
}
