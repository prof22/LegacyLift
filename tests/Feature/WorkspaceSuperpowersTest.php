<?php

namespace Tests\Feature;

use App\Models\Import;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceActivityLog;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class WorkspaceSuperpowersTest extends TestCase
{
    use RefreshDatabase;

    public function test_dashboard_renders_with_health_audit_and_sample_templates(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->get(route('dashboard'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Dashboard')
                ->has('stats.avg_health_score')
                ->has('stats.total_activity_events')
                ->has('sampleTemplates', 8)
            );
    }

    public function test_user_can_launch_sample_workspace_template_and_log_activity(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user)
            ->post(route('imports.sample', 'inventory'));

        $workspace = Workspace::firstOrFail();
        $response->assertRedirect(route('workspaces.records.index', $workspace->id));
        $this->assertSame('Retail Inventory & Stock', $workspace->name);
        $this->assertSame(10, $workspace->records()->count());
        $this->assertSame(6, $workspace->fields()->count());

        $this->assertDatabaseHas('workspace_activity_logs', [
            'workspace_id' => $workspace->id,
            'user_id' => $user->id,
            'action' => 'workspace_created',
        ]);
    }

    public function test_inline_cell_update_validates_type_and_creates_audit_log(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('imports.sample', 'inventory'));
        $workspace = Workspace::firstOrFail();
        $record = $workspace->records()->firstOrFail();

        // Invalid numeric value should fail validation
        $this->actingAs($user)
            ->patch(route('workspaces.records.cell', [$workspace->id, $record->id]), [
                'field_key' => 'stock_qty',
                'value' => 'not-a-number',
            ])
            ->assertSessionHasErrors('value');

        // Valid inline edit succeeds and logs cell_updated
        $this->actingAs($user)
            ->patch(route('workspaces.records.cell', [$workspace->id, $record->id]), [
                'field_key' => 'status',
                'value' => 'Reorder',
            ])
            ->assertRedirect();

        $this->assertSame('Reorder', $record->fresh()->data['status']);
        $this->assertDatabaseHas('workspace_activity_logs', [
            'workspace_id' => $workspace->id,
            'record_id' => $record->id,
            'action' => 'cell_updated',
        ]);
    }

    public function test_duplicate_detection_and_one_click_deduplication(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('imports.sample', 'hospital'));
        $workspace = Workspace::firstOrFail();

        // Duplicate an existing record
        $first = $workspace->records()->firstOrFail();
        $dup = $workspace->records()->create(['data' => $first->data]);
        $this->assertSame(11, $workspace->records()->count());

        // Verify duplicate_groups and all_duplicate_member_ids are surfaced for manual inspection
        $this->actingAs($user)
            ->get(route('workspaces.records.index', $workspace->id))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->where('analytics.duplicate_count', 1)
                ->has('analytics.duplicate_groups', 1)
                ->has('analytics.duplicate_groups.0.records', 2)
                ->has('analytics.all_duplicate_member_ids', 2)
            );

        // User can also manually delete a specific duplicate record
        $this->actingAs($user)
            ->delete(route('workspaces.records.destroy', [$workspace->id, $dup->id]))
            ->assertRedirect();
        $this->assertSame(10, $workspace->records()->count());

        // Re-create duplicate and test auto-deduplicate
        $workspace->records()->create(['data' => $first->data]);
        $this->assertSame(11, $workspace->records()->count());

        // Deduplicate endpoint removes the duplicate
        $this->actingAs($user)
            ->post(route('workspaces.records.deduplicate', $workspace->id))
            ->assertRedirect();

        $this->assertSame(10, $workspace->records()->count());
        $this->assertSame(
            1,
            WorkspaceActivityLog::where('workspace_id', $workspace->id)
                ->where('action', 'bulk_deleted')
                ->count()
        );
    }

    public function test_schema_evolution_adds_new_field_and_report_renders(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('imports.sample', 'school'));
        $workspace = Workspace::firstOrFail();

        $this->actingAs($user)
            ->post(route('workspaces.fields.store', $workspace->id), [
                'label' => 'Advisor Notes',
                'data_type' => 'text',
                'is_required' => false,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('workspace_fields', [
            'workspace_id' => $workspace->id,
            'key' => 'advisor_notes',
            'label' => 'Advisor Notes',
        ]);

        $this->actingAs($user)
            ->get(route('workspaces.report', $workspace->id))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Workspaces/Report')
                ->has('analytics.numeric_summaries')
            );
    }

    public function test_saved_views_bulk_update_row_clone_and_json_export(): void
    {
        $user = User::factory()->create();
        $this->actingAs($user)->post(route('imports.sample', 'inventory'));
        $workspace = Workspace::firstOrFail();
        $records = $workspace->records()->take(2)->get();

        // Save a named view
        $this->actingAs($user)
            ->post(route('workspaces.records.saved-views.store', $workspace->id), [
                'name' => 'Low Stock Items',
                'filter_field' => 'status',
                'filter_value' => 'Low Stock',
            ])
            ->assertRedirect();

        $this->assertCount(1, $workspace->fresh()->view_preferences['saved_views']);

        // Delete saved view
        $this->actingAs($user)
            ->delete(route('workspaces.records.saved-views.destroy', [$workspace->id, 0]))
            ->assertRedirect();

        $this->assertCount(0, $workspace->fresh()->view_preferences['saved_views']);

        // Bulk batch update
        $this->actingAs($user)
            ->patch(route('workspaces.records.bulk-update', $workspace->id), [
                'record_ids' => $records->pluck('id')->all(),
                'field_key' => 'status',
                'value' => 'Reorder',
            ])
            ->assertRedirect();

        $this->assertSame('Reorder', $records[0]->fresh()->data['status']);
        $this->assertSame('Reorder', $records[1]->fresh()->data['status']);
        $this->assertDatabaseHas('workspace_activity_logs', [
            'workspace_id' => $workspace->id,
            'action' => 'bulk_updated',
        ]);

        // Clone record
        $this->actingAs($user)
            ->post(route('workspaces.records.clone', [$workspace->id, $records[0]->id]))
            ->assertRedirect();

        $this->assertSame(11, $workspace->records()->count());

        // Export JSON
        $jsonResponse = $this->actingAs($user)
            ->get(route('workspaces.export-json', $workspace->id))
            ->assertOk();

        $decoded = json_decode($jsonResponse->streamedContent(), true);
        $this->assertSame($workspace->name, $decoded['workspace']['name']);
        $this->assertCount(11, $decoded['records']);
    }

    public function test_school_custom_result_formula_computation_and_cooperative_domain(): void
    {
        $user = User::factory()->create();

        // Launch school template
        $this->actingAs($user)->post(route('imports.sample', 'school'));
        $school = Workspace::firstOrFail();
        $this->assertSame('school', $school->domain);

        // Compute custom result pattern: ca_score * 0.3 + exam_score * 0.7 with grades (A:70, B:60, C:50, D:40, E:30, F:0)
        $this->actingAs($user)
            ->post(route('workspaces.compute-formula', $school->id), [
                'expression' => 'ca_score * 0.3 + exam_score * 0.7',
                'target_label' => 'Final Score',
                'grade_scale' => 'A:70, B:60, C:50, D:40, E:30, F:0',
                'save_grade' => true,
            ])
            ->assertRedirect();

        $this->assertDatabaseHas('workspace_fields', [
            'workspace_id' => $school->id,
            'key' => 'final_score',
        ]);
        $this->assertDatabaseHas('workspace_fields', [
            'workspace_id' => $school->id,
            'key' => 'final_score_grade',
        ]);

        // Chidi Nwosu: 82 * 0.3 + 78 * 0.7 = 24.6 + 54.6 = 79.2 -> A
        $chidi = $school->records()->first();
        $this->assertSame('79.2', $chidi->data['final_score']);
        $this->assertSame('A', $chidi->data['final_score_grade']);

        // Launch school tuition template and verify tuition_fee field
        $this->actingAs($user)->post(route('imports.sample', 'school_tuition'));
        $tuition = Workspace::where('name', 'School Tuition Fee Ledger')->firstOrFail();
        $this->assertDatabaseHas('workspace_fields', [
            'workspace_id' => $tuition->id,
            'key' => 'tuition_fee',
        ]);

        // Launch cooperative template & switch domain config
        $this->actingAs($user)->post(route('imports.sample', 'cooperative_agm'));
        $coop = Workspace::where('domain', 'cooperative')->firstOrFail();
        $this->assertSame(10, $coop->records()->count());

        $this->actingAs($user)
            ->patch(route('workspaces.domain-config', $coop->id), [
                'domain' => 'business',
            ])
            ->assertRedirect();

        $this->assertSame('business', $coop->fresh()->domain);

        // Launch hospitality & real estate templates
        $this->actingAs($user)->post(route('imports.sample', 'hospitality_bookings'))->assertRedirect();
        $this->assertDatabaseHas('workspaces', ['domain' => 'hospitality']);

        $this->actingAs($user)->post(route('imports.sample', 'realestate_leases'))->assertRedirect();
        $this->assertDatabaseHas('workspaces', ['domain' => 'realestate']);

        // Verify record show page returns fields as a proper JSON array (not associative object)
        $re = Workspace::where('domain', 'realestate')->firstOrFail();
        $rec = $re->records()->firstOrFail();
        $this->actingAs($user)
            ->get(route('workspaces.records.show', [$re->id, $rec->id]))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Workspaces/Records/Show')
                ->has('fields', 7)
                ->where('fields.0.key', 'unit_no')
            );
    }

    public function test_missing_workspace_name_stays_on_schema_and_auto_increment_works_with_type_changes(): void
    {
        $user = User::factory()->create();
        $import = Import::create([
            'user_id' => $user->id,
            'original_filename' => 'members.csv',
            'stored_path' => 'imports/members.csv',
            'status' => 'completed',
            'headers' => ['row_id', 'member_name', 'dues'],
            'original_headers' => ['Row ID', 'Member Name', 'Dues'],
            'data' => [
                ['row_id' => 'MEM-01', 'member_name' => 'Ada', 'dues' => '$1,200.50'],
                ['row_id' => '', 'member_name' => 'Ben', 'dues' => '500'],
            ],
            'row_count' => 2,
        ]);

        // Missing workspace_name returns validation error and does not create workspace
        $this->actingAs($user)
            ->from(route('imports.schema', $import->id))
            ->post(route('workspaces.store'), [
                'import_id' => $import->id,
                'workspace_name' => '',
                'fields' => [
                    ['key' => 'row_id', 'label' => 'Row ID', 'data_type' => 'text', 'is_required' => true, 'is_display' => true, 'is_auto_increment' => true],
                    ['key' => 'member_name', 'label' => 'Member Name', 'data_type' => 'text', 'is_required' => true, 'is_display' => true, 'is_auto_increment' => false],
                    ['key' => 'dues', 'label' => 'Dues', 'data_type' => 'currency', 'is_required' => false, 'is_display' => true, 'is_auto_increment' => false],
                ],
            ])
            ->assertRedirect(route('imports.schema', $import->id))
            ->assertSessionHasErrors('workspace_name');

        $this->assertSame(0, Workspace::count());

        // Valid workspace_name saves all rows even with changed data_type and auto-increment
        $this->actingAs($user)
            ->post(route('workspaces.store'), [
                'import_id' => $import->id,
                'workspace_name' => 'Member Ledger',
                'fields' => [
                    ['key' => 'row_id', 'label' => 'Row ID', 'data_type' => 'text', 'is_required' => true, 'is_display' => true, 'is_auto_increment' => true],
                    ['key' => 'member_name', 'label' => 'Member Name', 'data_type' => 'text', 'is_required' => true, 'is_display' => true, 'is_auto_increment' => false],
                    ['key' => 'dues', 'label' => 'Dues', 'data_type' => 'currency', 'is_required' => false, 'is_display' => true, 'is_auto_increment' => false],
                ],
            ])
            ->assertRedirect();

        $workspace = Workspace::firstOrFail();
        $this->assertSame(2, $workspace->records()->count());

        // Creating a new record with blank auto-increment row_id generates sequential 2 and accepts formatted currency
        $this->actingAs($user)
            ->post(route('workspaces.records.store', $workspace->id), [
                'row_id' => '',
                'member_name' => 'Chidi',
                'dues' => '$2,450.00',
            ])
            ->assertRedirect(route('workspaces.records.index', $workspace->id));

        $latest = $workspace->records()->orderByDesc('id')->firstOrFail();
        $this->assertSame('2', $latest->data['row_id']);
        $this->assertSame('2450.00', $latest->data['dues']);
    }
}
