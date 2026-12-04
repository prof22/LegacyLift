<?php

namespace App\Services;

use Illuminate\Support\Str;

class ColumnInferenceService
{
    public function inferType(string $header, array $values): array
    {
        $type = 'text';
        $confidence = 'low';
        $explanation = 'Default type';

        // Empty column → text
        $nonEmptyValues = array_filter($values, fn ($v) => $v !== '' && $v !== null);
        $nonEmptyCount = count($nonEmptyValues);

        if ($nonEmptyCount === 0) {
            return [
                'type' => 'text',
                'confidence' => 'none',
                'explanation' => 'Column is empty',
            ];
        }

        // Phone detection
        if ($this->isPhoneLike($header)) {
            $phoneCount = 0;
            foreach ($nonEmptyValues as $value) {
                if ($this->looksLikePhone($value)) {
                    $phoneCount++;
                }
            }
            if ($phoneCount / $nonEmptyCount >= 0.8) {
                $type = 'phone';
                $confidence = 'high';
                $explanation = 'Header suggests phone and values resemble phone numbers';
            }
        }

        // Email detection
        if ($type === 'text') {
            $emailCount = 0;
            foreach ($nonEmptyValues as $value) {
                if (filter_var($value, FILTER_VALIDATE_EMAIL)) {
                    $emailCount++;
                }
            }
            if ($emailCount / $nonEmptyCount >= 0.8) {
                $type = 'email';
                $confidence = 'high';
                $explanation = 'Values match email format';
            }
        }

        // Boolean detection
        if ($type === 'text') {
            $trueCount = 0;
            $falseCount = 0;
            foreach ($nonEmptyValues as $value) {
                $lower = strtolower(trim($value));
                if (in_array($lower, ['true', 'yes', '1'])) {
                    $trueCount++;
                } elseif (in_array($lower, ['false', 'no', '0'])) {
                    $falseCount++;
                }
            }
            if ($trueCount + $falseCount === $nonEmptyCount && $trueCount > 0 && $falseCount > 0) {
                $type = 'boolean';
                $confidence = 'high';
                $explanation = 'Values are consistently true/false or yes/no';
            }
        }

        // Number detection
        if ($type === 'text') {
            if (preg_match('/(?:^|_)(?:id|code|phone|mobile|tel|account|reference|zip|postal)(?:_|$)/i', $header)) {
                return ['type' => 'text', 'confidence' => 'high', 'explanation' => 'Identifier-like columns remain text to preserve formatting and leading zeroes'];
            }
            $numberCount = 0;
            foreach ($nonEmptyValues as $value) {
                if (is_numeric(str_replace([',', '$', '€', '£', '¥'], '', (string) $value))) {
                    $numberCount++;
                }
            }
            if ($numberCount / $nonEmptyCount >= 0.95) {
                // Check for currency format
                $hasCurrency = false;
                foreach ($nonEmptyValues as $value) {
                    if (preg_match('/[$€£¥]/', $value)) {
                        $hasCurrency = true;
                        break;
                    }
                }
                if ($hasCurrency) {
                    $type = 'currency';
                    $explanation = 'Values are numeric with currency symbols';
                } else {
                    $type = 'number';
                    $explanation = 'Values parse as numbers';
                }
                $confidence = 'high';
            }
        }

        // Date detection
        if ($type === 'text') {
            $dateCount = 0;
            foreach ($nonEmptyValues as $value) {
                if ($this->looksLikeDate($value)) {
                    $dateCount++;
                }
            }
            if ($dateCount / $nonEmptyCount >= 0.8) {
                $type = 'date';
                $confidence = 'medium';
                $explanation = 'Values resemble date formats';
            }
        }

        return [
            'type' => $type,
            'confidence' => $confidence,
            'explanation' => $explanation,
        ];
    }

    /** Detect likely key columns without coercing identifier values to numbers. */
    public function inferRelationships(array $headers, array $rows): array
    {
        $relationships = [];
        $idFields = array_values(array_filter($headers, fn ($header) => preg_match('/(?:^|_)id$/', $header)));
        if (count($idFields) < 2) {
            return [];
        }

        foreach ($idFields as $source) {
            foreach ($idFields as $target) {
                if ($source === $target) {
                    continue;
                }
                $sourceEntity = preg_replace('/_id$/', '', $source);
                $targetEntity = preg_replace('/_id$/', '', $target);
                $sourceValues = array_filter(array_map(fn ($row) => trim((string) ($row[$source] ?? '')), $rows));
                $targetValues = array_filter(array_map(fn ($row) => trim((string) ($row[$target] ?? '')), $rows));
                $targetSet = array_fill_keys($targetValues, true);
                $matches = count(array_filter($sourceValues, fn ($value) => isset($targetSet[$value])));
                if (! $sourceValues || $matches / count($sourceValues) < 0.8) {
                    continue;
                }
                $relationships[] = [
                    'source_key' => $source,
                    'target_key' => $target,
                    'type' => 'belongs_to',
                    'confidence' => count($targetValues) < count($sourceValues) ? 'high' : 'medium',
                    'label' => ucfirst(str_replace('_', ' ', $sourceEntity)).' → '.ucfirst(str_replace('_', ' ', $targetEntity)),
                ];
            }
        }

        return collect($relationships)->unique(fn ($item) => $item['source_key'].'-'.$item['target_key'])->values()->all();
    }

    protected function isPhoneLike(string $header): bool
    {
        $lower = strtolower($header);

        return Str::contains($lower, ['phone', 'mobile', 'tel', 'cell']);
    }

    protected function looksLikePhone(string $value): bool
    {
        // Remove common phone formatting characters
        $cleaned = preg_replace('/[\s\-\(\)\+\.]/', '', $value);

        // Check if it looks like a phone number (10-15 digits)
        return preg_match('/^\d{10,15}$/', $cleaned) === 1;
    }

    protected function looksLikeDate(string $value): bool
    {
        // Try common date formats
        $formats = [
            'Y-m-d',
            'm/d/Y',
            'd/m/Y',
            'Y/m/d',
            'd-m-Y',
            'm-d-Y',
        ];

        foreach ($formats as $format) {
            $date = \DateTime::createFromFormat($format, $value);
            if ($date !== false && $date->format($format) === $value) {
                return true;
            }
        }

        return false;
    }
}
