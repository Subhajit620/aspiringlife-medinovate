<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

// GET — role-aware: returns notifications addressed to the caller's own
// role+id (see appointments/book.php and update-status.php, which are what
// actually create these).

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient', 'doctor', 'admin');

$col = DB::collection(Collections::NOTIFICATIONS);

if (Auth::role() === 'admin') {
    $filter = ['recipient_role' => 'admin'];
} else {
    $filter = ['recipient_role' => Auth::role(), 'recipient_id' => Auth::userId()];
}

$cursor = $col->find($filter, ['sort' => ['created_at' => -1], 'limit' => 100]);

$notifications = array_map(function ($n) {
    $n['id'] = (string) $n['_id'];
    unset($n['_id']);
    $n['created_at'] = isset($n['created_at']) ? $n['created_at']->toDateTime()->format(DATE_ATOM) : null;
    return $n;
}, $cursor->toArray());

Response::ok([
    'notifications' => $notifications,
    'unread' => $col->countDocuments([...$filter, 'is_read' => false]),
]);
