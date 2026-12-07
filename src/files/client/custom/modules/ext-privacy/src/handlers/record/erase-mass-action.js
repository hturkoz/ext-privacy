/**
 * Hanefi Turkoz - ext-privacy - EspoCRM extension.
 *
 * Hanefi Turkoz - hanefi.turkoz@gmail.com
 * Copyright (C) 2026 - * Hanefi Turkoz
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * The interactive user interfaces in modified source and object code versions
 * of this program must display Appropriate Legal Notices, as required under
 * Section 5 of the GNU Affero General Public License version 3.
 */

import ActionHandler from 'action-handler';
import MassActionHelper from 'helpers/mass-action';

/**
 * Mass action "Erase personal data". Declared in clientDefs/Global.json.
 *
 * No @inject here (decorators are not transpiled for extension code):
 * everything comes from the list view.
 */
export default class EraseMassActionHandler extends ActionHandler {

    /**
     * Called by the list view on setup: removes the action when it does not apply.
     */
    initErasePersonalData() {
        const view = this.view;
        const acl = view.getAcl();

        if (
            !view.entityType ||
            !view.collection ||
            acl.getPermissionLevel('dataPrivacy') === 'no' ||
            acl.getPermissionLevel('massErase') === 'no' ||
            this.getFieldList().length === 0
        ) {
            view.removeMassAction('erasePersonalData');
        }
    }

    /**
     * @return {string[]} Personal data fields the user may edit.
     */
    getFieldList() {
        const entityType = this.view.entityType;
        const defs = this.view.getMetadata().get(['entityDefs', entityType, 'fields']) || {};

        return Object.keys(defs)
            .filter(name => defs[name].isPersonalData)
            .filter(name => this.view.getAcl().checkField(entityType, name, 'edit'));
    }

    /**
     * @param {{entityType: string, action: string, params: Record}} data
     */
    async actionErasePersonalData(data) {
        const view = this.view;

        const count = view.allResultIsChecked ?
            view.collection.total :
            (view.checkedList || []).length;

        const modal = await view.createView('massErase', 'ext-privacy:views/modals/mass-erase', {
            entityType: view.entityType,
            fieldList: this.getFieldList(),
            count: count,
        });

        view.listenToOnce(modal, 'erase', fieldList => this.process(data.params, fieldList));

        await modal.render();
    }

    /**
     * Same flow as the core mass actions: direct below the idle threshold,
     * queued (with progress dialog) above it.
     *
     * @param {Record} params
     * @param {string[]} fieldList
     */
    async process(params, fieldList) {
        const view = this.view;
        const action = 'erasePersonalData';

        const helper = new MassActionHelper(view);
        const idle = !!params.searchParams && helper.checkIsIdle(view.collection.total);

        const onDone = count => {
            Espo.Ui.success(
                view.translate('erased', 'messages', 'ExtPrivacy').replace('{count}', count.toString())
            );

            view.collection.fetch();
        };

        Espo.Ui.notifyWait();

        const result = await Espo.Ajax.postRequest('MassAction', {
            entityType: view.entityType,
            action: action,
            params: params,
            data: {fieldList: fieldList},
            idle: idle,
        });

        if (result.id) {
            const dialog = await helper.process(result.id, action);

            view.listenToOnce(dialog, 'close:success', r => onDone(r.count));

            return;
        }

        Espo.Ui.notify(false);

        onDone(result.count);
    }
}
