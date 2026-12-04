<?php

namespace App\Services;

use App\Models\Import;
use Box\Spout\Common\Entity\Row;
use Box\Spout\Reader\Common\Creator\ReaderEntityFactory;
use Box\Spout\Reader\ReaderInterface;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

class SpreadsheetImportService
{
    protected const MAX_FILE_SIZE = 10 * 1024 * 1024;

    protected const MAX_ROWS = 2000;

    public function validate(UploadedFile $file): array
    {
        $errors = [];
        $extension = strtolower($file->getClientOriginalExtension());
        if ($file->getSize() > self::MAX_FILE_SIZE) {
            $errors[] = 'File size exceeds 10 MB limit.';
        }
        if (! in_array($extension, ['csv', 'xlsx'], true)) {
            $errors[] = 'Only CSV and XLSX files are allowed.';
        }
        if ($errors) {
            return $errors;
        }

        try {
            $parsed = $this->read($file->getRealPath(), $extension);
            if (! $parsed['headers']) {
                $errors[] = 'The first row must contain at least one column header.';
            }
            if ($parsed['total_rows'] > self::MAX_ROWS) {
                $errors[] = 'Maximum data row limit of 2,000 exceeded.';
            }
        } catch (Throwable $e) {
            report($e);
            $errors[] = 'The file could not be read. Check that it is a valid CSV or XLSX spreadsheet.';
        }

        return $errors;
    }

    public function parse(Import $import): array
    {
        $parsed = $this->parseFile(Storage::disk('private')->path($import->stored_path), $import->original_filename);
        $import->update([
            'status' => 'completed',
            'row_count' => $parsed['total_rows'],
            'headers' => $parsed['headers'],
            'original_headers' => $parsed['original_headers'],
            'data' => $parsed['all_rows'],
            'warnings' => $parsed['warnings'],
            'error_count' => count($parsed['warnings']),
        ]);

        return [
            'headers' => $parsed['headers'],
            'original_headers' => $parsed['original_headers'],
            'rows' => array_slice($parsed['all_rows'], 0, 20),
            'total_rows' => $parsed['total_rows'],
            'warnings' => $parsed['warnings'],
        ];
    }

    public function parseFile(string $path, string $filename): array
    {
        $extension = strtolower(pathinfo($filename, PATHINFO_EXTENSION));
        try {
            $parsed = $this->read($path, $extension);
            if (! $parsed['headers']) {
                throw new RuntimeException('The spreadsheet does not contain a header row.');
            }
            if ($parsed['total_rows'] > self::MAX_ROWS) {
                throw new RuntimeException('Maximum data row limit of 2,000 exceeded.');
            }

            $warnings = app(DataQualityAnalyzer::class)->analyze($parsed['all_rows'], $parsed['headers']);

            return [
                'headers' => $parsed['headers'],
                'original_headers' => $parsed['original_headers'],
                'all_rows' => $parsed['all_rows'],
                'rows' => array_slice($parsed['all_rows'], 0, 20),
                'total_rows' => $parsed['total_rows'],
                'warnings' => $warnings,
            ];
        } catch (Throwable $e) {
            throw $e;
        }
    }

    protected function read(string $path, string $extension): array
    {
        if (! in_array($extension, ['csv', 'xlsx'], true) || ! is_file($path)) {
            throw new RuntimeException('The uploaded spreadsheet is unavailable or has an unsupported format.');
        }
        $reader = $this->createReader($extension);
        $reader->open($path);
        try {
            foreach ($reader->getSheetIterator() as $sheet) {
                $headers = [];
                $originalHeaders = [];
                $rows = [];
                foreach ($sheet->getRowIterator() as $row) {
                    $values = $this->rowValues($row);
                    if (! $headers) {
                        $originalHeaders = array_map(fn ($value) => trim((string) $value), $values);
                        $headers = $this->normalizeHeaders($values);

                        continue;
                    }
                    if (count($rows) >= self::MAX_ROWS) {
                        // Keep scanning one additional data row only to report the actual limit violation.
                        return ['headers' => $headers, 'original_headers' => $originalHeaders, 'all_rows' => $rows, 'total_rows' => self::MAX_ROWS + 1];
                    }
                    $values = array_slice(array_pad($values, count($headers), null), 0, count($headers));
                    $data = [];
                    foreach ($headers as $index => $key) {
                        $data[$key] = $this->stringValue($values[$index] ?? null);
                    }
                    $rows[] = $data;
                }

                return ['headers' => $headers, 'original_headers' => $originalHeaders, 'all_rows' => $rows, 'total_rows' => count($rows)];
            }

            return ['headers' => [], 'original_headers' => [], 'all_rows' => [], 'total_rows' => 0];
        } finally {
            $reader->close();
        }
    }

    protected function rowValues(Row $row): array
    {
        return array_map(fn ($cell) => $cell->getValue(), $row->getCells());
    }

    protected function stringValue(mixed $value): string
    {
        if ($value === null) {
            return '';
        }
        if ($value instanceof \DateTimeInterface) {
            return $value->format('Y-m-d H:i:s');
        }

        return (string) $value;
    }

    protected function createReader(string $extension): ReaderInterface
    {
        return $extension === 'csv' ? ReaderEntityFactory::createCSVReader() : ReaderEntityFactory::createXLSXReader();
    }

    protected function normalizeHeaders(array $row): array
    {
        $headers = [];
        $seen = [];
        foreach ($row as $index => $value) {
            $label = trim((string) $value);
            $base = strtolower(preg_replace('/[^A-Za-z0-9]+/', '_', $label) ?? '');
            $base = trim($base, '_');
            if ($base === '') {
                $base = 'column_'.($index + 1);
            }
            if (preg_match('/^\d/', $base)) {
                $base = 'field_'.$base;
            }
            $key = $base;
            for ($suffix = 2; isset($seen[$key]); $suffix++) {
                $key = $base.'_'.$suffix;
            }
            $seen[$key] = true;
            $headers[] = $key;
        }

        return $headers;
    }
}
