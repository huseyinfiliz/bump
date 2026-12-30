import app from 'flarum/admin/app';
import type { SettingsComponentOptions } from 'flarum/admin/components/AdminPage';
import SettingsSection from 'flarum/admin/components/SettingsSection';
import Component, { type ComponentAttrs } from 'flarum/common/Component';
import Button from 'flarum/common/components/Button';
import Form from 'flarum/common/components/Form';
import Icon from 'flarum/common/components/Icon';
import Group from 'flarum/common/models/Group';
import type Stream from 'flarum/common/utils/Stream';
import type Mithril from 'mithril';
import SelectGroupsModal from './SelectGroupsModal';

interface BumpTabAttrs extends ComponentAttrs {
  buildSettingComponent: (options: SettingsComponentOptions) => Mithril.Children;
  submitButton: () => Mithril.Children;
  resetButton: () => Mithril.Children;
  setting: (key: string, fallback?: string) => Stream<string>;
}

export default class BumpTab extends Component<BumpTabAttrs> {
  getModeratorGroups(): Group[] {
    const settingValue = this.attrs.setting('huseyinfiliz-bump.moderator-groups')();
    let selectedGroupIds: string[] = [];

    try {
      const parsed: unknown = JSON.parse(settingValue || '[]');
      selectedGroupIds = Array.isArray(parsed) ? parsed.map(String) : [];
    } catch (e) {
      console.error('Failed to parse moderator-groups setting:', e);
    }

    const allGroups = app.store.all<Group>('groups');
    return allGroups.filter((group) => selectedGroupIds.includes(String(group.id())));
  }

  openModeratorGroupsModal(): void {
    const settingValue = this.attrs.setting('huseyinfiliz-bump.moderator-groups')();
    let selectedGroupIds: string[] = [];

    try {
      const parsed: unknown = JSON.parse(settingValue || '[]');
      selectedGroupIds = Array.isArray(parsed) ? parsed.map(String) : [];
    } catch (e) {
      console.error('Failed to parse moderator-groups setting:', e);
    }

    app.modal.show(SelectGroupsModal, {
      selectedGroupIds,
      onsubmit: (newSelectedGroupIds: string[]) => {
        this.attrs.setting('huseyinfiliz-bump.moderator-groups')(JSON.stringify(newSelectedGroupIds));
        m.redraw();
      },
    });
  }

  removeModeratorGroup(groupId: string): void {
    const settingValue = this.attrs.setting('huseyinfiliz-bump.moderator-groups')();
    let selectedGroupIds: string[] = [];

    try {
      const parsed: unknown = JSON.parse(settingValue || '[]');
      selectedGroupIds = Array.isArray(parsed) ? parsed.map(String) : [];
    } catch (e) {
      console.error('Failed to parse moderator-groups setting:', e);
    }

    const newSelectedGroupIds = selectedGroupIds.filter((id) => id !== groupId);
    this.attrs.setting('huseyinfiliz-bump.moderator-groups')(JSON.stringify(newSelectedGroupIds));
    m.redraw();
  }

  renderGroupBadges(groups: Group[], removeCallback: (groupId: string) => void): Mithril.Children {
    return groups.length > 0 ? (
      groups.map((group) => {
        const icon = group.icon();
        const color = group.color();

        return (
          <span className="Badge SelectGroups-badge" key={group.id()} style={{ backgroundColor: color || undefined }} title={group.namePlural()}>
            {icon && <Icon name={icon} />}
            <span className="SelectGroups-badge-name">{group.namePlural()}</span>
            <button
              className="SelectGroups-badge-remove"
              onclick={(e: Event) => {
                e.preventDefault();
                removeCallback(String(group.id()));
              }}
              type="button"
              aria-label={group.namePlural()}
            >
              &times;
            </button>
          </span>
        );
      })
    ) : (
      <p className="SelectGroups-empty">{app.translator.trans('huseyinfiliz-bump.admin.select_groups_modal.no_groups_selected')}</p>
    );
  }

