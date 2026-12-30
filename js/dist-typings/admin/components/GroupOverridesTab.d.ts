import type { SettingsComponentOptions } from 'flarum/admin/components/AdminPage';
import Component, { type ComponentAttrs } from 'flarum/common/Component';
import type Stream from 'flarum/common/utils/Stream';
import type Mithril from 'mithril';
import type { AbsorberGroupOverride, GlobalBumpSettings, ManualGroupOverride } from '../types';
interface GroupOverridesTabAttrs extends ComponentAttrs {
    buildSettingComponent: (options: SettingsComponentOptions) => Mithril.Children;
    submitButton: () => Mithril.Children;
    resetButton: () => Mithril.Children;
    setting: (key: string, fallback?: string) => Stream<string>;
    onDirty: () => void;
}
export default class GroupOverridesTab extends Component<GroupOverridesTabAttrs> {
    oninit(vnode: Mithril.Vnode<GroupOverridesTabAttrs, this>): void;
    autoCleanupInvalidOverrides(): void;
    view(): Mithril.Children;
    renderGroupCard(groupId: string, manualOverrides: Record<string, ManualGroupOverride>, absorberOverrides: Record<string, AbsorberGroupOverride>): Mithril.Children;
    renderSetting(label: string, customValue: number | undefined, globalValue: number, unit: string): Mithril.Children;
    getManualOverrides(): Record<string, ManualGroupOverride>;
    getAbsorberOverrides(): Record<string, AbsorberGroupOverride>;
    cleanupOverrides<T>(overrides: unknown): Record<string, T>;
    getConfiguredGroupIds(manualOverrides: Record<string, ManualGroupOverride>, absorberOverrides: Record<string, AbsorberGroupOverride>): string[];
    getGlobalSettings(): GlobalBumpSettings;
    showAddModal(): void;
    showEditModal(groupId: string): void;
    saveOverride(groupId: string, manualOverride: ManualGroupOverride, absorberOverride: AbsorberGroupOverride): void;
    removeOverride(groupId: string): Promise<void>;
}
export {};
