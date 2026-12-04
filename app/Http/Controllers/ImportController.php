<?php

namespace App\Http\Controllers;

use App\Http\Requests\UploadFileRequest;
use App\Models\Import;
use App\Services\ColumnInferenceService;
use App\Services\SampleDatasetService;
use App\Services\SpreadsheetImportService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class ImportController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Imports/Create', [
            'sampleTemplates' => SampleDatasetService::availableTemplates(),
        ]);
    }

    public function createSample(string $template, Request $request, SampleDatasetService $sampleService): RedirectResponse
    {
        $workspace = $sampleService->createFromTemplate($request->user()->id, $template);

        return redirect()
            ->route('workspaces.records.index', $workspace->id)
            ->with('success', "Sample workspace \"{$workspace->name}\" created and ready to explore.");
    }

    public function store(UploadFileRequest $request, SpreadsheetImportService $importService): RedirectResponse
    {
        $file = $request->file('file');
        $errors = $importService->validate($file);
        if ($errors) {
            return back()->withInput()->with('error', implode(' ', $errors));
        }

        $path = $file->store('imports', 'private');
        try {
            $import = Import::create([
                'user_id' => $request->user()->id,
                'original_filename' => basename($file->getClientOriginalName()),
                'stored_path' => $path,
                'status' => 'processing',
            ]);
            $importService->parse($import);

            return redirect()->route('imports.preview', $import)->with('success', 'File uploaded and parsed successfully.');
        } catch (Throwable $e) {
            Storage::disk('private')->delete($path);
            report($e);

            return back()->withInput()->with('error', $e->getMessage() ?: 'The spreadsheet could not be imported.');
        }
    }

    public function preview(Import $import, Request $request): Response
    {
        abort_unless($import->user_id === $request->user()->id, 403);
        abort_unless($import->status === 'completed', 422, 'This import is not ready for preview.');

        return Inertia::render('Imports/Preview', [
            'import' => [
                'id' => $import->id,
                'original_filename' => $import->original_filename,
                'headers' => $import->headers ?? [],
                'original_headers' => $import->original_headers ?? [],
                'rows' => array_slice($import->data ?? [], 0, 20),
                'total_rows' => $import->row_count,
                'warnings' => $import->warnings ?? [],
                'status' => $import->status,
            ],
        ]);
    }

    public function schema(Import $import, Request $request, ColumnInferenceService $inference): Response
    {
        abort_unless($import->user_id === $request->user()->id, 403);
        abort_unless($import->status === 'completed', 422, 'This import is not ready for schema review.');
        $headers = $import->headers ?? [];
        $rows = $import->data ?? [];
        $fields = [];
        foreach ($headers as $index => $key) {
            $values = array_map(fn ($row) => $row[$key] ?? '', $rows);
            $inferred = $inference->inferType($key, $values);
            $fields[] = [
                'key' => $key,
                'label' => $import->original_headers[$index] ?? $key,
                'data_type' => $inferred['type'],
                'confidence' => $inferred['confidence'],
                'explanation' => $inferred['explanation'],
                'is_required' => false,
                'is_display' => $index === 0,
                'is_auto_increment' => false,
            ];
        }

        return Inertia::render('Imports/SchemaReview', [
            'import' => [
                'id' => $import->id,
                'original_filename' => $import->original_filename,
                'headers' => $headers,
                'original_headers' => $import->original_headers ?? [],
                'rows' => array_slice($rows, 0, 20),
                'all_rows' => $rows,
                'total_rows' => $import->row_count,
                'warnings' => $import->warnings ?? [],
            ],
            'fields' => $fields,
            'relationships' => $inference->inferRelationships($headers, $rows),
        ]);
    }
}