  view(): Mithril.Children {
    const { buildSettingComponent, submitButton, resetButton } = this.attrs;

    return (
      <Form className="AdminPage-settingsForm AdminPage-settingsForm--sectioned">
        <SettingsSection
          id="huseyinfiliz-bump-section-manual"
          label={app.translator.trans('huseyinfiliz-bump.admin.settings.section_manual')}
          icon="fas fa-hand-pointer"
        >
          <div className="Form-group">
            {buildSettingComponent({
              type: 'boolean',
              setting: 'huseyinfiliz-bump.enable-manual-bump',
              label: app.translator.trans('huseyinfiliz-bump.admin.enable_manual_label'),
              help: app.translator.trans('huseyinfiliz-bump.admin.enable_manual_help'),
            })}
          </div>

          <div className="Form-group">
            <label>{app.translator.trans('huseyinfiliz-bump.admin.manual_bump_tags_label')}</label>
            {buildSettingComponent({
              type: 'flarum-tags.select-tags',
              setting: 'huseyinfiliz-bump.manual-bump-tags',
              options: {
                requireParentTag: false,
                limits: {
                  max: {
                    secondary: 0,
                  },
                },
              },
            })}
            <p className="helpText">{app.translator.trans('huseyinfiliz-bump.admin.manual_bump_tags_help')}</p>
          </div>

          <div className="Form-group">
            {buildSettingComponent({
              type: 'number',
              setting: 'huseyinfiliz-bump.manual-cooldown-hours',
              label: app.translator.trans('huseyinfiliz-bump.admin.manual_cooldown_label'),
              help: app.translator.trans('huseyinfiliz-bump.admin.manual_cooldown_help'),
              placeholder: '0',
              min: -1,
            })}
          </div>
        </SettingsSection>

        <SettingsSection
          id="huseyinfiliz-bump-section-quota"
          label={app.translator.trans('huseyinfiliz-bump.admin.settings.section_quota')}
          icon="fas fa-chart-line"
        >
          <div className="Form-group">
            {buildSettingComponent({
              type: 'number',
              setting: 'huseyinfiliz-bump.owner-daily-quota',
              label: app.translator.trans('huseyinfiliz-bump.admin.owner_daily_quota_label'),
              help: app.translator.trans('huseyinfiliz-bump.admin.owner_daily_quota_help'),
              placeholder: '0',
              min: -1,
            })}
          </div>

          <div className="Form-group">
            {buildSettingComponent({
              type: 'number',
              setting: 'huseyinfiliz-bump.owner-weekly-quota',
              label: app.translator.trans('huseyinfiliz-bump.admin.owner_weekly_quota_label'),
              help: app.translator.trans('huseyinfiliz-bump.admin.owner_weekly_quota_help'),
              placeholder: '0',
              min: -1,
            })}
          </div>
        </SettingsSection>

        <SettingsSection
          id="huseyinfiliz-bump-section-bypass"
          label={app.translator.trans('huseyinfiliz-bump.admin.settings.section_bypass')}
          icon="fas fa-user-shield"
        >
          <div className="Form-group">
            <label>{app.translator.trans('huseyinfiliz-bump.admin.moderator_groups_label')}</label>

            <div className="SelectGroups-container">
              <Button className="Button" type="button" icon="fas fa-users" onclick={this.openModeratorGroupsModal.bind(this)}>
                {app.translator.trans('huseyinfiliz-bump.admin.select_groups_modal.select_button')}
              </Button>
            </div>

            <div className="SelectGroups-selected">{this.renderGroupBadges(this.getModeratorGroups(), this.removeModeratorGroup.bind(this))}</div>

            <p className="helpText">{app.translator.trans('huseyinfiliz-bump.admin.moderator_groups_help')}</p>
          </div>
        </SettingsSection>

        <div className="Form-group Form-controls">
          {submitButton()}
          {resetButton()}
        </div>
      </Form>
    );
  }
}
