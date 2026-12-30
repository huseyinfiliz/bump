import app from 'flarum/forum/app';
import { extend } from 'flarum/common/extend';
import DiscussionControls from 'flarum/forum/utils/DiscussionControls';
import Button from 'flarum/common/components/Button';
import Discussion from 'flarum/common/models/Discussion';
import humanTime from 'flarum/common/helpers/humanTime';
import type { ApiPayloadSingle } from 'flarum/common/Store';
import type RequestError from 'flarum/common/utils/RequestError';
import type { BumpQuotaInfo } from './extend';

export { default as extend } from './extend';
export type { BumpQuotaInfo } from './extend';

function formatCooldownTime(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

app.initializers.add('huseyinfiliz/bump', () => {
  extend(DiscussionControls, 'moderationControls', function (items, discussion: Discussion) {
    const manualBumpEnabled = app.forum.attribute<boolean>('huseyinfiliz-bump.enable-manual-bump');

    if (!manualBumpEnabled) {
      return;
    }

    if (!discussion.canBump()) {
      return;
    }

    const cooldownHours = discussion.bumpCooldownHours() || 0;
    const isModerator = discussion.canModerateBumps();
    const isBumpDisabled = discussion.isBumpDisabled();
    const lastManualBumpedAt = discussion.lastManualBumpedAt();
    const dailyQuota = discussion.dailyBumpQuota();
    const weeklyQuota = discussion.weeklyBumpQuota();

    let canBumpNow = true;
    let buttonText = app.translator.trans('huseyinfiliz-bump.forum.bump_button');
    let tooltipText = buttonText;
    let disableReason = '';
    let cooldownMinutes = 0;

    if (isBumpDisabled) {
      canBumpNow = false;
      disableReason = String(app.translator.trans('huseyinfiliz-bump.forum.bump_disabled_for_group'));
      buttonText = app.translator.trans('huseyinfiliz-bump.forum.bump_disabled');
      tooltipText = disableReason;
    }

    if (!isModerator && !isBumpDisabled) {
      if (cooldownHours > 0 && lastManualBumpedAt) {
        const hoursSince = (Date.now() - lastManualBumpedAt.getTime()) / (1000 * 60 * 60);

        if (hoursSince < cooldownHours) {
          canBumpNow = false;
          cooldownMinutes = Math.ceil((cooldownHours - hoursSince) * 60);
          const nextBumpTime = new Date(lastManualBumpedAt.getTime() + cooldownHours * 60 * 60 * 1000);
          disableReason = String(
            app.translator.trans('huseyinfiliz-bump.forum.bump_cooldown', {
              time: humanTime(nextBumpTime),
            })
          );
        }
      }

      if (canBumpNow && dailyQuota && dailyQuota.remaining <= 0) {
        canBumpNow = false;
        disableReason = String(app.translator.trans('huseyinfiliz-bump.forum.bump_quota_exceeded_daily'));
      }

      if (canBumpNow && weeklyQuota && weeklyQuota.remaining <= 0) {
        canBumpNow = false;
        disableReason = String(app.translator.trans('huseyinfiliz-bump.forum.bump_quota_exceeded_weekly'));
      }

      if (cooldownMinutes > 0) {
        const timeText = formatCooldownTime(cooldownMinutes);
        buttonText = app.translator.trans('huseyinfiliz-bump.forum.bump_button_cooldown', { time: timeText });
        tooltipText = disableReason;
      } else {
        let quotaToShow: BumpQuotaInfo | null = null;
        const quotaInfo: string[] = [];

        if (dailyQuota && dailyQuota.limit > 0) {
          quotaToShow = dailyQuota;
          quotaInfo.push(`Daily: ${dailyQuota.remaining}/${dailyQuota.limit}`);
        }

        if (weeklyQuota && weeklyQuota.limit > 0) {
          quotaInfo.push(`Weekly: ${weeklyQuota.remaining}/${weeklyQuota.limit}`);

          if (!quotaToShow || weeklyQuota.remaining < quotaToShow.remaining) {
            quotaToShow = weeklyQuota;
          }
        }

        if (quotaToShow) {
          buttonText = app.translator.trans('huseyinfiliz-bump.forum.bump_button_quota', { count: quotaToShow.remaining });
          tooltipText = quotaInfo.join(', ');
        } else if (!canBumpNow) {
          tooltipText = disableReason;
        }
      }
    }

    items.add(
      'bump',
      Button.component(
        {
          icon: 'fas fa-level-up-alt',
          disabled: !canBumpNow,
          title: tooltipText,
          onclick: canBumpNow
            ? () => {
                app.alerts.clear();

                app
                  .request<ApiPayloadSingle>({
                    method: 'POST',
                    url: app.forum.attribute<string>('apiUrl') + '/discussions/' + discussion.id() + '/bump',
                  })
                  .then(
                    (response) => {
                      app.store.pushPayload(response);
                      app.discussions.refresh();
                      m.redraw();

                      app.alerts.show({ type: 'success' }, app.translator.trans('huseyinfiliz-bump.forum.bump_success'));
                    },
                    (error: RequestError) => {
                      const apiError = error.response?.errors?.[0] as { detail?: string } | undefined;
                      const message = apiError?.detail || app.translator.trans('huseyinfiliz-bump.forum.bump_error');

                      app.alerts.show({ type: 'error' }, message);
                    }
                  );
              }
            : undefined,
        },
        buttonText
      ),
      -1
    );
  });
});
