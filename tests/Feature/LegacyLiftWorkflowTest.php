<?php

namespace Tests\Feature;

use App\Models\Import;
use App\Models\User;
use App\Models\Workspace;
use App\Models\WorkspaceField;
use App\Models\WorkspaceRecord;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class LegacyLiftWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_private_import_routes_require_authentication(): void
    {
        $this->get(route('imports.create'))->assertRedirect(route('login'));
        $this->get(route('workspaces.index'))->assertRedirect(route('login'));
    }

    public function test_workspace_list_and_blank_or_duplicate_headers_are_reported(): void
    {
        Storage::fake('private');
        $user = User::factory()->create();
        $this->actingAs($user)->get(route('workspaces.index'))->assertInertia(fn ($page) => $page
            ->component('Workspaces/Index')->where('workspaces.total', 0)->where('totals.records', 0));
        $this->actingAs($user)->post(route('imports.store'), [
            'file' => UploadedFile::fake()->createWithContent('headers.csv', "Name,,Name\nAda,,Ada\n"),
        ])->assertRedirect();
        $import = Import::latest()->firstOrFail();
        $this->assertSame(['name', 'column_2', 'name_2'], $import->headers);
        $this->assertArrayHasKey('missing_headers', $import->warnings);
        $this->actingAs($user)->get(route('workspaces.index'))->assertInertia(fn ($page) => $page->component('Workspaces/Index'));
    }

    public function test_schema_review_returns_inferred_types_and_candidate_relationships(): void
    {
        $user = User::factory()->create();
        $import = Import::create([
            'user_id' => $user->id,
            'original_filename' => 'orders.csv',
            'stored_path' => 'imports/orders.csv',
            'status' => 'completed',
            'headers' => ['customer_id', 'customer_name', 'email', 'amount', 'order_date'],
            'original_headers' => ['Customer ID', 'Customer Name', 'Email', 'Amount', 'Order Date'],
            'data' => [
                ['customer_id' => '0001', 'customer_name' => 'Ada', 'email' => 'ada@example.test', 'amount' => '120.50', 'order_date' => '2025-01-10'],
                ['customer_id' => '0002', 'customer_name' => 'Ben', 'email' => 'ben@example.test', 'amount' => '99.00', 'order_date' => '2025-01-11'],
            ],
            'row_count' => 2,
        ]);
        $this->actingAs($user)->get(route('imports.schema', $import))->assertInertia(fn ($page) => $page
            ->where('fields.0.data_type', 'text')
            ->where('fields.2.data_type', 'email')
            ->where('fields.3.data_type', 'number')
            ->where('fields.4.data_type', 'date')
            ->has('relationships', 0));
    }

    public function test_csv_import_preserves_headers_and_leading_zeroes_and_generates_workspace(): void
    {
        Storage::fake('private');
        $user = User::factory()->create();
        $csv = "Student ID,Phone,Student ID,,Email\n0012,08012345678,duplicate,,a@example.test\n";
        $response = $this->actingAs($user)->post(route('imports.store'), [
            'file' => UploadedFile::fake()->createWithContent('students.csv', $csv),
        ]);
        $import = Import::firstOrFail();
        $this->assertSame(['student_id', 'phone', 'student_id_2', 'column_4', 'email'], $import->headers);
        $this->assertSame('0012', $import->data[0]['student_id']);
        $response->assertRedirect(route('imports.preview', $import));
        $this->actingAs($user)->get(route('imports.schema', $import))->assertInertia(fn ($page) => $page
            ->component('Imports/SchemaReview')->where('import.headers.0', 'student_id')->has('fields', 5));
        $fields = array_map(fn ($key) => ['key' => $key, 'label' => $key, 'data_type' => 'text', 'is_required' => false, 'is_display' => false], $import->headers);
        $this->actingAs($user)->post(route('workspaces.store'), ['import_id' => $import->id, 'workspace_name' => 'Students', 'fields' => $fields])->assertRedirect();
        $workspace = Workspace::firstOrFail();
        $this->assertDatabaseCount('workspace_records', 1);
        $this->assertSame('0012', $workspace->records()->first()->data['student_id']);
    }

    public function test_import_and_workspace_ownership_is_enforced(): void
    {
        $owner = User::factory()->create();
        $other = User::factory()->create();
        $import = Import::create(['user_id' => $owner->id, 'original_filename' => 'x.csv', 'stored_path' => 'imports/x.csv', 'status' => 'completed', 'headers' => ['name'], 'original_headers' => ['Name'], 'data' => [['name' => 'A']], 'row_count' => 1]);
        $workspace = Workspace::create(['user_id' => $owner->id, 'name' => 'Owned', 'status' => 'active']);
        $this->actingAs($other)->get(route('imports.schema', $import))->assertForbidden();
        $this->actingAs($other)->get(route('workspaces.show', $workspace))->assertNotFound();
        $this->actingAs($other)->get(route('workspaces.export', $workspace))->assertNotFound();
    }

    public function test_xlsx_import_is_parsed_and_workspace_records_support_crud_search_and_safe_export(): void
    {
        Storage::fake('private');
        $user = User::factory()->create();
        $fixture = base_path('storage/app/private/imports/5TjHBIla00aaE16Gd8ckN021zsRqRJhhxMVYb3DV.xlsx');
        $this->assertFileExists($fixture);
        $this->actingAs($user)->post(route('imports.store'), [
            'file' => new UploadedFile($fixture, 'students.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', null, true),
        ])->assertRedirect();
        $import = Import::latest()->firstOrFail();
        $this->assertNotEmpty($import->headers);
        $this->assertGreaterThan(0, $import->row_count);

        $workspace = Workspace::create(['user_id' => $user->id, 'name' => 'Records', 'status' => 'active']);
        WorkspaceField::create(['workspace_id' => $workspace->id, 'key' => 'name', 'label' => 'Name', 'data_type' => 'text', 'is_required' => true, 'position' => 1]);
        $this->actingAs($user)->post(route('workspaces.records.store', $workspace), ['name' => '=1+1'])->assertRedirect();
        $record = WorkspaceRecord::firstOrFail();
        $this->assertSame('=1+1', $record->data['name']);
        $this->actingAs($user)->get(route('workspaces.records.index', [$workspace->id, 'search' => '=1+1']))->assertInertia(fn ($page) => $page->where('records.total', 1));
        $this->actingAs($user)->put(route('workspaces.records.update', [$workspace, $record]), ['name' => 'Updated'])->assertRedirect();
        $this->assertSame('Updated', $record->fresh()->data['name']);
        $export = $this->actingAs($user)->get(route('workspaces.export', $workspace));
        $export->assertOk()->assertHeader('Content-Type', 'text/csv; charset=utf-8');
        $this->assertStringContainsString('Updated', $export->streamedContent());
        $this->actingAs($user)->delete(route('workspaces.records.destroy', [$workspace, $record]))->assertRedirect();
        $this->assertDatabaseCount('workspace_records', 0);
    }

    public function test_workspace_records_support_server_side_sort_page_size_and_bulk_delete(): void
    {
        $user = User::factory()->create();
        $workspace = Workspace::create(['user_id' => $user->id, 'name' => 'Sortables', 'status' => 'active']);
        WorkspaceField::create(['workspace_id' => $workspace->id, 'key' => 'name', 'label' => 'Name', 'data_type' => 'text', 'position' => 1]);
        $first = WorkspaceRecord::create(['workspace_id' => $workspace->id, 'data' => ['name' => 'Zebra']]);
        WorkspaceRecord::create(['workspace_id' => $workspace->id, 'data' => ['name' => 'Apple']]);

        $this->actingAs($user)->get(route('workspaces.records.index', [$workspace, 'sort' => 'name', 'direction' => 'asc', 'per_page' => 25, 'search' => 'a']))
            ->assertInertia(fn ($page) => $page->where('records.data.0.data.name', 'Apple')->where('per_page', 25)->where('sort', 'name'));
        $this->actingAs($user)->delete(route('workspaces.records.bulk-destroy', $workspace), ['record_ids' => [$first->id]])->assertRedirect();
        $this->assertDatabaseMissing('workspace_records', ['id' => $first->id]);
        $this->assertDatabaseCount('workspace_records', 1);
    }

    public function test_workspace_view_preferences_and_settings_are_saved_for_owner(): void
    {
        $user = User::factory()->create();
        $workspace = Workspace::create(['user_id' => $user->id, 'name' => 'Preferences', 'status' => 'active']);
        WorkspaceField::create(['workspace_id' => $workspace->id, 'key' => 'name', 'label' => 'Name', 'data_type' => 'text', 'position' => 1]);
        WorkspaceField::create(['workspace_id' => $workspace->id, 'key' => 'email', 'label' => 'Email', 'data_type' => 'email', 'position' => 2]);
        $this->actingAs($user)->patch(route('workspaces.records.view', $workspace), ['visible_fields' => ['name']])->assertRedirect();
        $this->assertSame(['visible_fields' => ['name']], $workspace->fresh()->view_preferences);
        $this->actingAs($user)->patch(route('workspaces.update', $workspace), ['name' => 'Renamed Workspace', 'description' => 'Team contacts'])->assertRedirect();
        $this->assertSame('Renamed Workspace', $workspace->fresh()->name);
    }

    public function test_workspace_can_be_duplicated_archived_and_restored(): void
    {
        $user = User::factory()->create();
        $workspace = Workspace::create(['user_id' => $user->id, 'name' => 'Source', 'status' => 'active']);
        WorkspaceField::create(['workspace_id' => $workspace->id, 'key' => 'name', 'label' => 'Name', 'data_type' => 'text', 'position' => 1]);
        WorkspaceRecord::create(['workspace_id' => $workspace->id, 'data' => ['name' => 'Ada']]);
        $this->actingAs($user)->post(route('workspaces.duplicate', $workspace))->assertRedirect();
        $copy = Workspace::where('name', 'Source (Copy)')->firstOrFail();
        $this->assertDatabaseHas('workspace_records', ['workspace_id' => $copy->id]);
        $this->actingAs($user)->patch(route('workspaces.archive', $workspace))->assertRedirect();
        $this->assertNotNull($workspace->fresh()->archived_at);
        $this->actingAs($user)->patch(route('workspaces.archive', $workspace))->assertRedirect();
        $this->assertNull($workspace->fresh()->archived_at);
    }

    public function test_csv_rows_can_be_appended_to_matching_workspace_fields(): void
    {
        Storage::fake('private');
        $user = User::factory()->create();
        $workspace = Workspace::create(['user_id' => $user->id, 'name' => 'Contacts', 'status' => 'active']);
        WorkspaceField::create(['workspace_id' => $workspace->id, 'key' => 'name', 'label' => 'Full Name', 'data_type' => 'text', 'position' => 1]);
        WorkspaceField::create(['workspace_id' => $workspace->id, 'key' => 'email', 'label' => 'Email', 'data_type' => 'email', 'position' => 2]);
        $this->actingAs($user)->post(route('workspaces.records.import', $workspace), [
            'file' => UploadedFile::fake()->createWithContent('new-contacts.csv', "Full Name,Email\nAda Lovelace,ada@example.test\n"),
        ])->assertRedirect();
        $this->assertDatabaseCount('workspace_records', 1);
        $this->assertSame('Ada Lovelace', $workspace->records()->first()->data['name']);
    }
}
