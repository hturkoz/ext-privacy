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

/**
 * Adds permissions to the permissions panel of the Role detail layout,
 * if they are not already there. Fills a free cell of the last row first,
 * then adds new rows of three cells.
 *
 * The panel is named "permissions" in recent cores, but it has no name in
 * 10.x: in that case it is recognized by its "*Permission" cells.
 *
 * @param {Record[]} layout
 * @param {string[]} permissionList
 */
export default function addRolePermissions(layout, permissionList) {
    const isPermissionCell = cell =>
        cell && typeof cell.name === 'string' && cell.name.endsWith('Permission');

    const items = layout || [];

    const panel = items.find(it => it.name === 'permissions') ||
        items.find(it => (it.rows || []).some(row => row.some(isPermissionCell)));

    if (!panel) {
        return;
    }

    panel.rows = panel.rows || [];

    const present = new Set();

    panel.rows.forEach(row => {
        row.forEach(cell => {
            if (cell && cell.name) {
                present.add(cell.name);
            }
        });
    });

    permissionList
        .filter(name => !present.has(name))
        .forEach(name => {
            const lastRow = panel.rows[panel.rows.length - 1];
            const freeIndex = lastRow ? lastRow.indexOf(false) : -1;

            if (freeIndex !== -1) {
                lastRow[freeIndex] = {name: name};

                return;
            }

            panel.rows.push([{name: name}, false, false]);
        });
}
