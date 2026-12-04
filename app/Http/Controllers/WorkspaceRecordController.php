<?php

namespace App\Http\Controllers;

use App\Models\Workspace;
use App\Models\WorkspaceActivityLog;
use App\Services\SpreadsheetImportService;
use App\Services\WorkspaceAnalyticsService;
use App\Services\WorkspaceRecordService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class WorkspaceRecordController extends Controller
{
    public function index(int $workspaceId, Request $request, WorkspaceAnalyticsService $analyticsService): Response
    {
        $workspace = $request->user()->workspaces()->with(['fields', 'activityLogs.user'])->withCount('records')->findOrFail($workspaceId);
        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:200'],
            'sort' => ['nullable', 'string', 'in:'.$workspace->fields->pluck('key')->implode(',')],
            'direction' => ['nullable', 'in:asc,desc'],
            'per_page' => ['nullable', 'integer', 'in:15,25,50,100'],
            'filter_field' => ['nullable', 'string', Rule::in($workspace->fields->pluck('key')->all())],
            'filter_value' => ['nullable', 'string', 'max:200'],
        ]);

        $records = $workspace->records()
            ->when($request->filled('search'), function ($query) use ($request) {
                $needle = mb_strtolower($request->string('search')->toString());
                $query->where(function ($q) use ($needle) {
                    if (DB::getDriverName() === 'sqlite') {
                        $q->whereRaw('LOWER(CAST(data AS TEXT)) LIKE ?', ['%'.$needle.'%']);
                    } else {
                        $q->whereRaw('LOWER(CAST(data AS CHAR)) LIKE ?', ['%'.$needle.'%']);
                    }
                });
            })
            ->when(! empty($validated['filter_field']) && $request->filled('filter_value'), function ($query) use ($validated) {
                $key = $validated['filter_field'];
                $value = $validated['filter_value'];
                if (DB::getDriverName() === 'sqlite') {
                    $query->whereRaw("LOWER(json_extract(data, '$.\"{$key}\"')) = ?", [mb_strtolower($value)]);
                } else {
                    $query->whereRaw("LOWER(JSON_UNQUOTE(JSON_EXTRACT(data, '$.\"{$key}\"'))) = ?", [mb_strtolower($value)]);
                }
            })
            ->when(isset($validated['sort']), function ($query) use ($validated) {
                $key = $validated['sort'];
                if (DB::getDriverName() === 'sqlite') {
                    $query->orderByRaw("json_extract(data, '$.\"{$key}\"') ".($validated['direction'] ?? 'asc'));
                } else {
                    $query->orderByRaw("JSON_UNQUOTE(JSON_EXTRACT(data, '$.{$key}')) ".($validated['direction'] ?? 'asc'));
                }
            }, fn ($query) => $query->orderByDesc('id'))
            ->paginate((int) ($validated['per_page'] ?? 15))->withQueryString();

        $allRecords = $workspace->records()->orderByDesc('id')->get();
        $analytics = $analyticsService->analyze($workspace, $allRecords);

        return Inertia::render('Workspaces/Records/Index', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'domain' => $workspace->domain ?? 'general',
                'domain_config' => $workspace->domain_config ?? [],
            ],
            'fields' => $workspace->fields()->orderBy('position')->get(['key', 'label', 'data_type', 'is_required', 'is_display']),
            'records' => $records,
            'kanbanRecords' => $allRecords->take(200)->map(fn ($r) => ['id' => $r->id, 'data' => $r->data, 'created_at' => $r->created_at?->toDateTimeString()])->values(),
            'analytics' => $analytics,
            'activityLogs' => $workspace->activityLogs->take(15)->map(fn ($log) => [
                'id' => $log->id,
                'action' => $log->action,
                'summary' => $log->summary,
                'changes' => $log->changes,
                'user_name' => $log->user?->name ?? 'System',
                'created_at' => $log->created_at->toDateTimeString(),
            ])->values(),
            'search' => $request->input('search', ''),
            'total_records' => $workspace->records_count,
            'visible_fields' => $workspace->view_preferences['visible_fields'] ?? $workspace->fields->pluck('key')->all(),
            'saved_views' => $workspace->view_preferences['saved_views'] ?? [],
            'sort' => $validated['sort'] ?? null,
            'direction' => $validated['direction'] ?? 'asc',
            'per_page' => (int) ($validated['per_page'] ?? 15),
            'filter_field' => $validated['filter_field'] ?? '',
            'filter_value' => $validated['filter_value'] ?? '',
        ]);
    }

    public function updateView(int $workspaceId, Request $request): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->findOrFail($workspaceId);
        $validated = $request->validate([
            'visible_fields' => ['required', 'array', 'max:200'],
            'visible_fields.*' => ['required', 'string', Rule::in($workspace->fields()->pluck('key')->all())],
        ]);
        $preferences = $workspace->view_preferences ?? [];
        $preferences['visible_fields'] = array_values($validated['visible_fields']);
        $workspace->update(['view_preferences' => $preferences]);

        return redirect()->route('workspaces.records.index', $workspace)->with('success', 'Table view saved.');
    }

    public function saveNamedView(int $workspaceId, Request $request): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->with('fields')->findOrFail($workspaceId);
        $fieldKeys = $workspace->fields->pluck('key')->all();

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:1', 'max:60'],
            'search' => ['nullable', 'string', 'max:200'],
            'filter_field' => ['nullable', 'string', Rule::in($fieldKeys)],
            'filter_value' => ['nullable', 'string', 'max:200'],
            'sort' => ['nullable', 'string', Rule::in($fieldKeys)],
            'direction' => ['nullable', 'in:asc,desc'],
        ]);

        $preferences = $workspace->view_preferences ?? [];
        $savedViews = $preferences['saved_views'] ?? [];
        $savedViews[] = [
            'name' => trim($validated['name']),
            'search' => $validated['search'] ?? '',
            'filter_field' => $validated['filter_field'] ?? '',
            'filter_value' => $validated['filter_value'] ?? '',
            'sort' => $validated['sort'] ?? null,
            'direction' => $validated['direction'] ?? 'asc',
        ];
        $preferences['saved_views'] = array_slice($savedViews, -12);
        $workspace->update(['view_preferences' => $preferences]);

        return back()->with('success', "Saved view \"{$validated['name']}\" created.");
    }

    public function deleteNamedView(int $workspaceId, int $index, Request $request): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->findOrFail($workspaceId);
        $preferences = $workspace->view_preferences ?? [];
        $savedViews = $preferences['saved_views'] ?? [];

        if (isset($savedViews[$index])) {
            array_splice($savedViews, $index, 1);
            $preferences['saved_views'] = array_values($savedViews);
            $workspace->update(['view_preferences' => $preferences]);
        }

        return back()->with('success', 'Saved view removed.');
    }

    public function create(int $workspaceId, Request $request): Response
    {
        $workspace = $request->user()->workspaces()->with('fields')->findOrFail($workspaceId);

        $fields = $workspace->fields->sortBy('position')->values()->map(function ($field) {
            return [
                'key' => $field->key,
                'label' => $field->label,
                'is_required' => $field->is_required,
                'is_auto_increment' => (bool) $field->is_auto_increment,
                'data_type' => $field->data_type,
            ];
        })->toArray();

        return Inertia::render('Workspaces/Records/Form', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'domain' => $workspace->domain ?? 'general',
                'domain_config' => $workspace->domain_config ?? [],
            ],
            'fields' => $fields,
            'mode' => 'create',
        ]);
    }

    public function show(int $workspaceId, int $recordId, Request $request): Response
    {
        $workspace = $request->user()->workspaces()->with('fields')->findOrFail($workspaceId);
        $record = $workspace->records()->findOrFail($recordId);

        return Inertia::render('Workspaces/Records/Show', [
            'workspace' => ['id' => $workspace->id, 'name' => $workspace->name],
            'record' => ['id' => $record->id, 'data' => $record->data, 'created_at' => $record->created_at?->toDateTimeString(), 'updated_at' => $record->updated_at?->toDateTimeString()],
            'fields' => $workspace->fields->sortBy('position')->values()->map(fn ($field) => ['key' => $field->key, 'label' => $field->label, 'data_type' => $field->data_type, 'is_required' => $field->is_required]),
        ]);
    }

    public function store(int $workspaceId, Request $request, WorkspaceRecordService $service): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->with('fields')->findOrFail($workspaceId);

        $data = $this->validateRecord($workspace, $request, true);

        try {
            $record = $service->create($workspace, $data);
            WorkspaceActivityLog::create([
                'workspace_id' => $workspace->id,
                'user_id' => $request->user()->id,
                'record_id' => $record->id,
                'action' => 'created',
                'summary' => "Created record #{$record->id}",
                'changes' => ['after' => $record->data],
            ]);
        } catch (\ValidationException $e) {
            return redirect()
                ->back()
                ->withInput()
                ->with('error', $e->getMessage());
        }

        return redirect()
            ->route('workspaces.records.index', $workspace->id)
            ->with('success', 'Record created successfully.');
    }

    public function edit(int $workspaceId, int $recordId, Request $request): Response
    {
        $workspace = $request->user()->workspaces()->with('fields')->findOrFail($workspaceId);
        $record = $workspace->records()->findOrFail($recordId);

        $fields = $workspace->fields->sortBy('position')->values()->map(function ($field) use ($record) {
            return [
                'key' => $field->key,
                'label' => $field->label,
                'data_type' => $field->data_type,
                'is_required' => $field->is_required,
                'is_auto_increment' => (bool) $field->is_auto_increment,
                'value' => $record->data[$field->key] ?? '',
            ];
        })->toArray();

        return Inertia::render('Workspaces/Records/Form', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'domain' => $workspace->domain ?? 'general',
                'domain_config' => $workspace->domain_config ?? [],
            ],
            'record' => [...$record->data, 'id' => $record->id],
            'fields' => $fields,
            'mode' => 'edit',
        ]);
    }

    public function update(int $workspaceId, int $recordId, Request $request, WorkspaceRecordService $service): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->with('fields')->findOrFail($workspaceId);
        $record = $workspace->records()->findOrFail($recordId);

        $data = $this->validateRecord($workspace, $request, true);

        $before = $record->data;

        try {
            $updated = $service->update($record, $data);
            $diff = [];
            foreach ($updated->data as $k => $v) {
                if (($before[$k] ?? null) !== $v) {
                    $diff[$k] = ['from' => $before[$k] ?? null, 'to' => $v];
                }
            }
            if (! empty($diff)) {
                WorkspaceActivityLog::create([
                    'workspace_id' => $workspace->id,
                    'user_id' => $request->user()->id,
                    'record_id' => $record->id,
                    'action' => 'updated',
                    'summary' => "Updated record #{$record->id} (".count($diff).' field'.(count($diff) === 1 ? '' : 's').')',
                    'changes' => $diff,
                ]);
            }
        } catch (\ValidationException $e) {
            return redirect()
                ->back()
                ->withInput()
                ->with('error', $e->getMessage());
        }

        return redirect()
            ->route('workspaces.records.index', $workspace->id)
            ->with('success', 'Record updated successfully.');
    }

    public function updateCell(int $workspaceId, int $recordId, Request $request): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->with('fields')->findOrFail($workspaceId);
        $record = $workspace->records()->findOrFail($recordId);

        $fieldKey = $request->validate([
            'field_key' => ['required', 'string', Rule::in($workspace->fields->pluck('key')->all())],
        ])['field_key'];

        $field = $workspace->fields->firstWhere('key', $fieldKey);
        $rules = $this->rulesForField($field);
        $validated = $request->validate(['value' => $rules]);
        $newValue = $validated['value'] ?? null;
        if (is_string($newValue)) {
            $newValue = trim($newValue);
        }
        if ($newValue === '') {
            $newValue = null;
        }

        $data = is_array($record->data) ? $record->data : [];
        $oldValue = $data[$fieldKey] ?? null;

        if ((string) ($oldValue ?? '') !== (string) ($newValue ?? '')) {
            $data[$fieldKey] = $newValue;
            $record->update(['data' => $data]);

            WorkspaceActivityLog::create([
                'workspace_id' => $workspace->id,
                'user_id' => $request->user()->id,
                'record_id' => $record->id,
                'action' => 'cell_updated',
                'summary' => "Edited {$field->label} on record #{$record->id}",
                'changes' => [$fieldKey => ['from' => $oldValue, 'to' => $newValue]],
            ]);
        }

        return back()->with('success', "{$field->label} updated.");
    }

    public function deduplicate(int $workspaceId, Request $request, WorkspaceAnalyticsService $analyticsService): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->with('fields')->findOrFail($workspaceId);
        $analytics = $analyticsService->analyze($workspace);
        $dupIds = $analytics['duplicate_record_ids'];

        if (empty($dupIds)) {
            return back()->with('success', 'No duplicate records found.');
        }

        $deleted = $workspace->records()->whereIn('id', $dupIds)->delete();

        WorkspaceActivityLog::create([
            'workspace_id' => $workspace->id,
            'user_id' => $request->user()->id,
            'action' => 'bulk_deleted',
            'summary' => "Removed {$deleted} duplicate record(s)",
            'changes' => ['removed_ids' => $dupIds],
        ]);

        return back()->with('success', "Removed {$deleted} duplicate record(s).");
    }

    public function destroy(int $workspaceId, int $recordId, Request $request, WorkspaceRecordService $service): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->findOrFail($workspaceId);
        $record = $workspace->records()->findOrFail($recordId);

        $service->delete($record);

        WorkspaceActivityLog::create([
            'workspace_id' => $workspace->id,
            'user_id' => $request->user()->id,
            'record_id' => $recordId,
            'action' => 'deleted',
            'summary' => "Deleted record #{$recordId}",
        ]);

        return redirect()
            ->route('workspaces.records.index', $workspace->id)
            ->with('success', 'Record deleted.');
    }

    public function bulkUpdate(int $workspaceId, Request $request): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->with('fields')->findOrFail($workspaceId);
        $validated = $request->validate([
            'record_ids' => ['required', 'array', 'min:1', 'max:100'],
            'record_ids.*' => ['required', 'integer'],
            'field_key' => ['required', 'string', Rule::in($workspace->fields->pluck('key')->all())],
        ]);

        $field = $workspace->fields->firstWhere('key', $validated['field_key']);
        $valueValidated = $request->validate(['value' => $this->rulesForField($field)]);
        $newValue = $valueValidated['value'] ?? null;
        if (is_string($newValue)) {
            $newValue = trim($newValue);
        }
        if ($newValue === '') {
            $newValue = null;
        }

        $records = $workspace->records()->whereIn('id', $validated['record_ids'])->get();
        DB::transaction(function () use ($records, $field, $newValue) {
            foreach ($records as $record) {
                $data = is_array($record->data) ? $record->data : [];
                $data[$field->key] = $newValue;
                $record->update(['data' => $data]);
            }
        });

        WorkspaceActivityLog::create([
            'workspace_id' => $workspace->id,
            'user_id' => $request->user()->id,
            'action' => 'bulk_updated',
            'summary' => "Batch updated {$field->label} on {$records->count()} record(s)",
            'changes' => ['field' => $field->key, 'value' => $newValue, 'count' => $records->count()],
        ]);

        return back()->with('success', "Updated {$field->label} on {$records->count()} record(s).");
    }

    public function cloneRecord(int $workspaceId, int $recordId, Request $request): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->findOrFail($workspaceId);
        $source = $workspace->records()->findOrFail($recordId);

        $copy = $workspace->records()->create(['data' => $source->data]);

        WorkspaceActivityLog::create([
            'workspace_id' => $workspace->id,
            'user_id' => $request->user()->id,
            'record_id' => $copy->id,
            'action' => 'created',
            'summary' => "Cloned record #{$source->id} into #{$copy->id}",
            'changes' => ['cloned_from' => $source->id],
        ]);

        return back()->with('success', "Record #{$source->id} cloned.");
    }

    public function bulkDestroy(int $workspaceId, Request $request): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->findOrFail($workspaceId);
        $validated = $request->validate(['record_ids' => ['required', 'array', 'min:1', 'max:100'], 'record_ids.*' => ['required', 'integer']]);
        $deleted = $workspace->records()->whereIn('id', $validated['record_ids'])->delete();

        if ($deleted > 0) {
            WorkspaceActivityLog::create([
                'workspace_id' => $workspace->id,
                'user_id' => $request->user()->id,
                'action' => 'bulk_deleted',
                'summary' => "Bulk deleted {$deleted} record(s)",
                'changes' => ['count' => $deleted],
            ]);
        }

        return back()->with('success', $deleted.' record(s) deleted.');
    }

    public function importCsv(int $workspaceId, Request $request, SpreadsheetImportService $parser): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->with('fields')->findOrFail($workspaceId);
        $validated = $request->validate(['file' => ['required', 'file', 'mimes:csv,txt', 'max:10240']]);
        abort_unless(strtolower($validated['file']->getClientOriginalExtension()) === 'csv', 422, 'Only CSV files can be appended to an existing workspace.');
        $errors = $parser->validate($validated['file']);
        if ($errors) {
            return back()->withErrors(['file' => implode(' ', $errors)]);
        }

        $path = $validated['file']->store('imports', 'private');
        try {
            $parsed = $parser->parseFile(Storage::disk('private')->path($path), $validated['file']->getClientOriginalName());
            $keysByLabel = $workspace->fields->mapWithKeys(fn ($field) => [mb_strtolower(trim($field->label)) => $field->key])->all();
            $map = [];
            foreach ($parsed['headers'] as $index => $header) {
                $label = mb_strtolower(trim($parsed['original_headers'][$index] ?? ''));
                $key = $workspace->fields->firstWhere('key', $header)?->key ?? ($keysByLabel[$label] ?? null);
                if (! $key || isset($map[$key])) {
                    throw \Illuminate\Validation\ValidationException::withMessages(['file' => 'CSV headers must match workspace fields by key or label, with no duplicates.']);
                }
                $map[$key] = $header;
            }
            if (count($map) !== $workspace->fields->count()) {
                throw \Illuminate\Validation\ValidationException::withMessages(['file' => 'The CSV must include a column for every workspace field.']);
            }
            DB::transaction(function () use ($parsed, $map, $workspace, $request, $validated) {
                foreach ($parsed['rows'] as $row) {
                    $values = [];
                    foreach ($map as $key => $sourceKey) {
                        $values[$key] = $row[$sourceKey] ?? '';
                    }
                    $this->validateRecord($workspace, new Request($values));
                    $workspace->records()->create(['data' => $values]);
                }

                WorkspaceActivityLog::create([
                    'workspace_id' => $workspace->id,
                    'user_id' => $request->user()->id,
                    'action' => 'imported',
                    'summary' => "Appended {$parsed['total_rows']} record(s) from {$validated['file']->getClientOriginalName()}",
                    'changes' => ['count' => $parsed['total_rows']],
                ]);
            });

            return redirect()->route('workspaces.records.index', $workspace)->with('success', $parsed['total_rows'].' records imported.');
        } finally {
            Storage::disk('private')->delete($path);
        }
    }

    private function validateRecord(Workspace $workspace, Request $request, bool $isCreate = false): array
    {
        $input = $request->all();
        foreach ($workspace->fields as $field) {
            if (in_array($field->data_type, ['number', 'currency'], true) && isset($input[$field->key]) && is_string($input[$field->key])) {
                $cleaned = str_replace([',', '$', '€', '£', ' '], '', trim($input[$field->key]));
                if ($cleaned !== '' && is_numeric($cleaned)) {
                    $input[$field->key] = $cleaned;
                }
            }
        }

        $rules = [];
        foreach ($workspace->fields as $field) {
            $rules[$field->key] = $this->rulesForField($field, $isCreate);
        }

        return validator($input, $rules)->validate();
    }

    private function rulesForField($field, bool $isCreate = false): array
    {
        $required = $field->is_required && ! ($isCreate && ($field->is_auto_increment ?? false));

        if ($field->data_type === 'boolean') {
            return [$required ? 'required' : 'nullable', Rule::in(['1', '0', 'true', 'false', 'yes', 'no'])];
        }

        $rules = [$required ? 'required' : 'nullable', 'string', 'max:10000'];
        if ($field->data_type === 'email') {
            $rules[] = 'email';
        }
        if (in_array($field->data_type, ['number', 'currency'], true)) {
            $rules[] = 'numeric';
        }
        if ($field->data_type === 'date') {
            $rules[] = 'date';
        }

        return $rules;
    }
}
