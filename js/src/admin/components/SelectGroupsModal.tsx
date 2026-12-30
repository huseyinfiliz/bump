import app from 'flarum/admin/app';
import Button from 'flarum/common/components/Button';
import Form from 'flarum/common/components/Form';
import FormModal, { type IFormModalAttrs } from 'flarum/common/components/FormModal';
import Icon from 'flarum/common/components/Icon';
import Group from 'flarum/common/models/Group';
import type Mithril from 'mithril';

interface SelectGroupsModalAttrs extends IFormModalAttrs {
  selectedGroupIds: string[];
  onsubmit: (selectedGroupIds: string[]) => void;
}

export default class SelectGroupsModal extends FormModal<SelectGroupsModalAttrs> {
  selectedGroupIds: Set<string> = new Set();

  oninit(vnode: Mithril.Vnode<SelectGroupsModalAttrs, this>) {
    super.oninit(vnode);

    // Initialize with currently selected groups
    this.selectedGroupIds = new Set(this.attrs.selectedGroupIds || []);
  }

  className(): string {
    return 'SelectGroupsModal Modal--small';
  }

  title(): Mithril.Children {
    return app.translator.trans('huseyinfiliz-bump.admin.select_groups_modal.title');
  }

  content(): Mithril.Children {
    const groups = this.getAvailableGroups();

    return (
      <div className="Modal-body">
        <Form>
          <div className="SelectGroups-list">
            {groups.length === 0 ? (
              <p className="SelectGroups-empty">{app.translator.trans('huseyinfiliz-bump.admin.select_groups_modal.no_groups')}</p>
            ) : (
              groups.map((group) => this.groupItem(group))
            )}
          </div>

          <div className="Form-group Form-controls">
            <Button className="Button Button--primary" type="submit">
              {app.translator.trans('huseyinfiliz-bump.admin.select_groups_modal.save')}
            </Button>
            <Button className="Button" type="button" onclick={() => this.hide()}>
              {app.translator.trans('huseyinfiliz-bump.admin.select_groups_modal.cancel')}
            </Button>
          </div>
        </Form>
      </div>
    );
  }

  groupItem(group: Group): Mithril.Children {
    const groupId = String(group.id());
    const isSelected = this.selectedGroupIds.has(groupId);
    const icon = group.icon();
    const color = group.color();

    return (
      <label className={'SelectGroups-item' + (isSelected ? ' is-selected' : '')} key={groupId}>
        <input
          type="checkbox"
          checked={isSelected}
          onchange={(e: Event) => {
            if ((e.target as HTMLInputElement).checked) {
              this.selectedGroupIds.add(groupId);
            } else {
              this.selectedGroupIds.delete(groupId);
            }
            m.redraw();
          }}
        />
        <span className="SelectGroups-item-label">
          {icon && (
            <span className="SelectGroups-item-icon" style={{ color: color || undefined }}>
              <Icon name={icon} />
            </span>
          )}
          <span className="SelectGroups-item-name">{group.namePlural()}</span>
          {group.isHidden() && (
            <span className="Badge Badge--size-small SelectGroups-item-hidden">{app.translator.trans('core.admin.groups.hidden')}</span>
          )}
        </span>
        {isSelected && (
          <span className="SelectGroups-item-check">
            <Icon name="fas fa-check" />
          </span>
        )}
      </label>
    );
  }

  onsubmit(e: SubmitEvent): void {
    e.preventDefault();

    this.attrs.onsubmit(Array.from(this.selectedGroupIds));
    this.hide();
  }

  getAvailableGroups(): Group[] {
    const allGroups = app.store.all<Group>('groups');

    // Exclude Guest group (id: 2) and sort by name
    return allGroups
      .filter((group) => String(group.id()) !== '2')
      .sort((a, b) => a.namePlural().toLowerCase().localeCompare(b.namePlural().toLowerCase()));
  }
}
