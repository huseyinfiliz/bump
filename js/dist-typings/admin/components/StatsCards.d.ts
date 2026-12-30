import Component, { type ComponentAttrs } from 'flarum/common/Component';
import type Mithril from 'mithril';
import type { BumpStats } from '../types';
interface StatsCardsAttrs extends ComponentAttrs {
    stats: BumpStats | null;
}
interface StatCardData {
    icon: string;
    value: Mithril.Children;
    label: Mithril.Children;
    type: 'total' | 'today' | 'week' | 'last';
    noNumber?: boolean;
}
export default class StatsCards extends Component<StatsCardsAttrs> {
    view(): Mithril.Children;
    card(data: StatCardData): Mithril.Children;
}
export {};
