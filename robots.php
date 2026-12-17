<?php
declare(strict_types=1);

/**
 * Dynamic robots.txt — managed directly by Admin from Global SEO Settings.
 * Accessible at /robots.txt.
 */

require_once __DIR__ . '/backend/config/config.php';
require_once is_file(__DIR__ . '/backend/config/database.php')
    ? __DIR__ . '/backend/config/database.php'
    : __DIR__ . '/backend/config/database.recover.php';
require_once __DIR__ . '/backend/models/Collections.php';

header('Content-Type: text/plain; charset=utf-8');

$scheme = requestScheme();
$host = $_SERVER['HTTP_HOST'] ?? 'localhost:8000';
$sitemapUrl = $scheme . '://' . $host . '/sitemap.xml';

$defaultTxt = "User-agent: *\nAllow: /\nDisallow: /admin-dashboard.html\nDisallow: /admin-login.html\nDisallow: /doctor-dashboard.html\nDisallow: /dashboard.html\nDisallow: /backend/\n\nSitemap: {$sitemapUrl}\n";

try {
    $doc = DB::collection(Collections::SETTINGS)->findOne(['_id' => 'global_seo']);
    if ($doc && !empty($doc['robots_txt'])) {
        echo str_replace('{{SITEMAP_URL}}', $sitemapUrl, (string) $doc['robots_txt']) . "\n";
        exit;
    }
} catch (\Throwable $e) {
    error_log('[robots.php] ' . $e->getMessage());
}

echo $defaultTxt;
