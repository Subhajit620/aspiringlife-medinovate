<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';

// GET only — hand the SPA a token to echo back as X-CSRF-Token on POST/PUT/DELETE.
if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Response::ok(['csrf_token' => Auth::csrfToken()]);
