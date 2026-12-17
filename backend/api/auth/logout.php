<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

if (Auth::check()) {
    ActivityLogger::log('logout', Auth::role() ?? '', Auth::userId() ?? '');
}
Auth::logout();

Response::ok([], 'Logged out');
