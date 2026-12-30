import app from 'flarum/admin/app';
import type { SettingsComponentOptions } from 'flarum/admin/components/AdminPage';
import ExtensionPage, { type ExtensionPageAttrs } from 'flarum/admin/components/ExtensionPage';
import type { TabItem } from 'flarum/common/components/Tabs';
import extractText from 'flarum/common/utils/extractText';
import type ItemList from 'flarum/common/utils/ItemList';
import type Mithril from 'mithril';
import AbsorberTab from './components/AbsorberTab';
import BumpTab from './components/BumpTab';
import GroupOverridesTab from './components/GroupOverridesTab';
import RecentBumpsTab from './components/RecentBumpsTab';
import StatsCards from './components/StatsCards';
import type { BumpStats, BumpStatsResponse, RecentBump } from './types';

const SETTING_TAB_MAP: Record<string, string> = {
  'huseyinfiliz-bump.enable-manual-bump': 'bump',
  'huseyinfiliz-bump.manual-bump-tags': 'bump',
  'huseyinfiliz-bump.manual-cooldown-hours': 'bump',
  'huseyinfiliz-bump.owner-daily-quota': 'bump',
  'huseyinfiliz-bump.owner-weekly-quota': 'bump',
  'huseyinfiliz-bump.moderator-groups': 'bump',
  'huseyinfiliz-bump.enable-absorber': 'absorber',
  'huseyinfiliz-bump.threshold-hours': 'absorber',
  'huseyinfiliz-bump.absorber-tags': 'absorber',
  'huseyinfiliz-bump.absorber-bypass-groups': 'absorber',
  'huseyinfiliz-bump.group-overrides-manual': 'groups',
  'huseyinfiliz-bump.group-overrides-absorber': 'groups',
};

export default class BumpSettingsPage extends ExtensionPage {
  loading: boolean = false;
  stats: BumpStats | null = null;
  recentBumps: RecentBump[] = [];
  groupOverridesDirty: boolean = false;

  oninit(vnode: Mithril.Vnode<ExtensionPageAttrs, this>): void {
    super.oninit(vnode);

    // Register settings with ExtensionPage's built-in system using safe fallback values
    this.setting('huseyinfiliz-bump.enable-absorber', '0');
    this.setting('huseyinfiliz-bump.threshold-hours', '72');
    this.setting('huseyinfiliz-bump.absorber-tags', '[]');
    this.setting('huseyinfiliz-bump.absorber-bypass-groups', '[]');
    this.setting('huseyinfiliz-bump.enable-manual-bump', '0');
    this.setting('huseyinfiliz-bump.manual-bump-tags', '[]');
    this.setting('huseyinfiliz-bump.manual-cooldown-hours', '72');
    this.setting('huseyinfiliz-bump.moderator-groups', '[]');
    this.setting('huseyinfiliz-bump.owner-daily-quota', '0');
    this.setting('huseyinfiliz-bump.owner-weekly-quota', '0');

    // Register group overrides settings
    this.setting('huseyinfiliz-bump.group-overrides-manual', '{}');
    this.setting('huseyinfiliz-bump.group-overrides-absorber', '{}');

    this.loadStats();
  }

  isChanged(): number {
    return super.isChanged() || (this.groupOverridesDirty ? 1 : 0);
  }

  onsaved(): void {
    super.onsaved();
    this.groupOverridesDirty = false;

    // Clear bump settings cache on backend
    app.request({
      method: 'POST',
      url: app.forum.attribute<string>('apiUrl') + '/bump/clear-cache',
    });
  }

  sections(vnode: Mithril.VnodeDOM<ExtensionPageAttrs, this>): ItemList<Mithril.Children> {
    const items = super.sections(vnode);

    items.add(
      'stats',
      <div className="BumpPage-statsBar">
        <div className="container">
          <StatsCards stats={this.stats} />
        </div>
      </div>,
      10
    );

    return items;
  }

  unsavedTabs(): Set<string> {
    const result = super.unsavedTabs();
    const dirtyKeys = Object.keys(this.dirty()).filter(
      (key) => app.data.settings[key] !== undefined || this.settings[key]?.() !== this.initialValues.get(key)
    );

    for (const key of dirtyKeys) {
      const tab = SETTING_TAB_MAP[key];
      if (tab) {
        result.add(tab);
      }
    }

    if (this.groupOverridesDirty) {
      result.add('groups');
    }

    return result;
  }

  pageTabItems(): ItemList<TabItem> {
    const items = super.pageTabItems();
    const unsavedTabs = this.unsavedTabs();
    const unsavedLabel = extractText(app.translator.trans('core.admin.extension.unsaved_changes'));

    items.add(
      'bump',
      {
        id: 'bump',
        label: app.translator.trans('huseyinfiliz-bump.admin.tabs.bump'),
        icon: 'fas fa-hand-pointer',
        indicator: unsavedTabs.has('bump'),
        indicatorLabel: unsavedTabs.has('bump') ? unsavedLabel : undefined,
      },
      100
    );
    items.add(
      'absorber',
      {
        id: 'absorber',
        label: app.translator.trans('huseyinfiliz-bump.admin.tabs.absorber'),
        icon: 'fas fa-hourglass-half',
        indicator: unsavedTabs.has('absorber'),
        indicatorLabel: unsavedTabs.has('absorber') ? unsavedLabel : undefined,
      },
      90
    );
    items.add(
      'groups',
      {
        id: 'groups',
        label: app.translator.trans('huseyinfiliz-bump.admin.tabs.group_overrides'),
        icon: 'fas fa-users-cog',
        indicator: unsavedTabs.has('groups'),
        indicatorLabel: unsavedTabs.has('groups') ? unsavedLabel : undefined,
      },
      80
    );
    items.add(
      'recent',
      {
        id: 'recent',
        label: app.translator.trans('huseyinfiliz-bump.admin.tabs.recent_bumps'),
        icon: 'fas fa-history',
        badge: this.recentBumps.length > 0 ? this.recentBumps.length : undefined,
      },
      70
    );

    return items;
  }

