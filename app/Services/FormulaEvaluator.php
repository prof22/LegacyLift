<?php

namespace App\Services;

use InvalidArgumentException;

/**
 * Safe recursive-descent arithmetic expression evaluator for user-defined
 * computing patterns (e.g. "ca_score * 0.3 + exam_score * 0.7", "qty * price").
 * Never uses eval().
 */
class FormulaEvaluator
{
    private array $tokens = [];

    private int $pos = 0;

    /**
     * Evaluate a formula string against a record's associative data array.
     */
    public function evaluate(string $expression, array $variables): float
    {
        $this->tokens = $this->tokenize($expression, $variables);
        $this->pos = 0;

        if (empty($this->tokens)) {
            throw new InvalidArgumentException('Formula expression cannot be empty.');
        }

        $result = $this->parseExpression();

        if ($this->pos < count($this->tokens)) {
            throw new InvalidArgumentException('Unexpected token in formula near: '.$this->tokens[$this->pos]['raw']);
        }

        return round($result, 2);
    }

    /**
     * Compute a grade letter from a numeric score and a grade scale string like
     * "A:70, B:60, C:50, D:40, E:30, F:0" or range format "A:70-100, B:60-69, C:50-59, D:40-49, E:30-39, F:0-29".
     */
    public function computeGrade(float $score, string $scalePattern = 'A:70, B:60, C:50, D:40, E:30, F:0'): string
    {
        $tiers = [];
        foreach (explode(',', $scalePattern) as $part) {
            $pieces = array_map('trim', explode(':', $part));
            if (count($pieces) === 2) {
                $bound = trim(explode('-', $pieces[1])[0]);
                if (is_numeric($bound)) {
                    $tiers[] = ['grade' => $pieces[0], 'min' => (float) $bound];
                }
            }
        }

        usort($tiers, fn ($a, $b) => $b['min'] <=> $a['min']);

        foreach ($tiers as $tier) {
            if ($score >= $tier['min']) {
                return $tier['grade'];
            }
        }

        return $tiers ? end($tiers)['grade'] : 'N/A';
    }

    private function tokenize(string $expression, array $variables): array
    {
        $tokens = [];
        $len = strlen($expression);
        $i = 0;

        while ($i < $len) {
            $ch = $expression[$i];

            if (ctype_space($ch)) {
                $i++;
                continue;
            }

            if (in_array($ch, ['+', '-', '*', '/', '(', ')'], true)) {
                $tokens[] = ['type' => $ch, 'raw' => $ch];
                $i++;
                continue;
            }

            if (ctype_digit($ch) || $ch === '.') {
                $numStr = '';
                while ($i < $len && (ctype_digit($expression[$i]) || $expression[$i] === '.')) {
                    $numStr .= $expression[$i];
                    $i++;
                }
                if (! is_numeric($numStr)) {
                    throw new InvalidArgumentException("Invalid number in formula: {$numStr}");
                }
                $tokens[] = ['type' => 'num', 'val' => (float) $numStr, 'raw' => $numStr];
                continue;
            }

            if (ctype_alpha($ch) || $ch === '_') {
                $ident = '';
                while ($i < $len && (ctype_alnum($expression[$i]) || $expression[$i] === '_')) {
                    $ident .= $expression[$i];
                    $i++;
                }
                $rawVal = $variables[$ident] ?? 0;
                $cleaned = str_replace([',', '$', '€', '£', ' '], '', (string) $rawVal);
                $numVal = is_numeric($cleaned) ? (float) $cleaned : 0.0;
                $tokens[] = ['type' => 'num', 'val' => $numVal, 'raw' => $ident];
                continue;
            }

            throw new InvalidArgumentException("Unsupported character '{$ch}' in formula.");
        }

        return $tokens;
    }

    private function parseExpression(): float
    {
        $left = $this->parseTerm();

        while ($this->pos < count($this->tokens) && in_array($this->tokens[$this->pos]['type'], ['+', '-'], true)) {
            $op = $this->tokens[$this->pos]['type'];
            $this->pos++;
            $right = $this->parseTerm();
            $left = $op === '+' ? $left + $right : $left - $right;
        }

        return $left;
    }

    private function parseTerm(): float
    {
        $left = $this->parseFactor();

        while ($this->pos < count($this->tokens) && in_array($this->tokens[$this->pos]['type'], ['*', '/'], true)) {
            $op = $this->tokens[$this->pos]['type'];
            $this->pos++;
            $right = $this->parseFactor();
            if ($op === '/') {
                $left = $right == 0.0 ? 0.0 : $left / $right;
            } else {
                $left = $left * $right;
            }
        }

        return $left;
    }

    private function parseFactor(): float
    {
        if ($this->pos >= count($this->tokens)) {
            throw new InvalidArgumentException('Unexpected end of formula.');
        }

        $tok = $this->tokens[$this->pos];

        if ($tok['type'] === '-') {
            $this->pos++;

            return -$this->parseFactor();
        }

        if ($tok['type'] === '+') {
            $this->pos++;

            return $this->parseFactor();
        }

        if ($tok['type'] === '(') {
            $this->pos++;
            $val = $this->parseExpression();
            if ($this->pos >= count($this->tokens) || $this->tokens[$this->pos]['type'] !== ')') {
                throw new InvalidArgumentException('Mismatched parentheses in formula.');
            }
            $this->pos++;

            return $val;
        }

        if ($tok['type'] === 'num') {
            $this->pos++;

            return $tok['val'];
        }

        throw new InvalidArgumentException('Unexpected token in formula: '.$tok['raw']);
    }
}
