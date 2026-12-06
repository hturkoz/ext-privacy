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

import ModalView from 'views/modal';

/**
 * Field selection + recap + confirmation for the mass erase of personal data.
 * Does not call the server: triggers 'erase' with the selected field list.
 *
 * Options: entityType, fieldList, count.
 */
export default class MassEraseModalView extends ModalView {

    templateContent = `
        <p class="text-danger">
            {{translate 'irreversible' category='messages' scope='ExtPrivacy'}}
        </p>
        <div class="field-list margin-bottom">
            {{#each fieldDataList}}
                <div class="checkbox">
                    <label>
                        <input type="checkbox" data-name="{{name}}" checked>
                        {{label}}
                    </label>
                </div>
            {{/each}}
        </div>
        <div class="recap well" data-role="recap"></div>
    `

    events = {
        'change input[type="checkbox"]': function () {
            this.updateRecap();
        },
    }

    setup() {
        this.entityType = this.options.entityType;
        this.fieldList = this.options.fieldList || [];
        this.count = this.options.count;

        this.headerText = this.translate('erasePersonalData', 'massActions', 'Global');

        this.buttonList = [
            {
                name: 'erase',
                text: this.translate('Erase', 'labels', 'ExtPrivacy'),
                style: 'danger',
                onClick: () => this.actionErase(),
            },
            {
                name: 'cancel',
                text: this.translate('Cancel', 'labels', 'ExtPrivacy'),
            },
        ];
    }

    data() {
        return {
            fieldDataList: this.fieldList.map(name => ({
                name: name,
                label: this.translate(name, 'fields', this.entityType),
            })),
        };
    }

    afterRender() {
        this.updateRecap();
    }

    /**
     * @return {string[]}
     */
    getSelectedFieldList() {
        return this.$el
            .find('input[type="checkbox"]:checked')
            .toArray()
            .map(el => el.getAttribute('data-name'));
    }

    updateRecap() {
        const selected = this.getSelectedFieldList();
        const $recap = this.$el.find('[data-role="recap"]');

        if (!selected.length) {
            $recap.text(this.translate('NoField', 'labels', 'ExtPrivacy'));
            this.disableButton('erase');

            return;
        }

        this.enableButton('erase');

        const count = typeof this.count === 'number' && this.count >= 0 ? this.count : '?';

        const labels = selected.map(name => this.translate(name, 'fields', this.entityType));

        $recap.text(
            this.translate('Recap', 'labels', 'ExtPrivacy')
                .replace('{count}', count)
                .replace('{fields}', labels.join(', '))
        );
    }

    actionErase() {
        const fieldList = this.getSelectedFieldList();

        if (!fieldList.length) {
            return;
        }

        this.confirm({
            message: this.translate('confirmErase', 'messages', 'ExtPrivacy'),
            confirmText: this.translate('Erase', 'labels', 'ExtPrivacy'),
        }, () => {
            this.trigger('erase', fieldList);
            this.close();
        });
    }
}
