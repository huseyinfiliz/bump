import ExtensionPage, { type ExtensionPageAttrs } from 'flarum/admin/components/ExtensionPage';
import type { TabItem } from 'flarum/common/components/Tabs';
import type ItemList from 'flarum/common/utils/ItemList';
import type Mithril from 'mithril';
import type { BumpStats, RecentBump } from './types';
export default class BumpSettingsPage extends ExtensionPage {
    loading: boolean;
    stats: BumpStats | null;
    recentBumps: RecentBump[];
    groupOverridesDirty: boolean;
    oninit(vnode: Mithril.Vnode<ExtensionPageAttrs, this>): void;
    isChanged(): number;
    onsaved(): void;
    sections(vnode: Mithril.VnodeDOM<ExtensionPageAttrs, this>): ItemList<Mithril.Children>;
    unsavedTabs(): Set<string>;
    pageTabItems(): ItemList<TabItem>;
    pageTabContent(tab: string, vnode: Mithril.VnodeDOM<ExtensionPageAttrs, this>): Mithril.Children;
    resetBumpSettingsButton(): Mithril.Children;
    loadStats(): void;
}
