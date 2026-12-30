import Extend from 'flarum/common/extenders';
import Model from 'flarum/common/Model';
import Discussion from 'flarum/common/models/Discussion';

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

export default [
  new Extend.Model(Discussion)
    .attribute<boolean>('canBump')
    .attribute<Date | null, string | null>('lastBumpedAt', Model.transformDate)
    .attribute<Date | null, string | null>('lastManualBumpedAt', Model.transformDate)
    .attribute<BumpQuotaInfo | null>('dailyBumpQuota')
    .attribute<BumpQuotaInfo | null>('weeklyBumpQuota')
    .attribute<number, number | null | undefined>('bumpCooldownHours', (value) => value || 0)
    .attribute<boolean, boolean | null | undefined>('canModerateBumps', Boolean)
    .attribute<boolean, boolean | null | undefined>('isBumpDisabled', Boolean),
];
