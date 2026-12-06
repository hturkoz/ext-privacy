<?php

namespace Espo\Modules\ExtPrivacy\Hooks\Note;

use Espo\Core\Hook\Hook\BeforeSave;
use Espo\Core\Utils\FieldUtil;
use Espo\Core\Utils\Metadata;
use Espo\Entities\Note;
use Espo\ORM\Entity;
use Espo\ORM\Repository\Option\SaveOptions;
use stdClass;

/**
 * Update notes of the stream keep the previous and new values of audited fields.
 * For fields flagged isPersonalData, the values are removed from the note,
 * but the field name stays in "fields": the stream still shows what was updated.
 *
 * @implements BeforeSave<Note>
 */
class StripPersonalData implements BeforeSave
{
    public static int $order = 5;

    /** @var array<string, string[]> */
    private array $attributeListCache = [];

    public function __construct(
        private Metadata $metadata,
        private FieldUtil $fieldUtil
    ) {}

    public function beforeSave(Entity $entity, SaveOptions $options): void
    {
        if (!$entity->isNew() || $entity->getType() !== Note::TYPE_UPDATE) {
            return;
        }

        $parentType = $entity->getParentType();

        if (!$parentType) {
            return;
        }

        $attributeList = $this->getPersonalAttributeList($parentType);

        if ($attributeList === []) {
            return;
        }

        // Normalize to a deep object: data may hold nested arrays or objects.
        $data = json_decode(json_encode($entity->getData()));

        if (!$data instanceof stdClass || !($data->attributes ?? null) instanceof stdClass) {
            return;
        }

        $changed = false;

        foreach (['was', 'became'] as $key) {
            $values = $data->attributes->$key ?? null;

            if (!$values instanceof stdClass) {
                continue;
            }

            foreach ($attributeList as $attribute) {
                if (property_exists($values, $attribute)) {
                    unset($values->$attribute);

                    $changed = true;
                }
            }
        }

        if ($changed) {
            $entity->setData($data);
        }
    }

    /**
     * All attributes of all isPersonalData fields of the entity type.
     *
     * @return string[]
     */
    private function getPersonalAttributeList(string $entityType): array
    {
        if (isset($this->attributeListCache[$entityType])) {
            return $this->attributeListCache[$entityType];
        }

        $fieldDefs = $this->metadata->get(['entityDefs', $entityType, 'fields'], []);

        $list = [];

        foreach ($fieldDefs as $field => $defs) {
            if (empty($defs['isPersonalData'])) {
                continue;
            }

            $list = array_merge($list, $this->fieldUtil->getAttributeList($entityType, $field));
        }

        return $this->attributeListCache[$entityType] = array_values(array_unique($list));
    }
}