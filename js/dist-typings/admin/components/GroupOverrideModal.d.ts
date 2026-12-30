import FormModal, { type IFormModalAttrs } from 'flarum/common/components/FormModal';
import Group from 'flarum/common/models/Group';
import type Mithril from 'mithril';
import type { AbsorberGroupOverride, GlobalBumpSettings, ManualGroupOverride } from '../types';
interface GroupOverrideModalAttrs extends IFormModalAttrs {
    groupId?: string;
    manualOverride?: ManualGroupOverride;
    absorberOverride?: AbsorberGroupOverride;
    globalSettings: GlobalBumpSettings;
    existingGroupIds: string[];
    onsubmit: (groupId: string, manualOverride: ManualGroupOverride, absorberOverride: AbsorberGroupOverride) => void;
}
export default class GroupOverrideModal extends FormModal<GroupOverrideModalAttrs> {
    selectedGroupId: string;
    cooldownMode: 'global' | 'custom';
    cooldownValue: string;
    dailyMode: 'global' | 'custom';
    dailyValue: string;
    weeklyMode: 'global' | 'custom';
    weeklyValue: string;
    thresholdMode: 'global' | 'custom';
    thresholdValue: string;
    oninit(vnode: Mithril.Vnode<GroupOverrideModalAttrs, this>): void;
    className(): string;
    title(): Mithril.Children;
    content(): Mithril.Children;
    onsubmit(e: SubmitEvent): void;
    getAvailableGroups(): Group[];
    getGroupName(groupId: string): string;
}
export {};
