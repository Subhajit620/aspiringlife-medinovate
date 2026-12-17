<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('admin');

$page = max(1, (int) ($_GET['page'] ?? 1));
$limit = min(100, max(1, (int) ($_GET['limit'] ?? 20)));

$col = DB::collection(Collections::CONTACT_MESSAGES);
$cursor = $col->find([], [
    'sort' => ['created_at' => -1],
    'skip' => ($page - 1) * $limit,
    'limit' => $limit,
]);

$messages = array_map(function ($m) {
    $m['id'] = (string) $m['_id'];
    unset($m['_id']);
    $m['created_at'] = isset($m['created_at']) ? $m['created_at']->toDateTime()->format(DATE_ATOM) : null;
    return $m;
}, $cursor->toArray());

Response::ok([
    'messages' => $messages,
    'total' => $col->countDocuments([]),
    'unread' => $col->countDocuments(['is_read' => false]),
]);
