<?php

namespace App\Services;

use App\Models\Import;
use App\Models\Workspace;
use App\Models\WorkspaceActivityLog;
use App\Models\WorkspaceField;
use App\Models\WorkspaceRecord;
use App\Models\WorkspaceRelationship;
use Illuminate\Support\Facades\DB;

class WorkspaceGenerator
{
    public function generate(int $userId, array $data, Import $import): Workspace
    {
        return DB::transaction(function () use ($userId, $data, $import) {
            $allowedKeys = $import->headers ?? [];
            $fields = collect($data['fields'])->values();
            if ($fields->isEmpty() || $fields->contains(fn ($field) => ! in_array($field['key'], $allowedKeys, true))) {
                throw new \InvalidArgumentException('The schema contains fields that were not present in this import.');
            }
            if ($fields->pluck('key')->unique()->count() !== $fields->count()) {
                throw new \InvalidArgumentException('Field keys must be unique.');
            }
            // Create workspace
            $workspace = Workspace::create([
                'user_id' => $userId,
                'name' => $data['workspace_name'],
                'description' => $data['workspace_description'] ?? null,
                'source_filename' => $import->original_filename,
                'status' => 'active',
            ]);

            // Create fields
            $position = 0;
            foreach ($fields as $fieldData) {
                $position++;
                WorkspaceField::create([
                    'workspace_id' => $workspace->id,
                    'key' => $fieldData['key'],
                    'label' => $fieldData['label'],
                    'data_type' => $fieldData['data_type'],
                    'is_required' => $fieldData['is_required'] ?? false,
                    'is_display' => $fieldData['is_display'] ?? false,
                    'is_auto_increment' => $fieldData['is_auto_increment'] ?? false,
                    'position' => $position,
                ]);
            }

            $fieldKeys = $fields->pluck('key')->all();
            foreach ($data['relationships'] ?? [] as $relationship) {
                if (! in_array($relationship['source_key'], $fieldKeys, true) || ! in_array($relationship['target_key'], $fieldKeys, true)) {
                    throw new \InvalidArgumentException('Relationships must reference fields in the approved schema.');
                }
                WorkspaceRelationship::create([
                    'workspace_id' => $workspace->id,
                    'source_key' => $relationship['source_key'],
                    'target_key' => $relationship['target_key'],
                    'relationship_type' => $relationship['type'],
                    'confidence' => $relationship['confidence'],
                ]);
            }

            // Create records (preserve all spreadsheet values even if data_type was changed; auto-fill auto_increment if blank)
            $autoCounters = [];
            foreach (($import->data ?? []) as $row) {
                $record = [];
                foreach ($fields as $field) {
                    $key = $field['key'];
                    $val = $row[$key] ?? '';
                    if (($field['is_auto_increment'] ?? false) && ($val === '' || $val === null)) {
                        $autoCounters[$key] = ($autoCounters[$key] ?? 0) + 1;
                        $val = (string) $autoCounters[$key];
                    } elseif (($field['is_auto_increment'] ?? false) && is_numeric($val)) {
                        $autoCounters[$key] = max($autoCounters[$key] ?? 0, (int) $val);
                    }
                    $record[$key] = is_scalar($val) ? (string) $val : '';
                }
                WorkspaceRecord::create([
                    'workspace_id' => $workspace->id,
                    'data' => $record,
                ]);
            }

            $import->update(['workspace_id' => $workspace->id, 'status' => 'completed']);

            WorkspaceActivityLog::create([
                'workspace_id' => $workspace->id,
                'user_id' => $userId,
                'action' => 'workspace_created',
                'summary' => "Generated workspace from {$import->original_filename} with ".count($import->data ?? []).' records.',
                'changes' => ['source_filename' => $import->original_filename, 'records_count' => count($import->data ?? [])],
            ]);

            return $workspace;
        });
    }
}
