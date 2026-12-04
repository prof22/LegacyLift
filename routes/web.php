<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\ImportController;
use App\Http\Controllers\ProfileController;
use App\Http\Controllers\WorkspaceController;
use App\Http\Controllers\WorkspaceRecordController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome');
});

Route::get('/dashboard', [DashboardController::class, 'index'])
    ->middleware(['auth', 'verified'])
    ->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // Workspaces
    Route::get('/workspaces', [WorkspaceController::class, 'index'])->name('workspaces.index');
    Route::post('/workspaces', [WorkspaceController::class, 'store'])->name('workspaces.store');
    Route::patch('/workspaces/{workspace}', [WorkspaceController::class, 'update'])->name('workspaces.update');
    Route::post('/workspaces/{workspace}/duplicate', [WorkspaceController::class, 'duplicate'])->name('workspaces.duplicate');
    Route::patch('/workspaces/{workspace}/archive', [WorkspaceController::class, 'archive'])->name('workspaces.archive');
    Route::post('/workspaces/{workspace}/records/import', [WorkspaceRecordController::class, 'importCsv'])->name('workspaces.records.import');
    Route::get('/workspaces/{workspace}', [WorkspaceController::class, 'show'])->name('workspaces.show');
    Route::patch('/workspaces/{workspace}/domain-config', [WorkspaceController::class, 'updateDomainConfig'])->name('workspaces.domain-config');
    Route::post('/workspaces/{workspace}/compute-formula', [WorkspaceController::class, 'computeFormula'])->name('workspaces.compute-formula');
    Route::post('/workspaces/{workspace}/fields', [WorkspaceController::class, 'addField'])->name('workspaces.fields.store');
    Route::get('/workspaces/{workspace}/report', [WorkspaceController::class, 'report'])->name('workspaces.report');
    Route::delete('/workspaces/{workspace}', [WorkspaceController::class, 'destroy'])->name('workspaces.destroy');
    Route::get('/workspaces/{workspace}/export', [WorkspaceController::class, 'export'])->name('workspaces.export');
    Route::get('/workspaces/{workspace}/export-json', [WorkspaceController::class, 'exportJson'])->name('workspaces.export-json');

    // Workspace Records
    Route::get('/workspaces/{workspace}/records', [WorkspaceRecordController::class, 'index'])->name('workspaces.records.index');
    Route::patch('/workspaces/{workspace}/records/view', [WorkspaceRecordController::class, 'updateView'])->name('workspaces.records.view');
    Route::post('/workspaces/{workspace}/records/saved-views', [WorkspaceRecordController::class, 'saveNamedView'])->name('workspaces.records.saved-views.store');
    Route::delete('/workspaces/{workspace}/records/saved-views/{index}', [WorkspaceRecordController::class, 'deleteNamedView'])->name('workspaces.records.saved-views.destroy');
    Route::post('/workspaces/{workspace}/records/deduplicate', [WorkspaceRecordController::class, 'deduplicate'])->name('workspaces.records.deduplicate');
    Route::patch('/workspaces/{workspace}/records/bulk-update', [WorkspaceRecordController::class, 'bulkUpdate'])->name('workspaces.records.bulk-update');
    Route::get('/workspaces/{workspace}/records/create', [WorkspaceRecordController::class, 'create'])->name('workspaces.records.create');
    Route::post('/workspaces/{workspace}/records', [WorkspaceRecordController::class, 'store'])->name('workspaces.records.store');
    Route::post('/workspaces/{workspace}/records/{record}/clone', [WorkspaceRecordController::class, 'cloneRecord'])->name('workspaces.records.clone');
    Route::get('/workspaces/{workspace}/records/{record}/edit', [WorkspaceRecordController::class, 'edit'])->name('workspaces.records.edit');
    Route::put('/workspaces/{workspace}/records/{record}', [WorkspaceRecordController::class, 'update'])->name('workspaces.records.update');
    Route::patch('/workspaces/{workspace}/records/{record}/cell', [WorkspaceRecordController::class, 'updateCell'])->name('workspaces.records.cell');
    Route::delete('/workspaces/{workspace}/records/{record}', [WorkspaceRecordController::class, 'destroy'])->name('workspaces.records.destroy');
    Route::get('/workspaces/{workspace}/records/{record}', [WorkspaceRecordController::class, 'show'])->name('workspaces.records.show');
    Route::delete('/workspaces/{workspace}/records', [WorkspaceRecordController::class, 'bulkDestroy'])->name('workspaces.records.bulk-destroy');
});

require __DIR__.'/auth.php';

Route::middleware('auth')->group(function () {
    Route::get('/imports/create', [ImportController::class, 'create'])->name('imports.create');
    Route::post('/imports/sample/{template}', [ImportController::class, 'createSample'])->name('imports.sample');
    Route::post('/imports', [ImportController::class, 'store'])->name('imports.store');
    Route::get('/imports/{import}/preview', [ImportController::class, 'preview'])->name('imports.preview');
    Route::get('/imports/{import}/schema', [ImportController::class, 'schema'])->name('imports.schema');
});
