<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

$departments = DB::collection(Collections::DEPARTMENTS)
    ->find(['is_active' => true], ['sort' => ['sort_order' => 1]])
    ->toArray();

$out = array_map(fn ($d) => [
    'id' => (string) $d['_id'],
    'slug' => $d['slug'],
    'name' => $d['name'],
    'icon' => $d['icon'],
], $departments);

Response::ok(['departments' => $out]);
