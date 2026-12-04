<?php

namespace App\Http\Controllers;

use App\Models\Import;
use App\Models\Workspace;
use App\Models\WorkspaceActivityLog;
use App\Services\SampleDatasetService;
use App\Services\WorkspaceAnalyticsService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function index(Request $request, WorkspaceAnalyticsService $analyticsService): Response
    {
        $user = $request->user();

        $activeWorkspaces = Workspace::where('user_id', $user->id)
            ->whereNull('archived_at')
            ->with(['fields', 'records'])
            ->withCount(['records', 'fields'])
            ->orderBy('updated_at', 'desc')
            ->get();

        $archivedCount = Workspace::where('user_id', $user->id)
            ->whereNotNull('archived_at')
            ->count();

        $workspaceSummaries = $activeWorkspaces->map(function (Workspace $workspace) use ($analyticsService) {
            $analysis = $analyticsService->analyze($workspace, $workspace->records);

            return [
                'id' => $workspace->id,
                'name' => $workspace->name,
                'description' => $workspace->description,
                'source_filename' => $workspace->source_filename,
                'domain' => $workspace->domain ?? 'general',
                'record_count' => $workspace->records_count ?? 0,
                'field_count' => $workspace->fields_count ?? 0,
                'health_score' => $analysis['health_score'],
                'completeness_pct' => $analysis['completeness_pct'],
                'duplicate_count' => $analysis['duplicate_count'],
                'created_at' => $workspace->created_at->toDateTimeString(),
                'updated_at' => $workspace->updated_at->toDateTimeString(),
            ];
        });

        $avgHealthScore = $workspaceSummaries->isNotEmpty()
            ? (int) round($workspaceSummaries->avg('health_score'))
            : 100;

        $totalActivityEvents = WorkspaceActivityLog::whereIn(
            'workspace_id',
            Workspace::where('user_id', $user->id)->select('id')
        )->count();

        $stats = [
            'total_workspaces' => $activeWorkspaces->count(),
            'archived_workspaces' => $archivedCount,
            'total_records' => $activeWorkspaces->sum('records_count'),
            'total_imports' => Import::where('user_id', $user->id)->count(),
            'completed_imports' => Import::where('user_id', $user->id)->where('status', 'completed')->count(),
            'avg_health_score' => $avgHealthScore,
            'total_activity_events' => $totalActivityEvents,
        ];

        $recentImports = Import::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->take(5)
            ->get()
            ->map(function ($import) {
                return [
                    'id' => $import->id,
                    'original_filename' => $import->original_filename,
                    'status' => $import->status,
                    'row_count' => $import->row_count ?? 0,
                    'created_at' => $import->created_at->toDateTimeString(),
                    'has_workspace' => $import->workspace_id !== null,
                    'workspace_id' => $import->workspace_id,
                ];
            });

        $recentActivity = WorkspaceActivityLog::with(['workspace:id,name', 'user:id,name'])
            ->whereIn('workspace_id', Workspace::where('user_id', $user->id)->select('id'))
            ->orderByDesc('created_at')
            ->take(10)
            ->get()
            ->map(fn ($log) => [
                'id' => $log->id,
                'workspace_id' => $log->workspace_id,
                'workspace_name' => $log->workspace?->name ?? 'Workspace',
                'action' => $log->action,
                'summary' => $log->summary,
                'user_name' => $log->user?->name ?? 'System',
                'created_at' => $log->created_at->toDateTimeString(),
            ]);

        return Inertia::render('Dashboard', [
            'stats' => $stats,
            'recentWorkspaces' => $workspaceSummaries->take(6)->values(),
            'workspaceDistribution' => $workspaceSummaries->take(6)->map(fn ($w) => [
                'id' => $w['id'],
                'name' => $w['name'],
                'record_count' => $w['record_count'],
                'health_score' => $w['health_score'],
            ])->values(),
            'recentImports' => $recentImports,
            'recentActivity' => $recentActivity,
            'sampleTemplates' => SampleDatasetService::availableTemplates(),
        ]);
    }
}
