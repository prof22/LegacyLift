<?php

namespace App\Services;

use App\Models\Workspace;
use Illuminate\Support\Collection;

class WorkspaceAnalyticsService
{
    /**
     * Compute comprehensive analytics, Excel-style aggregations, data health, and duplicate detection.
     */
    public function analyze(Workspace $workspace, ?Collection $recordsOverride = null): array
    {
        $fields = $workspace->fields->sortBy('position')->values();
        $records = $recordsOverride ?? $workspace->records()->get();
        $recordCount = $records->count();
        $fieldCount = $fields->count();

        if ($recordCount === 0 || $fieldCount === 0) {
            return [
                'health_score' => 100,
                'completeness_pct' => 100,
                'missing_cells' => 0,
                'total_cells' => 0,
                'duplicate_count' => 0,
                'duplicate_record_ids' => [],
                'duplicate_groups' => [],
                'all_duplicate_member_ids' => [],
                'numeric_summaries' => [],
                'distributions' => [],
                'kanban_candidates' => $fields->where('data_type', 'text')->pluck('key')->values()->all(),
            ];
        }

        $totalCells = $recordCount * $fieldCount;
        $filledCells = 0;
        $typeViolations = 0;

        $numericBuckets = [];
        $categoryBuckets = [];
        $seenSignatures = [];
        $signatureGroups = [];
        $duplicateRecordIds = [];

        foreach ($fields as $field) {
            if (in_array($field->data_type, ['number', 'currency'], true)) {
                $numericBuckets[$field->key] = [
                    'key' => $field->key,
                    'label' => $field->label,
                    'data_type' => $field->data_type,
                    'values' => [],
                ];
            }
            if ($field->data_type === 'text') {
                $categoryBuckets[$field->key] = [
                    'key' => $field->key,
                    'label' => $field->label,
                    'counts' => [],
                ];
            }
        }

        foreach ($records as $record) {
            $data = is_array($record->data) ? $record->data : [];
            $signatureParts = [];

            foreach ($fields as $field) {
                $raw = $data[$field->key] ?? null;
                $val = is_string($raw) ? trim($raw) : $raw;
                $signatureParts[] = mb_strtolower((string) ($val ?? ''));

                if ($val !== null && $val !== '') {
                    $filledCells++;

                    if (isset($numericBuckets[$field->key])) {
                        $cleaned = str_replace([',', '$', '€', '£', ' '], '', (string) $val);
                        if (is_numeric($cleaned)) {
                            $numericBuckets[$field->key]['values'][] = (float) $cleaned;
                        } else {
                            $typeViolations++;
                        }
                    }

                    if (isset($categoryBuckets[$field->key])) {
                        $labelVal = (string) $val;
                        $categoryBuckets[$field->key]['counts'][$labelVal] = ($categoryBuckets[$field->key]['counts'][$labelVal] ?? 0) + 1;
                    }
                }
            }

            $signature = implode('|', $signatureParts);
            if (! isset($signatureGroups[$signature])) {
                $signatureGroups[$signature] = [];
            }
            $signatureGroups[$signature][] = $record;

            if (isset($seenSignatures[$signature])) {
                $duplicateRecordIds[] = $record->id;
            } else {
                $seenSignatures[$signature] = $record->id;
            }
        }

        $completenessPct = $totalCells > 0 ? (int) round(($filledCells / $totalCells) * 100) : 100;
        $duplicatePenalty = min(25, count($duplicateRecordIds) * 3);
        $typePenalty = $totalCells > 0 ? (int) round(($typeViolations / $totalCells) * 40) : 0;
        $healthScore = max(0, min(100, $completenessPct - $duplicatePenalty - $typePenalty));

        $numericSummaries = [];
        foreach ($numericBuckets as $bucket) {
            $vals = $bucket['values'];
            $count = count($vals);
            if ($count > 0) {
                $sum = array_sum($vals);
                $numericSummaries[] = [
                    'key' => $bucket['key'],
                    'label' => $bucket['label'],
                    'data_type' => $bucket['data_type'],
                    'count' => $count,
                    'sum' => round($sum, 2),
                    'avg' => round($sum / $count, 2),
                    'min' => round(min($vals), 2),
                    'max' => round(max($vals), 2),
                ];
            }
        }

        $distributions = [];
        $kanbanCandidates = [];
        foreach ($categoryBuckets as $bucket) {
            $counts = $bucket['counts'];
            $distinctCount = count($counts);
            if ($distinctCount >= 2 && $distinctCount <= 12) {
                arsort($counts);
                $topItems = array_slice($counts, 0, 8, true);
                $items = [];
                foreach ($topItems as $value => $cnt) {
                    $items[] = [
                        'value' => (string) $value,
                        'count' => $cnt,
                        'pct' => (int) round(($cnt / $recordCount) * 100),
                    ];
                }
                $distributions[] = [
                    'key' => $bucket['key'],
                    'label' => $bucket['label'],
                    'items' => $items,
                ];
            }
            if ($distinctCount >= 2 && $distinctCount <= 8) {
                $kanbanCandidates[] = $bucket['key'];
            }
        }

        $duplicateGroups = [];
        $allDuplicateMemberIds = [];
        $displayFieldKey = $fields->firstWhere('is_display', true)?->key ?? $fields->first()?->key;

        foreach ($signatureGroups as $groupRecords) {
            if (count($groupRecords) < 2) {
                continue;
            }
            $items = [];
            foreach ($groupRecords as $idx => $rec) {
                $allDuplicateMemberIds[] = $rec->id;
                $items[] = [
                    'id' => $rec->id,
                    'data' => $rec->data,
                    'created_at' => $rec->created_at?->toDateTimeString(),
                    'is_original' => $idx === 0,
                ];
            }
            $firstData = $groupRecords[0]->data ?? [];
            $groupLabel = $displayFieldKey && ! empty($firstData[$displayFieldKey])
                ? (string) $firstData[$displayFieldKey]
                : 'Record #'.$groupRecords[0]->id;

            $duplicateGroups[] = [
                'label' => $groupLabel,
                'count' => count($groupRecords),
                'records' => $items,
            ];
        }

        return [
            'health_score' => $healthScore,
            'completeness_pct' => $completenessPct,
            'missing_cells' => $totalCells - $filledCells,
            'total_cells' => $totalCells,
            'duplicate_count' => count($duplicateRecordIds),
            'duplicate_record_ids' => $duplicateRecordIds,
            'duplicate_groups' => $duplicateGroups,
            'all_duplicate_member_ids' => $allDuplicateMemberIds,
            'numeric_summaries' => $numericSummaries,
            'distributions' => array_slice($distributions, 0, 4),
            'kanban_candidates' => $kanbanCandidates ?: $fields->where('data_type', 'text')->pluck('key')->take(3)->values()->all(),
        ];
    }
}
