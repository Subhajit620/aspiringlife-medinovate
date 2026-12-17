<?php
declare(strict_types=1);

/**
 * Idempotently seeds departments, specializations, doctors, and the default admin
 * from backend/database/seed_data/*.json.
 * Usage: php backend/database/seed.php
 */

require_once is_file(__DIR__ . '/../config/database.php')
    ? __DIR__ . '/../config/database.php'
    : __DIR__ . '/../config/database.recover.php';
require_once __DIR__ . '/../models/Collections.php';
require_once __DIR__ . '/../includes/Auth.php';

$seedDir = __DIR__ . '/seed_data';
$now = new \MongoDB\BSON\UTCDateTime();

// 1. Departments
$departmentsData = json_decode((string) file_get_contents($seedDir . '/departments.json'), true) ?: [];
$deptCol = DB::collection(Collections::DEPARTMENTS);
$deptIdBySlug = [];

foreach ($departmentsData as $dept) {
    $deptCol->updateOne(
        ['slug' => $dept['slug']],
        [
            '$set' => [
                'name' => $dept['name'],
                'icon' => $dept['icon'] ?? 'fa-stethoscope',
                'sort_order' => (int) ($dept['sort_order'] ?? 0),
                'updated_at' => $now,
            ],
            '$setOnInsert' => ['slug' => $dept['slug'], 'created_at' => $now],
        ],
        ['upsert' => true]
    );
    $doc = $deptCol->findOne(['slug' => $dept['slug']]);
    if ($doc) {
        $deptIdBySlug[$dept['slug']] = (string) $doc['_id'];
    }
}
echo "Seeded " . count($deptIdBySlug) . " departments.\n";

// 2. Specializations
$specsData = json_decode((string) file_get_contents($seedDir . '/specializations.json'), true) ?: [];
$specCol = DB::collection(Collections::SPECIALIZATIONS);
$specIdByName = [];

foreach ($specsData as $spec) {
    $deptId = $deptIdBySlug[$spec['department_slug'] ?? ''] ?? null;
    $specCol->updateOne(
        ['slug' => $spec['slug']],
        [
            '$set' => [
                'name' => $spec['name'],
                'department_slug' => $spec['department_slug'] ?? '',
                'department_id' => $deptId,
                'updated_at' => $now,
            ],
            '$setOnInsert' => ['slug' => $spec['slug'], 'created_at' => $now],
        ],
        ['upsert' => true]
    );
    $doc = $specCol->findOne(['slug' => $spec['slug']]);
    if ($doc) {
        $specIdByName[strtolower($spec['name'])] = (string) $doc['_id'];
    }
}
echo "Seeded " . count($specsData) . " specializations.\n";

// 3. Doctors (default password: Doctor@123)
$doctorsData = json_decode((string) file_get_contents($seedDir . '/doctors.json'), true) ?: [];
$docCol = DB::collection(Collections::DOCTORS);
$defaultDocHash = Auth::hashPassword('Doctor@123');
$insertedDocs = 0;

foreach ($doctorsData as $d) {
    $mobile = (string) ($d['mobile'] ?? '');
    if ($mobile === '') {
        continue;
    }
    $deptSlug = (string) ($d['department_slug'] ?? '');
    $deptId = $deptIdBySlug[$deptSlug] ?? null;
    $specId = $specIdByName[strtolower((string) ($d['specialization'] ?? ''))] ?? null;

    $res = $docCol->updateOne(
        ['mobile' => $mobile],
        [
            '$setOnInsert' => [
                'name' => $d['name'],
                'mobile' => $mobile,
                'password_hash' => $defaultDocHash,
                'qualification' => $d['qualification'] ?? '',
                'specialization' => $d['specialization'] ?? '',
                'department_slug' => $deptSlug,
                'department_id' => $deptId,
                'specialization_id' => $specId,
                'hospital' => $d['hospital'] ?? '',
                'city' => $d['city'] ?? '',
                'timing' => $d['timing'] ?? '',
                'days' => $d['days'] ?? '',
                'experience_years' => (int) ($d['experience_years'] ?? 0),
                'consultation_fee' => (float) ($d['consultation_fee'] ?? 0),
                'rating' => (float) ($d['rating'] ?? 4.5),
                'review_count' => (int) ($d['review_count'] ?? 0),
                'featured' => (bool) ($d['featured'] ?? false),
                'is_verified' => (bool) ($d['is_verified'] ?? true),
                'is_active' => (bool) ($d['is_active'] ?? true),
                'created_at' => $now,
            ],
        ],
        ['upsert' => true]
    );
    if ($res->getUpsertedCount() > 0) {
        $insertedDocs++;
    }
}
echo "Seeded {$insertedDocs} new doctors (total in seed file: " . count($doctorsData) . "). Default password: Doctor@123\n";

// 4. Default Admin (reads ADMIN_NAME, ADMIN_USERNAME, ADMIN_PASSWORD from backend/.env)
$adminName = trim((string) env('ADMIN_NAME', 'Administrator'));
$adminUsername = strtolower(trim((string) env('ADMIN_USERNAME', 'admin')));
$adminPassword = (string) env('ADMIN_PASSWORD', 'admin12345');

$adminsCol = DB::collection(Collections::ADMINS);
if (!$adminsCol->findOne(['email' => $adminUsername])) {
    $adminsCol->insertOne([
        'name' => $adminName,
        'email' => $adminUsername,
        'password_hash' => Auth::hashPassword($adminPassword),
        'role' => 'admin',
        'created_at' => $now,
    ]);
    echo "Seeded admin account — username: {$adminUsername} ({$adminName})\n";
} else {
    echo "Admin account '{$adminUsername}' already exists.\n";
}

echo "Seeding complete.\n";
