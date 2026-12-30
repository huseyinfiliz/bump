import type { SettingsComponentOptions } from 'flarum/admin/components/AdminPage';
import Component, { type ComponentAttrs } from 'flarum/common/Component';
import Group from 'flarum/common/models/Group';
import type Stream from 'flarum/common/utils/Stream';
import type Mithril from 'mithril';
interface AbsorberTabAttrs extends ComponentAttrs {
    buildSettingComponent: (options: SettingsComponentOptions) => Mithril.Children;
    submitButton: () => Mithril.Children;
    resetButton: () => Mithril.Children;
    setting: (key: string, fallback?: string) => Stream<string>;
}
export default class AbsorberTab extends Component<AbsorberTabAttrs> {
    getAbsorberBypassGroups(): Group[];
    openAbsorberBypassGroupsModal(): void;
    removeAbsorberBypassGroup(groupId: string): void;
    renderGroupBadges(groups: Group[], removeCallback: (groupId: string) => void): Mithril.Children;
    view(): Mithril.Children;
}
export {};
