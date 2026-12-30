import FormModal, { type IFormModalAttrs } from 'flarum/common/components/FormModal';
import Group from 'flarum/common/models/Group';
import type Mithril from 'mithril';
interface SelectGroupsModalAttrs extends IFormModalAttrs {
    selectedGroupIds: string[];
    onsubmit: (selectedGroupIds: string[]) => void;
}
export default class SelectGroupsModal extends FormModal<SelectGroupsModalAttrs> {
    selectedGroupIds: Set<string>;
    oninit(vnode: Mithril.Vnode<SelectGroupsModalAttrs, this>): void;
    className(): string;
    title(): Mithril.Children;
    content(): Mithril.Children;
    groupItem(group: Group): Mithril.Children;
    onsubmit(e: SubmitEvent): void;
    getAvailableGroups(): Group[];
}
export {};
