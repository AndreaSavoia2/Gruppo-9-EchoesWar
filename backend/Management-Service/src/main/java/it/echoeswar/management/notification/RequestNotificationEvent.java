package it.echoeswar.management.notification;

import java.util.UUID;

/** Routes a committed request notification to its recipient. */
public record RequestNotificationEvent(UUID recipientId, RequestNotification notification) {
}
