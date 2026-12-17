<?php
declare(strict_types=1);

/**
 * Idempotently seeds the default admin account.
 * Usage: php backend/database/seed_admin.php
 */

require_once is_file(__DIR__ . '/../config/database.php')
    ? __DIR__ . '/../config/database.php'
    : __DIR__ . '/../config/database.recover.php';
require_once __DIR__ . '/../models/Collections.php';
require_once __DIR__ . '/../includes/Auth.php';

$username = 'admin';
$password = 'admin12345';

$admins = DB::collection(Collections::ADMINS);
$existing = $admins->findOne(['email' => $username]);

if ($existing) {
    echo "Admin account '{$username}' already exists.\n";
    exit(0);
}

$admins->insertOne([
    'name' => 'Administrator',
    'email' => $username,
    'password_hash' => Auth::hashPassword($password),
    'role' => 'admin',
    'created_at' => new \MongoDB\BSON\UTCDateTime(),
]);

echo "Seeded admin account — username: {$username} / password: {$password}\n";
