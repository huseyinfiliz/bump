import Component, { type ComponentAttrs } from 'flarum/common/Component';
import type Mithril from 'mithril';
import type { BumpStats, RecentBump } from '../types';
interface RecentBumpsTabAttrs extends ComponentAttrs {
    stats: BumpStats | null;
    recentBumps: RecentBump[];
    loading: boolean;
}
export default class RecentBumpsTab extends Component<RecentBumpsTabAttrs> {
    view(): Mithril.Children;
    bumpCard(bump: RecentBump): Mithril.Children;
}
export {};
