<?php

namespace App\Services;

class DataQualityAnalyzer
{
    public function analyze(array $rows, array $headers): array
    {
        $warnings = [];
        if (in_array('', $headers, true) || array_filter($headers, fn ($header) => str_starts_with($header, 'column_'))) {
            $warnings['missing_headers'] = ['count' => 1, 'message' => 'One or more source headers were blank and received generated labels.'];
        }
        if (count($headers) !== count(array_unique($headers))) {
            $warnings['duplicate_headers'] = ['count' => 1, 'message' => 'Duplicate headers were renamed to keep field keys unique.'];
        }

        // Check for empty rows
        $emptyRowCount = 0;
        foreach ($rows as $row) {
            $isEmpty = true;
            foreach ($row as $value) {
                if ($value !== '' && $value !== null) {
                    $isEmpty = false;
                    break;
                }
            }
            if ($isEmpty) {
                $emptyRowCount++;
            }
        }

        if ($emptyRowCount > 0) {
            $warnings['empty_rows'] = [
                'count' => $emptyRowCount,
                'message' => "$emptyRowCount empty row(s) detected",
            ];
        }

        // Check for potential duplicate rows
        $duplicateCount = 0;
        $seen = [];
        foreach ($rows as $row) {
            $key = json_encode($row);
            if (isset($seen[$key])) {
                $duplicateCount++;
            }
            $seen[$key] = true;
        }

        if ($duplicateCount > 0) {
            $warnings['duplicate_rows'] = [
                'count' => $duplicateCount,
                'message' => "$duplicateCount potential duplicate row(s) detected",
            ];
        }

        $emptyCells = 0;
        foreach ($rows as $row) {
            foreach ($headers as $header) {
                if (($row[$header] ?? '') === '') {
                    $emptyCells++;
                }
            }
        }
        if ($emptyCells > 0) {
            $warnings['empty_cells'] = ['count' => $emptyCells, 'message' => "$emptyCells empty cell(s) detected."];
        }

        // Check for inconsistent column values
        foreach ($headers as $header) {
            $valueCounts = [];
            foreach ($rows as $row) {
                $value = $row[$header] ?? '';
                if (! isset($valueCounts[$value])) {
                    $valueCounts[$value] = 0;
                }
                $valueCounts[$value]++;
            }

            // Flag columns with too many unique values (potential data entry issues)
            $totalNonEmpty = array_sum(array_filter($valueCounts, fn ($k) => $k !== '', ARRAY_FILTER_USE_KEY));
            if ($totalNonEmpty > 0) {
                $uniqueRatio = count($valueCounts) / $totalNonEmpty;
                if ($uniqueRatio > 0.9 && count($valueCounts) > 5) {
                    $warnings['high_cardinality_'.$header] = [
                        'count' => count($valueCounts),
                        'message' => "Column '{$header}' has high cardinality (many unique values)",
                    ];
                }
            }
        }

        return $warnings;
    }

    public function getSummary(array $warnings): string
    {
        if (empty($warnings)) {
            return 'No quality issues detected';
        }

        $issues = count($warnings);

        return "$issues potential quality issue(s) detected";
    }
}
