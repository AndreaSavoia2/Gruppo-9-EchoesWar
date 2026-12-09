package it.echoeswar.management.security.session.repository;

import it.echoeswar.management.security.session.entity.AuthenticationSession;
import it.echoeswar.management.security.session.enumerated.SessionRevocationReason;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Persists authentication sessions and provides queries for active sessions. */
public interface AuthenticationSessionRepository
        extends JpaRepository<AuthenticationSession, UUID> {

    /**
     * Finds an active session and locks it for an update.
     *
     * @param sessionId session identifier
     * @param now instant used to check expiration
     * @return the active session, if found
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        select authenticationSession
        from AuthenticationSession authenticationSession
        where authenticationSession.id = :sessionId
          and authenticationSession.revokedAt is null
          and authenticationSession.expiresAt > :now
        """)
    Optional<AuthenticationSession> findActiveByIdForUpdate(
            @Param("sessionId") UUID sessionId,
            @Param("now") Instant now
    );

    /**
     * Finds and locks all active sessions of a user.
     *
     * @param userId session owner
     * @param now instant used to check expiration
     * @return active sessions ordered by identifier
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        select authenticationSession
        from AuthenticationSession authenticationSession
        where authenticationSession.user.id = :userId
          and authenticationSession.revokedAt is null
          and authenticationSession.expiresAt > :now
        order by authenticationSession.id
        """)
    List<AuthenticationSession> findActiveByUserIdForUpdate(
            @Param("userId") UUID userId,
            @Param("now") Instant now
    );

    /**
     * Finds an active session owned by a user.
     *
     * @param sessionId session identifier
     * @param userId expected owner
     * @param now instant used to check expiration
     * @return the active session, if found
     */
    @Query("""
            select authenticationSession
            from AuthenticationSession authenticationSession
            where authenticationSession.id = :sessionId
              and authenticationSession.user.id = :userId
              and authenticationSession.revokedAt is null
              and authenticationSession.expiresAt > :now
            """)
    Optional<AuthenticationSession> findActiveByIdAndUserId(
            @Param("sessionId") UUID sessionId,
            @Param("userId") UUID userId,
            @Param("now") Instant now
    );

    /**
     * Finds an active session owned by a user and locks it for an update.
     *
     * @param sessionId session identifier
     * @param userId expected owner
     * @param now instant used to check expiration
     * @return the active session, if found
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
        select authenticationSession
        from AuthenticationSession authenticationSession
        where authenticationSession.id = :sessionId
          and authenticationSession.user.id = :userId
          and authenticationSession.revokedAt is null
          and authenticationSession.expiresAt > :now
        """)
    Optional<AuthenticationSession> findActiveByIdAndUserIdForUpdate(
            @Param("sessionId") UUID sessionId,
            @Param("userId") UUID userId,
            @Param("now") Instant now
    );

    /**
     * Lists active sessions for a user, most recently used first.
     *
     * @param userId session owner
     * @param now instant used to check expiration
     * @return active sessions
     */
    @Query("""
            select authenticationSession
            from AuthenticationSession authenticationSession
            where authenticationSession.user.id = :userId
              and authenticationSession.revokedAt is null
              and authenticationSession.expiresAt > :now
            order by authenticationSession.lastUsedAt desc
            """)
    List<AuthenticationSession> findActiveByUserId(
            @Param("userId") UUID userId,
            @Param("now") Instant now
    );

    /**
     * Extends an active session and records its latest use.
     *
     * @param sessionId session identifier
     * @param lastUsedAt new last-used instant
     * @param expiresAt new expiration instant
     * @param now instant used to check current expiration
     * @return number of updated sessions
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update AuthenticationSession authenticationSession
            set authenticationSession.lastUsedAt = :lastUsedAt,
                authenticationSession.expiresAt = :expiresAt
            where authenticationSession.id = :sessionId
              and authenticationSession.revokedAt is null
              and authenticationSession.expiresAt > :now
            """)
    int renewActiveSession(
            @Param("sessionId") UUID sessionId,
            @Param("lastUsedAt") Instant lastUsedAt,
            @Param("expiresAt") Instant expiresAt,
            @Param("now") Instant now
    );

    /**
     * Revokes one active session owned by a user.
     *
     * @param sessionId session identifier
     * @param userId expected owner
     * @param revokedAt revocation instant
     * @param revocationReason reason for revocation
     * @param now instant used to check expiration
     * @return number of updated sessions
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
        update AuthenticationSession authenticationSession
        set authenticationSession.revokedAt = :revokedAt,
            authenticationSession.revocationReason = :revocationReason
        where authenticationSession.id = :sessionId
          and authenticationSession.user.id = :userId
          and authenticationSession.revokedAt is null
          and authenticationSession.expiresAt > :now
        """)
    int revokeActiveSessionByIdAndUserId(
            @Param("sessionId") UUID sessionId,
            @Param("userId") UUID userId,
            @Param("revokedAt") Instant revokedAt,
            @Param("revocationReason") SessionRevocationReason revocationReason,
            @Param("now") Instant now
    );

    /**
     * Revokes selected active sessions belonging to a user.
     *
     * @param sessionIds identifiers of sessions to revoke
     * @param userId expected owner
     * @param revokedAt revocation instant
     * @param revocationReason reason for revocation
     * @param now instant used to check expiration
     * @return number of updated sessions
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
        update AuthenticationSession authenticationSession
        set authenticationSession.revokedAt = :revokedAt,
            authenticationSession.revocationReason = :revocationReason
        where authenticationSession.id in :sessionIds
          and authenticationSession.user.id = :userId
          and authenticationSession.revokedAt is null
          and authenticationSession.expiresAt > :now
        """)
    int revokeActiveSessionsByIdsAndUserId(
            @Param("sessionIds") List<UUID> sessionIds,
            @Param("userId") UUID userId,
            @Param("revokedAt") Instant revokedAt,
            @Param("revocationReason") SessionRevocationReason revocationReason,
            @Param("now") Instant now
    );

    /**
     * Revokes a session if it has not already been revoked.
     *
     * @param sessionId session identifier
     * @param revokedAt revocation instant
     * @param revocationReason reason for revocation
     * @return number of updated sessions
     */
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            update AuthenticationSession authenticationSession
            set authenticationSession.revokedAt = :revokedAt,
                authenticationSession.revocationReason = :revocationReason
            where authenticationSession.id = :sessionId
              and authenticationSession.revokedAt is null
            """)
    int revokeSessionIfNotRevoked(
            @Param("sessionId") UUID sessionId,
            @Param("revokedAt") Instant revokedAt,
            @Param("revocationReason") SessionRevocationReason revocationReason
    );
}
