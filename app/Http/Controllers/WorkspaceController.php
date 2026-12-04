<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreWorkspaceRequest;
use App\Models\Workspace;
use App\Models\WorkspaceActivityLog;
use App\Services\CsvExportService;
use App\Services\FormulaEvaluator;
use App\Services\WorkspaceAnalyticsService;
use App\Services\WorkspaceGenerator;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class WorkspaceController extends Controller
{
    public function index(Request $request): Response
    {
        $showArchived = $request->boolean('archived');
        $baseQuery = Workspace::where('user_id', $request->user()->id)
            ->where(fn($query) => $showArchived ? $query->whereNotNull('archived_at') : $query->whereNull('archived_at'));
        $totals = (clone $baseQuery)
            ->selectRaw('COALESCE(SUM((select count(*) from workspace_records where workspace_records.workspace_id = workspaces.id)), 0) as total_records')
            ->selectRaw('COALESCE(SUM((select count(*) from workspace_fields where workspace_fields.workspace_id = workspaces.id)), 0) as total_fields')
            ->first();
        $workspaces = $baseQuery
            ->withCount(['records', 'fields'])
            ->orderBy('created_at', 'desc')
            ->paginate(15)->through(fn(Workspace $workspace) => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'description' => $workspace->description,
                'record_count' => $workspace->records_count,
                'field_count' => $workspace->fields_count,
                'created_at' => $workspace->created_at->toDateTimeString(),
                'archived' => $workspace->archived_at !== null,
            ]);

        return Inertia::render('Workspaces/Index', [
            'workspaces' => $workspaces,
            'totals' => ['records' => (int) ($totals->total_records ?? 0), 'fields' => (int) ($totals->total_fields ?? 0)],
            'archived' => $showArchived,
        ]);
    }

    public function store(StoreWorkspaceRequest $request, WorkspaceGenerator $generator): RedirectResponse
    {
        $data = $request->validated();
        $import = $request->user()->imports()->findOrFail($data['import_id']);
        abort_unless($import->status === 'completed', 422, 'Import is not ready to generate a workspace.');
        $workspace = $generator->generate($request->user()->id, $data, $import);
        Storage::disk('private')->delete($import->stored_path);

        return redirect()
            ->route('workspaces.show', $workspace->id)
            ->with('success', 'Workspace generated successfully.');
    }

    public function update(int $id, Request $request): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->findOrFail($id);
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
        ]);
        $workspace->update($validated);

        return back()->with('success', 'Workspace settings updated.');
    }

    public function duplicate(int $id, Request $request): RedirectResponse
    {
        $source = $request->user()->workspaces()->with(['fields', 'records', 'relationships'])->findOrFail($id);
        $copy = DB::transaction(function () use ($source) {
            $copy = $source->replicate(['archived_at']);
            $copy->name = $source->name . ' (Copy)';
            $copy->archived_at = null;
            $copy->save();
            foreach ($source->fields as $field) {
                $copy->fields()->create($field->only(['key', 'label', 'data_type', 'is_required', 'is_display', 'is_auto_increment', 'position']));
            }
            foreach ($source->records as $record) {
                $copy->records()->create(['data' => $record->data]);
            }
            foreach ($source->relationships as $relationship) {
                $copy->relationships()->create($relationship->only(['source_key', 'target_key', 'relationship_type', 'confidence']));
            }

            return $copy;
        });

        return redirect()->route('workspaces.show', $copy)->with('success', 'Workspace duplicated.');
    }

    public function archive(int $id, Request $request): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->findOrFail($id);
        $wasArchived = $workspace->archived_at !== null;
        $workspace->update(['archived_at' => $wasArchived ? null : now()]);

        return back()->with('success', $wasArchived ? 'Workspace restored.' : 'Workspace archived.');
    }

    public function show(int $id, Request $request, WorkspaceAnalyticsService $analyticsService): Response
    {
        $workspace = $request->user()->workspaces()->with(['fields', 'imports', 'relationships', 'activityLogs.user'])->withCount(['records', 'fields'])->findOrFail($id);

        // Get quality warnings
        $warnings = [];
        if ($workspace->imports->isNotEmpty()) {
            $latestImport = $workspace->imports->sortByDesc('created_at')->first();
            if ($latestImport && $latestImport->warnings) {
                $warnings = $latestImport->warnings;
            }
        }

        $analytics = $analyticsService->analyze($workspace);

        return Inertia::render('Workspaces/Show', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'description' => $workspace->description,
                'record_count' => $workspace->records_count,
                'field_count' => $workspace->fields_count,
                'created_at' => $workspace->created_at->toDateTimeString(),
                'source_filename' => $workspace->source_filename,
                'imported_at' => $workspace->imports->sortByDesc('created_at')->first()?->created_at?->toDateTimeString(),
                'fields' => $workspace->fields->sortBy('position')->values()->map(fn($field) => ['id' => $field->id, 'key' => $field->key, 'label' => $field->label, 'data_type' => $field->data_type, 'is_required' => $field->is_required, 'is_display' => $field->is_display, 'is_auto_increment' => (bool) $field->is_auto_increment]),
                'warnings' => $warnings,
                'relationships' => $workspace->relationships->map(fn($relationship) => [
                    'source_key' => $relationship->source_key,
                    'target_key' => $relationship->target_key,
                    'type' => $relationship->relationship_type,
                    'confidence' => $relationship->confidence,
                ]),
            ],
            'analytics' => $analytics,
            'activityLogs' => $workspace->activityLogs->take(20)->map(fn($log) => [
                'id' => $log->id,
                'action' => $log->action,
                'summary' => $log->summary,
                'changes' => $log->changes,
                'user_name' => $log->user?->name ?? 'System',
                'created_at' => $log->created_at->toDateTimeString(),
            ])->values(),
        ]);
    }

    public function addField(int $id, Request $request): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->with('fields')->findOrFail($id);
        $validated = $request->validate([
            'label' => ['required', 'string', 'min:1', 'max:100'],
            'data_type' => ['required', 'in:text,number,currency,date,email,boolean,phone'],
            'is_required' => ['boolean'],
            'is_auto_increment' => ['boolean'],
        ]);

        $baseKey = Str::snake(Str::ascii($validated['label'])) ?: 'field';
        $key = $baseKey;
        $counter = 2;
        while ($workspace->fields->contains('key', $key)) {
            $key = $baseKey . '_' . $counter;
            $counter++;
        }

        $nextPos = ($workspace->fields->max('position') ?? 0) + 1;

        $workspace->fields()->create([
            'key' => $key,
            'label' => trim($validated['label']),
            'data_type' => $validated['data_type'],
            'is_required' => (bool) ($validated['is_required'] ?? false),
            'is_display' => true,
            'is_auto_increment' => (bool) ($validated['is_auto_increment'] ?? false),
            'position' => $nextPos,
        ]);

        // Ensure visible_fields preference includes the new field if already customized
        $prefs = $workspace->view_preferences ?? [];
        if (!empty($prefs['visible_fields']) && is_array($prefs['visible_fields'])) {
            $prefs['visible_fields'][] = $key;
            $workspace->update(['view_preferences' => $prefs]);
        }

        WorkspaceActivityLog::create([
            'workspace_id' => $workspace->id,
            'user_id' => $request->user()->id,
            'action' => 'schema_updated',
            'summary' => "Added field \"{$validated['label']}\" ({$validated['data_type']})",
            'changes' => ['field_key' => $key, 'data_type' => $validated['data_type']],
        ]);

        return back()->with('success', "Field \"{$validated['label']}\" added to workspace.");
    }

    public function updateDomainConfig(int $id, Request $request): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->findOrFail($id);
        $validated = $request->validate([
            'domain' => ['required', 'in:general,school,business,cooperative,health,hospitality,realestate'],
            'domain_config' => ['nullable', 'array'],
        ]);

        $workspace->update([
            'domain' => $validated['domain'],
            'domain_config' => $validated['domain_config'] ?? $workspace->domain_config,
        ]);

        WorkspaceActivityLog::create([
            'workspace_id' => $workspace->id,
            'user_id' => $request->user()->id,
            'action' => 'schema_updated',
            'summary' => "Configured workspace domain mode: {$validated['domain']}",
            'changes' => $validated,
        ]);

        return back()->with('success', 'Workspace domain settings saved.');
    }

    public function computeFormula(int $id, Request $request, FormulaEvaluator $evaluator): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->with(['fields', 'records'])->findOrFail($id);
        $validated = $request->validate([
            'expression' => ['required', 'string', 'max:255'],
            'target_label' => ['required', 'string', 'min:1', 'max:80'],
            'grade_scale' => ['nullable', 'string', 'max:200'],
            'save_grade' => ['boolean'],
        ]);

        $expression = trim($validated['expression']);
        $targetLabel = trim($validated['target_label']);
        $targetKey = Str::snake(Str::ascii($targetLabel)) ?: 'computed_value';

        // Validate expression on a sample row before writing
        $sampleData = $workspace->records->first()?->data ?? [];
        try {
            $evaluator->evaluate($expression, is_array($sampleData) ? $sampleData : []);
        } catch (\InvalidArgumentException $e) {
            return back()->withErrors(['expression' => $e->getMessage()]);
        }

        $saveGrade = (bool) ($validated['save_grade'] ?? false) && !empty($validated['grade_scale']);
        $gradeKey = $targetKey . '_grade';

        DB::transaction(function () use ($workspace, $evaluator, $expression, $targetKey, $targetLabel, $saveGrade, $gradeKey, $validated) {
            if (!$workspace->fields->contains('key', $targetKey)) {
                $nextPos = ($workspace->fields->max('position') ?? 0) + 1;
                $workspace->fields()->create([
                    'key' => $targetKey,
                    'label' => $targetLabel,
                    'data_type' => 'number',
                    'is_required' => false,
                    'is_display' => true,
                    'position' => $nextPos,
                ]);
            }

            if ($saveGrade && !$workspace->fields->contains('key', $gradeKey)) {
                $nextPos = ($workspace->fields()->max('position') ?? 0) + 1;
                $workspace->fields()->create([
                    'key' => $gradeKey,
                    'label' => $targetLabel . ' Grade',
                    'data_type' => 'text',
                    'is_required' => false,
                    'is_display' => true,
                    'position' => $nextPos,
                ]);
            }

            // Ensure new fields are visible if user customized visible_fields
            $prefs = $workspace->view_preferences ?? [];
            if (!empty($prefs['visible_fields']) && is_array($prefs['visible_fields'])) {
                if (!in_array($targetKey, $prefs['visible_fields'], true)) {
                    $prefs['visible_fields'][] = $targetKey;
                }
                if ($saveGrade && !in_array($gradeKey, $prefs['visible_fields'], true)) {
                    $prefs['visible_fields'][] = $gradeKey;
                }
                $workspace->update(['view_preferences' => $prefs]);
            }

            foreach ($workspace->records as $record) {
                $data = is_array($record->data) ? $record->data : [];
                $val = $evaluator->evaluate($expression, $data);
                $data[$targetKey] = (string) $val;
                if ($saveGrade) {
                    $data[$gradeKey] = $evaluator->computeGrade($val, $validated['grade_scale']);
                }
                $record->update(['data' => $data]);
            }

            $config = $workspace->domain_config ?? [];
            $config['formula'] = $expression;
            if (!empty($validated['grade_scale'])) {
                $config['grade_scale'] = $validated['grade_scale'];
            }
            $workspace->update(['domain_config' => $config]);
        });

        WorkspaceActivityLog::create([
            'workspace_id' => $workspace->id,
            'user_id' => $request->user()->id,
            'action' => 'bulk_updated',
            'summary' => "Computed \"{$targetLabel}\" using pattern ({$expression}) across {$workspace->records->count()} records",
            'changes' => ['expression' => $expression, 'target_key' => $targetKey],
        ]);

        return back()->with('success', "Computed \"{$targetLabel}\" across {$workspace->records->count()} record(s).");
    }

    public function report(int $id, Request $request, WorkspaceAnalyticsService $analyticsService): Response
    {
        $workspace = $request->user()->workspaces()->with(['fields', 'records'])->findOrFail($id);
        $fields = $workspace->fields->sortBy('position')->values();
        $analytics = $analyticsService->analyze($workspace, $workspace->records);

        return Inertia::render('Workspaces/Report', [
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'description' => $workspace->description,
                'source_filename' => $workspace->source_filename,
                'created_at' => $workspace->created_at->toDateTimeString(),
                'record_count' => $workspace->records->count(),
                'field_count' => $fields->count(),
            ],
            'fields' => $fields->map(fn($f) => ['key' => $f->key, 'label' => $f->label, 'data_type' => $f->data_type]),
            'records' => $workspace->records->take(200)->map(fn($r) => ['id' => $r->id, 'data' => $r->data]),
            'analytics' => $analytics,
            'generatedAt' => now()->toDateTimeString(),
        ]);
    }

    public function destroy(int $id, Request $request): RedirectResponse
    {
        $workspace = $request->user()->workspaces()->findOrFail($id);

        // Delete workspace (cascades to fields and records)
        $workspace->delete();

        return redirect()
            ->route('workspaces.index')
            ->with('success', 'Workspace deleted.');
    }

    public function export(int $id, Request $request): StreamedResponse
    {
        $workspace = $request->user()->workspaces()->findOrFail($id);

        // Export to CSV
        $csv = app(CsvExportService::class)->export($workspace);

        $filename = Str::slug($workspace->name) ?: 'workspace';

        return response()->streamDownload(function () use ($csv) {
            echo $csv;
        }, $filename . '.csv', [
            'Content-Type' => 'text/csv',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function exportJson(int $id, Request $request, WorkspaceAnalyticsService $analyticsService): StreamedResponse
    {
        $workspace = $request->user()->workspaces()->with(['fields', 'records'])->findOrFail($id);
        $fields = $workspace->fields->sortBy('position')->values();
        $analytics = $analyticsService->analyze($workspace, $workspace->records);

        $payload = json_encode([
            'workspace' => [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'description' => $workspace->description,
                'source_filename' => $workspace->source_filename,
                'exported_at' => now()->toIso8601String(),
            ],
            'schema' => $fields->map(fn($f) => [
                'key' => $f->key,
                'label' => $f->label,
                'type' => $f->data_type,
                'required' => $f->is_required,
            ])->values(),
            'analytics' => [
                'health_score' => $analytics['health_score'],
                'completeness_pct' => $analytics['completeness_pct'],
                'duplicate_count' => $analytics['duplicate_count'],
                'numeric_summaries' => $analytics['numeric_summaries'],
            ],
            'records' => $workspace->records->map(fn($r) => [
                'id' => $r->id,
                'data' => $r->data,
                'created_at' => $r->created_at?->toIso8601String(),
                'updated_at' => $r->updated_at?->toIso8601String(),
            ])->values(),
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES);

        $filename = Str::slug($workspace->name) ?: 'workspace';

        return response()->streamDownload(function () use ($payload) {
            echo $payload;
        }, $filename . '.json', [
            'Content-Type' => 'application/json',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }
}
