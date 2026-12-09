package it.echoeswar.management.user.enumerated;

/** States that determine whether an account can obtain or continue using credentials. */
public enum AccountStatus {

    /** Account awaiting email verification. */
    PENDING_EMAIL_VERIFICATION,
    /** Account permitted to authenticate. */
    ACTIVE,
    /** Account disabled from authenticating. */
    DISABLED,
    /** Account banned from authenticating. */
    BANNED
}
