<?php
declare(strict_types=1);

/**
 * Idempotently seeds (or updates with --update) the admin account using
 * ADMIN_NAME, ADMIN_USERNAME, and ADMIN_PASSWORD from backend/.env.
 * Usage:
 *   php backend/database/seed_admin.php
 *   php backend/database/seed_admin.php --update   # updates existing admin password/name from .env
 */

require_once is_file(__DIR__ . '/../config/database.php')
    ? __DIR__ . '/../config/database.php'
    : __DIR__ . '/../config/database.recover.php';
require_once __DIR__ . '/../models/Collections.php';
require_once __DIR__ . '/../includes/Auth.php';

$adminName = trim((string) env('ADMIN_NAME', 'Administrator'));
$username = strtolower(trim((string) env('ADMIN_USERNAME', 'admin')));
$password = (string) env('ADMIN_PASSWORD', 'admin12345');
$forceUpdate = in_array('--update', $argv ?? [], true);

if ($username === '' || strlen($password) < 8) {
    fwrite(STDERR, "Error: ADMIN_USERNAME must be non-empty and ADMIN_PASSWORD must be at least 8 characters in backend/.env\n");
    exit(1);
}

$admins = DB::collection(Collections::ADMINS);
$existing = $admins->findOne(['email' => $username]);
$now = new \MongoDB\BSON\UTCDateTime();

if ($existing) {
    if ($forceUpdate) {
        $admins->updateOne(
            ['_id' => $existing['_id']],
            ['$set' => [
                'name' => $adminName,
                'password_hash' => Auth::hashPassword($password),
                'updated_at' => $now,
            ]]
        );
        echo "Updated admin account '{$username}' ({$adminName}) from backend/.env.\n";
    } else {
        echo "Admin account '{$username}' already exists. Run with --update to sync password/name from backend/.env.\n";
    }
    exit(0);
}

$admins->insertOne([
    'name' => $adminName,
    'email' => $username,
    'password_hash' => Auth::hashPassword($password),
    'role' => 'admin',
    'created_at' => $now,
]);

echo "Seeded admin account — username: {$username} ({$adminName})\n";
