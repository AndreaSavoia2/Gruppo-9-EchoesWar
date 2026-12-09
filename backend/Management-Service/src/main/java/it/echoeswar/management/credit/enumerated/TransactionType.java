package it.echoeswar.management.credit.enumerated;

/** Categories of credit movements recorded in a user's wallet history. */
public enum TransactionType {
    CONVERSION_CARDs,
    MISSION_REWARD,
    DAILY_REWARD,
    MATCH_REWARD,

    // negative
    PACKAGE_PURCHASE
}
