<?php

namespace App\Services;

use App\Models\Workspace;
use App\Models\WorkspaceRecord;

class CsvExportService
{
    public function export(Workspace $workspace): string
    {
        $records = WorkspaceRecord::where('workspace_id', $workspace->id)->get();
        $fields = $workspace->fields->sortBy('position');

        // Build CSV content
        $stream = fopen('php://temp', 'r+');
        fputcsv($stream, $fields->map(fn ($field) => $this->escapeCsvValue($field->label))->all());
        foreach ($records as $record) {
            $row = [];
            foreach ($fields as $field) {
                $value = $record->data[$field->key] ?? '';
                $row[] = $this->escapeCsvValue((string) $value);
            }
            fputcsv($stream, $row);
        }
        rewind($stream);
        $csv = stream_get_contents($stream);
        fclose($stream);

        return $csv;
    }

    protected function escapeCsvValue(string $value): string
    {
        // Escape formula injection characters by prefixing with single quote
        if (preg_match('/^[\x00-\x20]*[=+\-@\t\r]/', $value)) {
            $value = "'".$value;
        }

        return $value;
    }
}
