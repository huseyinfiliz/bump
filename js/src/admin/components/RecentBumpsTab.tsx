import app from 'flarum/admin/app';
import SettingsSection from 'flarum/admin/components/SettingsSection';
import Component, { type ComponentAttrs } from 'flarum/common/Component';
import Icon from 'flarum/common/components/Icon';
import LoadingIndicator from 'flarum/common/components/LoadingIndicator';
import humanTime from 'flarum/common/helpers/humanTime';
import type Mithril from 'mithril';
import type { BumpStats, RecentBump } from '../types';
import StatsCards from './StatsCards';

interface RecentBumpsTabAttrs extends ComponentAttrs {
  stats: BumpStats | null;
  recentBumps: RecentBump[];
  loading: boolean;
}

export default class RecentBumpsTab extends Component<RecentBumpsTabAttrs> {
  view(): Mithril.Children {
    const { stats, recentBumps, loading } = this.attrs;

    return (
      <div className="BumpSettings-sections">
        <SettingsSection
          id="huseyinfiliz-bump-section-stats"
          label={app.translator.trans('huseyinfiliz-bump.admin.stats.title')}
          icon="fas fa-chart-bar"
        >
          {loading && !stats ? (
            <div className="BumpSettings-loading">
              <LoadingIndicator />
            </div>
          ) : (
            <StatsCards stats={stats} />
          )}
        </SettingsSection>

        <SettingsSection
          id="huseyinfiliz-bump-section-recent"
          label={app.translator.trans('huseyinfiliz-bump.admin.recent_bumps.title')}
          description={
            !loading && recentBumps.length > 0
              ? app.translator.trans('huseyinfiliz-bump.admin.recent_bumps.showing', {
                  count: recentBumps.length,
                })
              : undefined
          }
          icon="fas fa-history"
        >
          {loading ? (
            <div className="BumpSettings-loading">
              <LoadingIndicator />
              <p className="helpText">{app.translator.trans('huseyinfiliz-bump.admin.recent_bumps.loading')}</p>
            </div>
          ) : recentBumps.length === 0 ? (
            <div className="BumpSettings-emptyState">
              <Icon name="fas fa-level-up-alt" className="BumpSettings-emptyStateIcon" />
              <div className="BumpSettings-emptyStateBody">
                <strong>{app.translator.trans('huseyinfiliz-bump.admin.recent_bumps.title')}</strong>
                <p className="helpText">{app.translator.trans('huseyinfiliz-bump.admin.recent_bumps.no_bumps')}</p>
              </div>
            </div>
          ) : (
            <div className="RecentBumps-list">{recentBumps.map((bump) => this.bumpCard(bump))}</div>
          )}
        </SettingsSection>
      </div>
    );
  }

  bumpCard(bump: RecentBump): Mithril.Children {
    const slugPart = bump.discussion_slug ? '-' + bump.discussion_slug : '';
    const discussionUrl = app.forum.attribute<string>('baseUrl') + '/d/' + bump.discussion_id + slugPart;

    return (
      <div key={bump.id} className="BumpCard BumpCard--manual">
        <div className="BumpCard-header">
          <div className="BumpCard-discussion">
            <Icon name="fas fa-comments" />
            <a href={discussionUrl} target="_blank" rel="noopener noreferrer">
              <strong>{bump.discussion_title || app.translator.trans('huseyinfiliz-bump.admin.recent_bumps.untitled')}</strong>
            </a>
          </div>

          <div className="BumpCard-meta">
            <span className="BumpCard-typeBadge BumpCard-typeBadge--manual">
              <Icon name="fas fa-hand-pointer" />
              <span>{app.translator.trans('huseyinfiliz-bump.admin.recent_bumps.type_manual')}</span>
            </span>

            <span className="BumpCard-dateBadge">
              <Icon name="far fa-clock" />
              <span>{humanTime(new Date(bump.created_at))}</span>
            </span>
          </div>
        </div>

        <div className="BumpCard-footer">
          {bump.username ? (
            <div className="BumpCard-user">
              <Icon name="fas fa-user" />
              <span>{bump.username}</span>
            </div>
          ) : (
            <div className="BumpCard-user">
              <Icon name="fas fa-robot" />
              <span>{app.translator.trans('huseyinfiliz-bump.admin.recent_bumps.system')}</span>
            </div>
          )}

          <a href={discussionUrl} target="_blank" rel="noopener noreferrer" className="BumpCard-link">
            {app.translator.trans('huseyinfiliz-bump.admin.recent_bumps.view_discussion')}
            <Icon name="fas fa-external-link-alt" />
          </a>
        </div>
      </div>
    );
  }
}
