<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient');

$cursor = DB::collection(Collections::FAMILY_MEMBERS)->find(
    ['patient_id' => Auth::userId()],
    ['sort' => ['created_at' => 1]]
);

$members = array_map(function ($m) {
    $m['id'] = (string) $m['_id'];
    unset($m['_id'], $m['patient_id']);
    return $m;
}, $cursor->toArray());

Response::ok(['members' => $members]);
