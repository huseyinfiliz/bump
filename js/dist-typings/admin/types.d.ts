export interface BumpStats {
    totalBumps: number;
    todayBumps: number;
    weekBumps: number;
    absorberActive: boolean;
    lastBumpDate: string | null;
}
export interface RecentBump {
    id: number;
    discussion_id: number;
    discussion_title: string | null;
    discussion_slug: string | null;
    user_id: number | null;
    username: string | null;
    type: string;
    created_at: string;
}
export interface BumpStatsResponse extends BumpStats {
    recentBumps?: RecentBump[];
}
export interface ManualGroupOverride {
    cooldown?: number;
    daily?: number;
    weekly?: number;
}
export interface AbsorberGroupOverride {
    threshold?: number;
}
export interface GlobalBumpSettings {
    cooldown: number;
    daily: number;
    weekly: number;
    threshold: number;
}
