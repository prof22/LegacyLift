<?php

namespace App\Services;

use App\Models\Workspace;
use App\Models\WorkspaceRecord;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Validation\ValidationException;

class WorkspaceRecordService
{
    public function getPaginated(Workspace $workspace, int $page = 1, int $perPage = 15, ?string $search = null): Collection
    {
        $query = WorkspaceRecord::where('workspace_id', $workspace->id);

        if ($search) {
            $query->where(function (Builder $q) use ($search, $workspace) {
                // Search across all fields
                foreach ($workspace->fields as $field) {
                    $q->orWhereJsonContains('data->'.$field->key, $search);
                }
            });
        }

        return $query->orderBy('id', 'desc')->paginate($perPage, ['*'], 'page', $page);
    }

    public function create(Workspace $workspace, array $data): WorkspaceRecord
    {
        $prepared = $this->applyAutoIncrement($workspace, $data);

        return WorkspaceRecord::create([
            'workspace_id' => $workspace->id,
            'data' => $this->validateAndSanitize($workspace, $prepared),
        ]);
    }

    protected function applyAutoIncrement(Workspace $workspace, array $data): array
    {
        $autoFields = $workspace->fields->where('is_auto_increment', true);
        if ($autoFields->isEmpty()) {
            return $data;
        }

        $existingRecords = $workspace->records()->get(['data']);

        foreach ($autoFields as $field) {
            $current = $data[$field->key] ?? null;
            if ($current !== null && trim((string) $current) !== '') {
                continue;
            }

            $maxNum = 0;
            $prefix = '';
            $padLen = 0;

            foreach ($existingRecords as $rec) {
                $val = trim((string) ($rec->data[$field->key] ?? ''));
                if ($val === '') {
                    continue;
                }
                if (preg_match('/^(.*?)(\d+)$/', $val, $matches)) {
                    $num = (int) $matches[2];
                    if ($num >= $maxNum) {
                        $maxNum = $num;
                        $prefix = $matches[1];
                        $padLen = strlen($matches[2]);
                    }
                }
            }

            $nextNum = $maxNum + 1;
            $data[$field->key] = $prefix !== ''
                ? $prefix.str_pad((string) $nextNum, $padLen, '0', STR_PAD_LEFT)
                : (string) $nextNum;
        }

        return $data;
    }

    public function update(WorkspaceRecord $record, array $data): WorkspaceRecord
    {
        $record->update([
            'data' => $this->validateAndSanitize($record->workspace, $data),
        ]);

        return $record->refresh();
    }

    public function delete(WorkspaceRecord $record): void
    {
        $record->delete();
    }

    protected function validateAndSanitize(Workspace $workspace, array $data): array
    {
        $validated = [];

        foreach ($workspace->fields as $field) {
            $value = $data[$field->key] ?? null;

            // Trim strings
            if (is_string($value)) {
                $value = trim($value);
            }

            // Convert empty strings to null for storage
            if ($value === '') {
                $value = null;
            }

            // Validate required fields
            if ($field->is_required && ($value === null || $value === '')) {
                throw ValidationException::withMessages([$field->key => "The {$field->label} field is required."]);
            }

            $validated[$field->key] = $value;
        }

        return $validated;
    }
}
