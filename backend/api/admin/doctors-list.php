<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// Admin-only: unlike the public /api/doctors/list.php, this includes
// unverified and deactivated doctors so the admin can act on them.

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('admin');

$filter = [];
if (isset($_GET['is_verified'])) {
    $filter['is_verified'] = filter_var($_GET['is_verified'], FILTER_VALIDATE_BOOLEAN);
}
if (isset($_GET['is_active'])) {
    $filter['is_active'] = filter_var($_GET['is_active'], FILTER_VALIDATE_BOOLEAN);
}

$page = max(1, (int) ($_GET['page'] ?? 1));
$limit = min(200, max(1, (int) ($_GET['limit'] ?? 50)));

$cursor = DB::collection(Collections::DOCTORS)->find($filter, [
    'sort' => ['name' => 1],
    'skip' => ($page - 1) * $limit,
    'limit' => $limit,
    'projection' => ['password_hash' => 0],
]);

$doctors = array_map(function ($d) {
    $d['id'] = (string) $d['_id'];
    unset($d['_id']);
    return $d;
}, $cursor->toArray());

$total = DB::collection(Collections::DOCTORS)->countDocuments($filter);

Response::ok(['doctors' => $doctors, 'page' => $page, 'total' => $total, 'total_pages' => (int) ceil($total / $limit)]);
