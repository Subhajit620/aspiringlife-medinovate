<?php
/**
 * Router script for PHP's built-in development server:
 *   php -S 0.0.0.0:8000 router.php   (same as `npm start`)
 *
 * Mirrors .htaccess:
 *  - Serves /backend/* directly (PHP executes API scripts)
 *  - Executes root *.html files through PHP so `<?php include 'partials/...' ?>`
 *    renders the shared topbar and navbar
 *  - Supports clean URLs (e.g. /doctors -> /doctors.html)
 *  - Lets the built-in server handle static assets (css, js, images, fonts)
 */
declare(strict_types=1);

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$docRoot = __DIR__;

// Normalize root request to index.html
if ($uriPath === '/' || $uriPath === '') {
    $uriPath = '/index.html';
}

// Dynamic XML sitemap & robots.txt
if ($uriPath === '/sitemap.xml') {
    require $docRoot . '/sitemap.php';
    return true;
}
if ($uriPath === '/robots.txt') {
    require $docRoot . '/robots.php';
    return true;
}

// SEO-friendly blog article route: /blog/<slug> -> blog-post.html?slug=<slug>
if (preg_match('#^/blog/([a-zA-Z0-9-]+)/?$#', $uriPath, $m)) {
    $_GET['slug'] = $m[1];
    header('Content-Type: text/html; charset=utf-8');
    chdir($docRoot);
    require $docRoot . '/blog-post.html';
    return true;
}

$fullPath = realpath($docRoot . $uriPath);

// Block path traversal outside docRoot
if ($fullPath !== false && !str_starts_with($fullPath, $docRoot)) {
    http_response_code(403);
    exit('Forbidden');
}

// Block direct web access to /partials/*, dotfiles, internal backend folders, and video-signaling
if (
    preg_match('#^/partials(/|$)#i', $uriPath)
    || preg_match('#^/backend/(config|database|includes|models|uploads|vendor)(/|$)#i', $uriPath)
    || preg_match('#^/video-signaling(/|$)#i', $uriPath)
    || preg_match('#(^|/)\.#', $uriPath)
) {
    http_response_code(403);
    exit('Forbidden');
}

// Clean URL mapping (e.g. /about-us -> /about-us.html)
if (($fullPath === false || !is_file($fullPath)) && !str_starts_with($uriPath, '/backend/')) {
    $candidate = realpath($docRoot . $uriPath . '.html');
    if ($candidate !== false && str_starts_with($candidate, $docRoot) && is_file($candidate)) {
        $fullPath = $candidate;
        $uriPath .= '.html';
    }
}

// Execute .html files through PHP so shared partials are included
if ($fullPath !== false && is_file($fullPath) && strtolower(pathinfo($fullPath, PATHINFO_EXTENSION)) === 'html') {
    header('Content-Type: text/html; charset=utf-8');
    chdir(dirname($fullPath));
    require $fullPath;
    return true;
}

// Let PHP's built-in server handle .php files and static assets directly
if ($fullPath !== false && is_file($fullPath)) {
    return false;
}

http_response_code(404);
echo '404 Not Found';
return true;
