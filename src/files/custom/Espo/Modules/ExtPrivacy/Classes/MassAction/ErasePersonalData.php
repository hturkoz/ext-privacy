<?php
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

namespace Espo\Modules\ExtPrivacy\Classes\MassAction;

use Espo\Core\Acl;
use Espo\Core\Exceptions\BadRequest;
use Espo\Core\Exceptions\Forbidden;
use Espo\Core\MassAction\Data;
use Espo\Core\MassAction\MassAction;
use Espo\Core\MassAction\Params;
use Espo\Core\MassAction\QueryBuilder;
use Espo\Core\MassAction\Result;
use Espo\Core\ORM\Repository\Option\SaveOption;
use Espo\Core\Utils\Language;
use Espo\Core\Utils\Log;
use Espo\Core\Utils\Metadata;
use Espo\Entities\User;
use Espo\ORM\EntityManager;
use Espo\Tools\DataPrivacy\Erasor;
use Throwable;

class ErasePersonalData implements MassAction
{
    /** Role permission (massErasePermission) added by this extension. */
    private const PERMISSION_MASS_ERASE = 'massErase';

    public function __construct(
        private QueryBuilder $queryBuilder,
        private EntityManager $entityManager,
        private Erasor $erasor,
        private Acl $acl,
        private Metadata $metadata,
        private Language $language,
        private User $user,
        private Log $log
    ) {}

    /**
     * @throws Forbidden
     * @throws BadRequest
     */
    public function process(Params $params, Data $data): Result
    {
        $entityType = $params->getEntityType();

        if ($this->acl->getPermissionLevel(Acl\Permission::DATA_PRIVACY) === Acl\Table::LEVEL_NO) {
            throw new Forbidden('No Data Privacy permission.');
        }

        if ($this->acl->getPermissionLevel(self::PERMISSION_MASS_ERASE) === Acl\Table::LEVEL_NO) {
            throw new Forbidden('No Mass Erase permission.');
        }

        $rawFieldList = $data->getRaw()->fieldList ?? [];
        $fieldList = $this->filterFieldList($entityType, $rawFieldList);

        if ($fieldList === []) {
            throw new BadRequest('No personal data fields selected.');
        }

        $query = $this->queryBuilder->build($params);

        $collection = $this->entityManager
            ->getRDBRepository($entityType)
            ->clone($query)
            ->sth()
            ->find();

        $postText = $this->buildPostText($entityType, $fieldList);
        $isLogEnabled = $this->isLogEnabled($entityType);

        $ids = [];

        foreach ($collection as $entity) {
            if (!$this->acl->checkEntityEdit($entity)) {
                continue;
            }

            try {
                $this->erasor->erase($entityType, $entity->getId(), $fieldList);
            } catch (Throwable $e) {
                $this->log->warning(
                    "ExtPrivacy: erase failed for {$entityType} {$entity->getId()}: " . $e->getMessage()
                );

                continue;
            }

            $ids[] = $entity->getId();

            if ($isLogEnabled) {
                $this->writeStreamNote($entityType, $entity->getId(), $postText);
            }
        }

        return new Result(count($ids), $ids);
    }

    /**
     * Keeps only the fields flagged isPersonalData for this entity type.
     *
     * @param string[] $fieldList
     * @return string[]
     */
    private function filterFieldList(string $entityType, array $fieldList): array
    {
        $defs = $this->metadata->get(['entityDefs', $entityType, 'fields'], []);

        return array_values(array_filter(
            $fieldList,
            fn ($name) => !empty($defs[$name]['isPersonalData'])
        ));
    }

    /**
     * Logged by default; disabled only if explicitly set to false for the entity type.
     * A stream note is only useful when the stream is enabled for the entity type.
     */
    private function isLogEnabled(string $entityType): bool
    {
        if ($this->metadata->get(['scopes', $entityType, 'massEraseLog']) === false) {
            return false;
        }

        return (bool) $this->metadata->get(['scopes', $entityType, 'stream']);
    }

    /**
     * Field labels only, never values.
     *
     * @param string[] $fieldList
     */
    private function buildPostText(string $entityType, array $fieldList): string
    {
        $labels = array_map(
            fn ($name) => $this->language->translate($name, 'fields', $entityType),
            $fieldList
        );

        return str_replace(
            '{fields}',
            implode(', ', $labels),
            $this->language->translate('erasedPost', 'messages', 'ExtPrivacy')
        );
    }

    /**
     * Hooks are skipped on purpose: no notifications, no stream bump, no mentions.
     */
    private function writeStreamNote(string $entityType, string $id, string $postText): void
    {
        try {
            $this->entityManager->createEntity(
                'Note',
                [
                    'type' => 'Post',
                    'parentType' => $entityType,
                    'parentId' => $id,
                    'post' => $postText,
                    'isInternal' => false,
                    'createdAt' => gmdate('Y-m-d H:i:s'),
                    'createdById' => $this->user->getId(),
                ],
                [SaveOption::SKIP_HOOKS => true]
            );
        } catch (Throwable $e) {
            $this->log->warning(
                "ExtPrivacy: stream note failed for {$entityType} {$id}: " . $e->getMessage()
            );
        }
    }
}
