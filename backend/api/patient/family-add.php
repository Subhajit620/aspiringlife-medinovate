<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Body: { name, relation, age?, gender? }

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient');
Auth::verifyCsrf();

$body = Validator::body();
Validator::required($body, ['name', 'relation']);

$col = DB::collection(Collections::FAMILY_MEMBERS);

// A patient with 20 "family members" is either testing or something's
// wrong — a small sane cap keeps the list usable and blocks abuse.
if ($col->countDocuments(['patient_id' => Auth::userId()]) >= 20) {
    Response::error('You already have 20 family members saved — remove one before adding another.', 422);
}

$insert = $col->insertOne([
    'patient_id' => Auth::userId(),
    'name' => Validator::cleanStr($body, 'name'),
    'relation' => Validator::cleanStr($body, 'relation'),
    'age' => Validator::int($body, 'age', 0) ?: null,
    'gender' => Validator::cleanStr($body, 'gender'),
    'created_at' => new \MongoDB\BSON\UTCDateTime(),
]);

ActivityLogger::log('family_member_added', 'family_members', (string) $insert->getInsertedId());

Response::created(['id' => (string) $insert->getInsertedId()], 'Family member added');
