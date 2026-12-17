<?php
declare(strict_types=1);

require_once is_file(__DIR__ . '/../config/database.php')
    ? __DIR__ . '/../config/database.php'
    : __DIR__ . '/../config/database.recover.php';
require_once __DIR__ . '/Response.php';

/**
 * Fixed-window rate limiter backed by a Mongo collection with a TTL index
 * (see database/seed.php) so old windows self-delete.
 *
 * Usage: RateLimiter::enforce('login:' . $mobile, 5, 300); // 5 attempts / 5 min
 */
final class RateLimiter
{
    public static function enforce(string $key, int $maxAttempts, int $windowSeconds): void
    {
        $col = DB::collection('rate_limits');
        $now = new \MongoDB\BSON\UTCDateTime();
        $windowStart = new \MongoDB\BSON\UTCDateTime((time() - $windowSeconds) * 1000);

        // Drop attempts outside the current window, then count what's left.
        $col->deleteMany(['key' => $key, 'at' => ['$lt' => $windowStart]]);
        $count = $col->countDocuments(['key' => $key]);

        if ($count >= $maxAttempts) {
            Response::error('Too many attempts. Please wait a few minutes and try again.', 429);
        }

        $col->insertOne(['key' => $key, 'at' => $now]);
    }

    /** Call on successful auth so a legitimate user isn't penalized by earlier failed tries. */
    public static function reset(string $key): void
    {
        DB::collection('rate_limits')->deleteMany(['key' => $key]);
    }
}
