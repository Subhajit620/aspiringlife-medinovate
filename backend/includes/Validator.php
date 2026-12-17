<?php
declare(strict_types=1);

require_once __DIR__ . '/Response.php';

/** Minimal request-body validation + sanitization (no framework needed for this API surface). */
final class Validator
{
    /** Reads + decodes the JSON body once per request. */
    public static function body(): array
    {
        static $cached = null;
        if ($cached !== null) {
            return $cached;
        }
        $raw = file_get_contents('php://input') ?: '';
        $decoded = json_decode($raw, true);
        $cached = is_array($decoded) ? $decoded : [];
        return $cached;
    }

    /**
     * Ensures every key in $required exists and is non-empty in $data.
     * Aborts the request with 422 if anything is missing.
     */
    public static function required(array $data, array $required): void
    {
        $missing = [];
        foreach ($required as $field) {
            $value = $data[$field] ?? null;
            if ($value === null || $value === '' || (is_string($value) && trim($value) === '')) {
                $missing[] = $field;
            }
        }
        if ($missing) {
            Response::error('Missing required field(s): ' . implode(', ', $missing), 422, ['missing' => $missing]);
        }
    }

    public static function str(array $data, string $key, string $default = ''): string
    {
        $v = $data[$key] ?? $default;
        return is_string($v) ? trim($v) : $default;
    }

    /** Strips tags and encodes for safe storage/echoing — defends against stored XSS. */
    public static function cleanStr(array $data, string $key, string $default = ''): string
    {
        return htmlspecialchars(strip_tags(self::str($data, $key, $default)), ENT_QUOTES, 'UTF-8');
    }

    public static function int(array $data, string $key, int $default = 0): int
    {
        return isset($data[$key]) && is_numeric($data[$key]) ? (int) $data[$key] : $default;
    }

    public static function float(array $data, string $key, float $default = 0.0): float
    {
        return isset($data[$key]) && is_numeric($data[$key]) ? (float) $data[$key] : $default;
    }

    public static function bool(array $data, string $key, bool $default = false): bool
    {
        return isset($data[$key]) ? filter_var($data[$key], FILTER_VALIDATE_BOOLEAN) : $default;
    }

    public static function isEmail(string $v): bool
    {
        return filter_var($v, FILTER_VALIDATE_EMAIL) !== false;
    }

    /** Accepts 10-15 digit mobile numbers, optionally with a leading +. */
    public static function isMobile(string $v): bool
    {
        return (bool) preg_match('/^\+?\d{10,15}$/', $v);
    }

    public static function isMongoId(string $v): bool
    {
        return (bool) preg_match('/^[a-f0-9]{24}$/i', $v);
    }

    public static function objectId(string $v): \MongoDB\BSON\ObjectId
    {
        if (!self::isMongoId($v)) {
            Response::error('Invalid id: ' . $v, 422);
        }
        return new \MongoDB\BSON\ObjectId($v);
    }
}