  pageTabContent(tab: string, vnode: Mithril.VnodeDOM<ExtensionPageAttrs, this>): Mithril.Children {
    let content: Mithril.Children;

    const buildSettingComponent = (options: SettingsComponentOptions) => this.buildSettingComponent(options);
    const submitButton = () => this.submitButton();
    const resetButton = () => this.resetBumpSettingsButton();
    const setting = (key: string, fallback?: string) => this.setting(key, fallback);

    switch (tab) {
      case 'bump':
        content = <BumpTab buildSettingComponent={buildSettingComponent} submitButton={submitButton} resetButton={resetButton} setting={setting} />;
        break;
      case 'absorber':
        content = (
          <AbsorberTab buildSettingComponent={buildSettingComponent} submitButton={submitButton} resetButton={resetButton} setting={setting} />
        );
        break;
      case 'groups':
        content = (
          <GroupOverridesTab
            buildSettingComponent={buildSettingComponent}
            submitButton={submitButton}
            resetButton={resetButton}
            setting={setting}
            onDirty={() => {
              this.groupOverridesDirty = true;
              m.redraw();
            }}
          />
        );
        break;
      case 'recent':
        content = <RecentBumpsTab recentBumps={this.recentBumps} loading={this.loading} />;
        break;
      default:
        return super.pageTabContent(tab, vnode);
    }

    return <div className="ExtensionPage-settings BumpSettings">{content}</div>;
  }

  resetBumpSettingsButton(): Mithril.Children {
    const items = [
      { key: 'huseyinfiliz-bump.enable-manual-bump', label: app.translator.trans('huseyinfiliz-bump.admin.enable_manual_label') },
      { key: 'huseyinfiliz-bump.manual-bump-tags', label: app.translator.trans('huseyinfiliz-bump.admin.manual_bump_tags_label') },
      { key: 'huseyinfiliz-bump.manual-cooldown-hours', label: app.translator.trans('huseyinfiliz-bump.admin.manual_cooldown_label') },
      { key: 'huseyinfiliz-bump.owner-daily-quota', label: app.translator.trans('huseyinfiliz-bump.admin.owner_daily_quota_label') },
      { key: 'huseyinfiliz-bump.owner-weekly-quota', label: app.translator.trans('huseyinfiliz-bump.admin.owner_weekly_quota_label') },
      { key: 'huseyinfiliz-bump.moderator-groups', label: app.translator.trans('huseyinfiliz-bump.admin.moderator_groups_label') },
      { key: 'huseyinfiliz-bump.enable-absorber', label: app.translator.trans('huseyinfiliz-bump.admin.enable_absorber_label') },
      { key: 'huseyinfiliz-bump.threshold-hours', label: app.translator.trans('huseyinfiliz-bump.admin.threshold_hours_label') },
      { key: 'huseyinfiliz-bump.absorber-tags', label: app.translator.trans('huseyinfiliz-bump.admin.absorber_tags_label') },
      { key: 'huseyinfiliz-bump.absorber-bypass-groups', label: app.translator.trans('huseyinfiliz-bump.admin.absorber_bypass_groups_label') },
      {
        key: 'huseyinfiliz-bump.group-overrides-manual',
        label: app.translator.trans('huseyinfiliz-bump.admin.group_override_modal.manual_section'),
      },
      {
        key: 'huseyinfiliz-bump.group-overrides-absorber',
        label: app.translator.trans('huseyinfiliz-bump.admin.group_override_modal.absorber_section'),
      },
    ];
    const title = extractText(
      app.translator.trans('core.admin.extension.reset_settings.title_extension', {
        extensionTitle: this.extension.extra['flarum-extension'].title,
      })
    );

    return this.resetButton(items, title, this.extension.id);
  }

  loadStats(): void {
    this.loading = true;
    m.redraw();

    app
      .request<BumpStatsResponse>({
        method: 'GET',
        url: app.forum.attribute<string>('apiUrl') + '/bump/stats',
      })
      .then((response) => {
        this.stats = {
          totalBumps: response.totalBumps || 0,
          todayBumps: response.todayBumps || 0,
          weekBumps: response.weekBumps || 0,
          absorberActive: response.absorberActive || false,
          lastBumpDate: response.lastBumpDate || null,
        };

        this.recentBumps = response.recentBumps || [];
        this.loading = false;
        m.redraw();
      })
      .catch(() => {
        // Failed to load stats, use defaults
        this.stats = {
          totalBumps: 0,
          todayBumps: 0,
          weekBumps: 0,
          absorberActive: false,
          lastBumpDate: null,
        };
        this.recentBumps = [];
        this.loading = false;
        m.redraw();
      });
  }
}
