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
import type { AbsorberGroupOverride, GlobalBumpSettings, ManualGroupOverride } from '../types';
import GroupOverrideModal from './GroupOverrideModal';

interface GroupOverridesTabAttrs extends ComponentAttrs {
  buildSettingComponent: (options: SettingsComponentOptions) => Mithril.Children;
  submitButton: () => Mithril.Children;
  resetButton: () => Mithril.Children;
  setting: (key: string, fallback?: string) => Stream<string>;
  onDirty: () => void;
}

export default class GroupOverridesTab extends Component<GroupOverridesTabAttrs> {
  oninit(vnode: Mithril.Vnode<GroupOverridesTabAttrs, this>): void {
    super.oninit(vnode);

    // Auto-cleanup invalid group IDs on load
    this.autoCleanupInvalidOverrides();
  }

  autoCleanupInvalidOverrides(): void {
    const manualOverrides = this.getManualOverrides();
    const absorberOverrides = this.getAbsorberOverrides();

    const manualJson = this.attrs.setting('huseyinfiliz-bump.group-overrides-manual')() || '{}';
    const absorberJson = this.attrs.setting('huseyinfiliz-bump.group-overrides-absorber')() || '{}';

    let originalManual: Record<string, unknown> = {};
    let originalAbsorber: Record<string, unknown> = {};

    try {
      const parsed: unknown = JSON.parse(manualJson);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        originalManual = parsed as Record<string, unknown>;
      }
    } catch {
      // Handled by cleanup
    }

