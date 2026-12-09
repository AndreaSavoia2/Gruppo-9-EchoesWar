package it.echoeswar.management.mission.payload.response;

import io.swagger.v3.oas.annotations.media.Schema;
import it.echoeswar.management.mission.entity.Mission;
import it.echoeswar.management.mission.entity.UserMission;

import java.time.Instant;

/**
 * Public catalog entry together with the authenticated user's current progress.
 *
 * @param id unique mission identifier
 * @param code stable mission code
 * @param nameIt mission name in Italian
 * @param nameEn mission name in English
 * @param descriptionIt mission description in Italian, when available
 * @param descriptionEn mission description in English, when available
 * @param rewardCredits credits awarded on completion
 * @param progress primary progress accumulated by the user
 * @param targetProgress primary progress required for completion
 * @param secondaryProgress secondary progress accumulated by the user
 * @param secondaryTargetProgress secondary progress required for completion
 * @param completed whether the user has completed the mission
 * @param completedAt completion time, or {@code null} while the mission is incomplete
 */
@Schema(name = "MissionResponse", description = "Mission definition and personal progress.")
public record MissionResponse(
        @Schema(description = "Unique mission identifier.", example = "1", accessMode = Schema.AccessMode.READ_ONLY)
        long id,

        @Schema(description = "Stable mission code.", example = "FIRST_DUEL", accessMode = Schema.AccessMode.READ_ONLY)
        String code,

        @Schema(description = "Mission name in Italian.", example = "Primo duello", accessMode = Schema.AccessMode.READ_ONLY)
        String nameIt,

        @Schema(description = "Mission name in English.", example = "First duel", accessMode = Schema.AccessMode.READ_ONLY)
        String nameEn,

        @Schema(description = "Mission description in Italian.", nullable = true, accessMode = Schema.AccessMode.READ_ONLY)
        String descriptionIt,

        @Schema(description = "Mission description in English.", nullable = true, accessMode = Schema.AccessMode.READ_ONLY)
        String descriptionEn,

        @Schema(description = "Credits awarded when the mission is completed.", example = "100", accessMode = Schema.AccessMode.READ_ONLY)
        long rewardCredits,

        @Schema(description = "Primary progress accumulated by the user.", example = "1", accessMode = Schema.AccessMode.READ_ONLY)
        long progress,

        @Schema(description = "Primary progress required for completion.", example = "2", accessMode = Schema.AccessMode.READ_ONLY)
        long targetProgress,

        @Schema(description = "Secondary progress accumulated by the user.", example = "0", accessMode = Schema.AccessMode.READ_ONLY)
        long secondaryProgress,

        @Schema(description = "Secondary progress required for completion.", example = "0", accessMode = Schema.AccessMode.READ_ONLY)
        long secondaryTargetProgress,

        @Schema(description = "Whether the mission has been completed.", example = "false", accessMode = Schema.AccessMode.READ_ONLY)
        boolean completed,

        @Schema(description = "Time at which the mission was completed.", format = "date-time", nullable = true, accessMode = Schema.AccessMode.READ_ONLY)
        Instant completedAt
) {

    /**
     * Creates a mission response by combining catalog data with personal progress.
     *
     * @param mission active mission definition
     * @param userMission user's progress row, or {@code null} if no progress has started
     * @return mission definition and personal progress
     */
    public static MissionResponse from(Mission mission, UserMission userMission) {
        long progress = userMission == null ? 0L : userMission.getProgress();
        long secondaryProgress = userMission == null ? 0L : userMission.getSecondaryProgress();
        Instant completedAt = userMission == null ? null : userMission.getCompletedAt();

        return new MissionResponse(
                mission.getId(),
                mission.getCode(),
                mission.getNameIt(),
                mission.getNameEn(),
                mission.getDescriptionIt(),
                mission.getDescriptionEn(),
                mission.getRewardCredits(),
                progress,
                mission.getTargetProgress(),
                secondaryProgress,
                mission.getSecondaryTargetProgress(),
                completedAt != null,
                completedAt
        );
    }
}
