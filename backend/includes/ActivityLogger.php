<?php
declare(strict_types=1);

require_once is_file(__DIR__ . '/../config/database.php')
    ? __DIR__ . '/../config/database.php'
    : __DIR__ . '/../config/database.recover.php';
require_once __DIR__ . '/Auth.php';

/** Append-only audit trail — every state-changing action should log one entry. */
final class ActivityLogger
{
    public static function log(string $action, string $entity = '', string $entityId = '', array $meta = []): void
    {
        DB::collection('activity_logs')->insertOne([
            'action' => $action,
            'entity' => $entity,
            'entity_id' => $entityId,
            'actor_role' => Auth::role() ?? 'system',
            'actor_id' => Auth::userId() ?? '',
            'ip' => $_SERVER['REMOTE_ADDR'] ?? '',
            'meta' => $meta,
            'created_at' => new \MongoDB\BSON\UTCDateTime(),
        ]);
    }
}