    try {
      const parsed: unknown = JSON.parse(absorberJson);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        originalAbsorber = parsed as Record<string, unknown>;
      }
    } catch {
      // Handled by cleanup
    }

    const manualChanged = Object.keys(originalManual).length !== Object.keys(manualOverrides).length;
    const absorberChanged = Object.keys(originalAbsorber).length !== Object.keys(absorberOverrides).length;

    if (manualChanged || absorberChanged) {
      this.attrs.setting('huseyinfiliz-bump.group-overrides-manual')(JSON.stringify(manualOverrides));
      this.attrs.setting('huseyinfiliz-bump.group-overrides-absorber')(JSON.stringify(absorberOverrides));

      this.attrs.onDirty();
    }
  }

  view(): Mithril.Children {
    const { submitButton, resetButton } = this.attrs;

    const manualOverrides = this.getManualOverrides();
    const absorberOverrides = this.getAbsorberOverrides();
    const groupIds = this.getConfiguredGroupIds(manualOverrides, absorberOverrides);

    return (
      <Form className="AdminPage-settingsForm AdminPage-settingsForm--sectioned">
        <SettingsSection
          id="huseyinfiliz-bump-section-group-overrides"
          label={app.translator.trans('huseyinfiliz-bump.admin.tabs.group_overrides')}
          description={app.translator.trans('huseyinfiliz-bump.admin.group_overrides.description')}
          icon="fas fa-users-cog"
        >
          <div className="GroupOverrides-intro" role="note">
            <Icon name="fas fa-info-circle" className="GroupOverrides-introIcon" />
            <div className="GroupOverrides-introBody">
              <p className="helpText">{app.translator.trans('huseyinfiliz-bump.admin.group_overrides.help')}</p>
            </div>
          </div>

          <div className="GroupOverrides-actions">
            <Button className="Button Button--primary" type="button" icon="fas fa-plus" onclick={() => this.showAddModal()}>
              {app.translator.trans('huseyinfiliz-bump.admin.group_overrides.add_override')}
            </Button>
          </div>

          {groupIds.length > 0 ? (
            <div className="GroupOverrides-list">{groupIds.map((groupId) => this.renderGroupCard(groupId, manualOverrides, absorberOverrides))}</div>
          ) : (
            <div className="BumpSettings-emptyState">
              <Icon name="fas fa-users-cog" className="BumpSettings-emptyStateIcon" />
              <div className="BumpSettings-emptyStateBody">
                <strong>{app.translator.trans('huseyinfiliz-bump.admin.group_overrides.no_overrides')}</strong>
                <p className="helpText">{app.translator.trans('huseyinfiliz-bump.admin.group_overrides.get_started')}</p>
              </div>
            </div>
          )}
        </SettingsSection>

        <div className="Form-group Form-controls">
          {submitButton()}
          {resetButton()}
        </div>
      </Form>
    );
  }

  renderGroupCard(
    groupId: string,
    manualOverrides: Record<string, ManualGroupOverride>,
    absorberOverrides: Record<string, AbsorberGroupOverride>
  ): Mithril.Children {
    const group = app.store.getById<Group>('groups', groupId);
    const groupName = group ? group.namePlural() : `Group ${groupId}`;
    const manualOverride: ManualGroupOverride = manualOverrides[groupId] || {};
    const absorberOverride: AbsorberGroupOverride = absorberOverrides[groupId] || {};

    const globalSettings = this.getGlobalSettings();

    return (
      <div className="GroupOverrideCard" key={groupId}>
        <div className="GroupOverrideCard-header">
          <div className="GroupOverrideCard-title">
            <Icon name="fas fa-users" />
            <strong>{groupName}</strong>
          </div>
          <div className="GroupOverrideCard-actions">
            <Button className="Button Button--text" type="button" icon="fas fa-edit" onclick={() => this.showEditModal(groupId)}>
              {app.translator.trans('huseyinfiliz-bump.admin.group_overrides.edit')}
            </Button>
            <Button className="Button Button--text Button--danger" type="button" icon="fas fa-trash" onclick={() => this.removeOverride(groupId)}>
              {app.translator.trans('huseyinfiliz-bump.admin.group_overrides.remove')}
            </Button>
          </div>
        </div>

        <div className="GroupOverrideCard-content">
          <div className="GroupOverrideCard-section">
            <h4>
              <Icon name="fas fa-hand-pointer" />
              {app.translator.trans('huseyinfiliz-bump.admin.tabs.bump')}
            </h4>
            <div className="GroupOverrideCard-settings">
              {this.renderSetting(
                String(app.translator.trans('huseyinfiliz-bump.admin.manual_cooldown_label')),
                manualOverride.cooldown,
                globalSettings.cooldown,
                'hours'
              )}
              {this.renderSetting(
                String(app.translator.trans('huseyinfiliz-bump.admin.owner_daily_quota_label')),
                manualOverride.daily,
                globalSettings.daily,
                'bumps'
              )}
              {this.renderSetting(
                String(app.translator.trans('huseyinfiliz-bump.admin.owner_weekly_quota_label')),
                manualOverride.weekly,
                globalSettings.weekly,
                'bumps'
              )}
            </div>
          </div>

          <div className="GroupOverrideCard-section">
            <h4>
              <Icon name="fas fa-hourglass-half" />
              {app.translator.trans('huseyinfiliz-bump.admin.tabs.absorber')}
            </h4>
            <div className="GroupOverrideCard-settings">
              {this.renderSetting(
                String(app.translator.trans('huseyinfiliz-bump.admin.threshold_hours_label')),
                absorberOverride.threshold,
                globalSettings.threshold,
                'hours'
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  renderSetting(label: string, customValue: number | undefined, globalValue: number, unit: string): Mithril.Children {
    const isCustom = customValue !== undefined;
    const displayValue = isCustom ? customValue : globalValue;
    const isUnlimited = displayValue === 0;

    return (
      <div className="GroupOverrideSetting">
        <span className="GroupOverrideSetting-label">{label}:</span>
        <span className={'GroupOverrideSetting-value' + (isCustom ? ' GroupOverrideSetting-value--custom' : '')}>
          {isUnlimited ? app.translator.trans('huseyinfiliz-bump.admin.group_overrides.unlimited') : `${displayValue} ${unit}`}
          {!isCustom && (
            <span className="GroupOverrideSetting-badge">{app.translator.trans('huseyinfiliz-bump.admin.group_overrides.using_global')}</span>
          )}
        </span>
      </div>
    );
  }

  getManualOverrides(): Record<string, ManualGroupOverride> {
    try {
      const manualJson = this.attrs.setting('huseyinfiliz-bump.group-overrides-manual')() || '{}';
      const parsed: unknown = JSON.parse(manualJson);

      return this.cleanupOverrides<ManualGroupOverride>(parsed);
    } catch (e) {
      console.error('Failed to parse manual overrides:', e);
      return {};
    }
  }

  getAbsorberOverrides(): Record<string, AbsorberGroupOverride> {
    try {
      const absorberJson = this.attrs.setting('huseyinfiliz-bump.group-overrides-absorber')() || '{}';
      const parsed: unknown = JSON.parse(absorberJson);

      return this.cleanupOverrides<AbsorberGroupOverride>(parsed);
    } catch (e) {
      console.error('Failed to parse absorber overrides:', e);
      return {};
    }
  }

  cleanupOverrides<T>(overrides: unknown): Record<string, T> {
    const cleaned: Record<string, T> = {};

    if (!overrides || typeof overrides !== 'object' || Array.isArray(overrides)) {
      return cleaned;
    }

    const record = overrides as Record<string, T>;

    Object.keys(record).forEach((key) => {
      // Only keep valid numeric group IDs
      const num = parseInt(key, 10);
      if (!isNaN(num) && String(num) === key) {
        cleaned[key] = record[key];
      }
    });

    return cleaned;
  }

  getConfiguredGroupIds(manualOverrides: Record<string, ManualGroupOverride>, absorberOverrides: Record<string, AbsorberGroupOverride>): string[] {
    const manualIds = Object.keys(manualOverrides);
    const absorberIds = Object.keys(absorberOverrides);

    const allIds = Array.from(new Set([...manualIds, ...absorberIds]));

    const validIds = allIds.filter((id) => {
      const num = parseInt(id, 10);
      return !isNaN(num) && String(num) === id;
    });

    return validIds.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
  }

  getGlobalSettings(): GlobalBumpSettings {
    return {
      cooldown: parseInt(app.data.settings['huseyinfiliz-bump.manual-cooldown-hours'] || '0', 10),
      daily: parseInt(app.data.settings['huseyinfiliz-bump.owner-daily-quota'] || '0', 10),
      weekly: parseInt(app.data.settings['huseyinfiliz-bump.owner-weekly-quota'] || '0', 10),
      threshold: parseInt(app.data.settings['huseyinfiliz-bump.threshold-hours'] || '0', 10),
    };
  }

  showAddModal(): void {
    const manualOverrides = this.getManualOverrides();
    const absorberOverrides = this.getAbsorberOverrides();

    app.modal.show(GroupOverrideModal, {
      globalSettings: this.getGlobalSettings(),
      existingGroupIds: this.getConfiguredGroupIds(manualOverrides, absorberOverrides),
      onsubmit: (groupId: string, manualOverride: ManualGroupOverride, absorberOverride: AbsorberGroupOverride) => {
        this.saveOverride(groupId, manualOverride, absorberOverride);
      },
    });
  }

  showEditModal(groupId: string): void {
    const manualOverrides = this.getManualOverrides();
    const absorberOverrides = this.getAbsorberOverrides();

    app.modal.show(GroupOverrideModal, {
      groupId,
      manualOverride: manualOverrides[groupId],
      absorberOverride: absorberOverrides[groupId],
      globalSettings: this.getGlobalSettings(),
      existingGroupIds: this.getConfiguredGroupIds(manualOverrides, absorberOverrides),
      onsubmit: (gId: string, manualOverride: ManualGroupOverride, absorberOverride: AbsorberGroupOverride) => {
        this.saveOverride(gId, manualOverride, absorberOverride);
      },
    });
  }

  saveOverride(groupId: string, manualOverride: ManualGroupOverride, absorberOverride: AbsorberGroupOverride): void {
    const manualOverrides = this.getManualOverrides();
    const absorberOverrides = this.getAbsorberOverrides();

    if (Object.keys(manualOverride).length > 0) {
      manualOverrides[groupId] = manualOverride;
    } else {
      delete manualOverrides[groupId];
    }

    if (Object.keys(absorberOverride).length > 0) {
      absorberOverrides[groupId] = absorberOverride;
    } else {
      delete absorberOverrides[groupId];
    }

    this.attrs.setting('huseyinfiliz-bump.group-overrides-manual')(JSON.stringify(manualOverrides));
    this.attrs.setting('huseyinfiliz-bump.group-overrides-absorber')(JSON.stringify(absorberOverrides));

    this.attrs.onDirty();

    m.redraw();
  }

  async removeOverride(groupId: string): Promise<void> {
    if (
      !(await app.confirm({
        message: app.translator.trans('huseyinfiliz-bump.admin.group_overrides.confirm_remove'),
        confirmText: app.translator.trans('huseyinfiliz-bump.admin.group_overrides.remove'),
        danger: true,
      }))
    ) {
      return;
    }

    const manualOverrides = this.getManualOverrides();
    const absorberOverrides = this.getAbsorberOverrides();

    delete manualOverrides[groupId];
    delete absorberOverrides[groupId];

    this.attrs.setting('huseyinfiliz-bump.group-overrides-manual')(JSON.stringify(manualOverrides));
    this.attrs.setting('huseyinfiliz-bump.group-overrides-absorber')(JSON.stringify(absorberOverrides));

    this.attrs.onDirty();

    m.redraw();
  }
}
