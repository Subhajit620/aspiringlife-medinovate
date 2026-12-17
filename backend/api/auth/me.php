<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

if (!Auth::check()) {
    Response::unauthorized();
}

Response::ok([
    'role' => Auth::role(),
    'user_id' => Auth::userId(),
    'name' => Auth::name(),
    'csrf_token' => Auth::csrfToken(),
]);
