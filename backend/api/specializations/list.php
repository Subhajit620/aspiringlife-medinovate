<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

$filter = ['is_active' => true];
$departmentId = $_GET['department_id'] ?? '';
if ($departmentId !== '' && Validator::isMongoId($departmentId)) {
    $filter['department_id'] = $departmentId;
}

$specializations = DB::collection(Collections::SPECIALIZATIONS)
    ->find($filter, ['sort' => ['name' => 1]])
    ->toArray();

$out = array_map(fn ($s) => [
    'id' => (string) $s['_id'],
    'slug' => $s['slug'],
    'name' => $s['name'],
    'department_id' => $s['department_id'],
], $specializations);

Response::ok(['specializations' => $out]);
