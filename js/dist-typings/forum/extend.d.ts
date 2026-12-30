export interface BumpQuotaInfo {
    used: number;
    limit: number;
    remaining: number;
}
declare module 'flarum/common/models/Discussion' {
    export default interface Discussion {
        canBump(): boolean;
        lastBumpedAt(): Date | null;
        lastManualBumpedAt(): Date | null;
        dailyBumpQuota(): BumpQuotaInfo | null;
        weeklyBumpQuota(): BumpQuotaInfo | null;
        bumpCooldownHours(): number;
        canModerateBumps(): boolean;
        isBumpDisabled(): boolean;
    }
}
declare const _default: import("flarum/common/extenders/Model").default[];
export default _default;
