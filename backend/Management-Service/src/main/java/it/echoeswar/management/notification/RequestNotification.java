package it.echoeswar.management.notification;

import java.util.UUID;

/** Payload sent to the recipient of a newly created request. */
public record RequestNotification(Type type, Long requestId, UUID senderId) {
    public enum Type {
        FRIENDSHIP_REQUEST,
        TRADE_REQUEST,
        CHALLENGE_REQUEST
    }
}
