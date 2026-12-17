<?php
declare(strict_types=1);

/**
 * Creates all Mongo collections' indexes + runs small idempotent data
 * back-fills. Safe to re-run.
 * Usage: php backend/database/migrate.php
 */

require_once is_file(__DIR__ . '/../config/database.php')
    ? __DIR__ . '/../config/database.php'
    : __DIR__ . '/../config/database.recover.php';
require_once __DIR__ . '/../models/Collections.php';

echo "Connecting to " . MONGODB_DB . " ...\n";

try {
    // ── Data migrations (run before ensureIndexes so a changed unique index
    //    is rebuilt on already-consistent data) ─────────────────────────────
    $appts = DB::collection(Collections::APPOINTMENTS);

    // slot_locked: scopes the uniq_active_doctor_slot index to bookings that
    // actually reserve a numbered slot. Existing non-emergency bookings keep
    // the guarantee; emergencies opt out (they're fitted in on top).
    $locked = $appts->updateMany(
        ['slot_locked' => ['$exists' => false], 'type' => ['$ne' => 'emergency']],
        ['$set' => ['slot_locked' => true]]
    );
    $unlocked = $appts->updateMany(
        ['type' => 'emergency', 'slot_locked' => ['$ne' => false]],
        ['$set' => ['slot_locked' => false]]
    );
    echo "  ✔ appointments.slot_locked: {$locked->getModifiedCount()} locked, {$unlocked->getModifiedCount()} emergency unlocked\n";

    // Drop uniq_active_doctor_slot if it predates the slot_locked filter, so
    // ensureIndexes() can recreate it with the new partialFilterExpression
    // (Mongo won't silently change an existing index's options).
    foreach ($appts->listIndexes() as $ix) {
        if ($ix->getName() !== 'uniq_active_doctor_slot') {
            continue;
        }
        $pfe = json_encode($ix['partialFilterExpression'] ?? null);
        if (!str_contains((string) $pfe, 'slot_locked')) {
            $appts->dropIndex('uniq_active_doctor_slot');
            echo "  ✔ dropped stale uniq_active_doctor_slot (rebuilding with slot_locked filter)\n";
        }
    }

    // ── Indexes ──────────────────────────────────────────────────────────────
    $log = Collections::ensureIndexes();
    foreach ($log as $line) {
        echo "  ✔ {$line}\n";
    }
    echo "Done.\n";
} catch (\Throwable $e) {
    fwrite(STDERR, "Migration failed: " . $e->getMessage() . "\n");
    fwrite(STDERR, "Check backend/.env → MONGODB_URI (Atlas connection string) is correct and reachable.\n");
    exit(1);
}
