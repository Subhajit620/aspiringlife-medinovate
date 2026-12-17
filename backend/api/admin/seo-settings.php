<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

/**
 * Admin-only: GET or POST site-wide SEO settings (title suffix, default meta,
 * Google/Bing verification codes, GA4/GTM IDs, default OG image, and robots.txt).
 */

Auth::requireRole('admin');

$col = DB::collection(Collections::SETTINGS);
$defaults = [
    'site_name' => 'Aspiring Medinovate Healthcare',
    'title_suffix' => ' | Aspiring Medinovate Healthcare',
    'default_meta_description' => 'Leading Medical Tourism & Telemedicine platform in India — world-class hospitals, verified doctors, and affordable care.',
    'default_og_image' => 'image/banner.png',
    'google_verification' => '',
    'bing_verification' => '',
    'ga4_id' => '',
    'gtm_id' => '',
    'default_robots' => 'index, follow',
    'robots_txt' => "User-agent: *\nAllow: /\nDisallow: /admin-dashboard.html\nDisallow: /admin-login.html\nDisallow: /doctor-dashboard.html\nDisallow: /dashboard.html\nDisallow: /backend/\n\nSitemap: {{SITEMAP_URL}}",
];

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $doc = $col->findOne(['_id' => 'global_seo']);
    $settings = array_merge($defaults, is_array($doc) ? $doc : []);
    unset($settings['_id'], $settings['updated_at']);
    Response::ok(['settings' => $settings]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::verifyCsrf();
$body = Validator::body();

$ga4 = trim((string) ($body['ga4_id'] ?? ''));
if ($ga4 !== '' && !preg_match('/^G-[A-Z0-9]+$/i', $ga4)) {
    Response::error('GA4 Measurement ID must look like G-XXXXXXXXXX', 422);
}

$gtm = trim((string) ($body['gtm_id'] ?? ''));
if ($gtm !== '' && !preg_match('/^GTM-[A-Z0-9]+$/i', $gtm)) {
    Response::error('GTM Container ID must look like GTM-XXXXXXX', 422);
}

$update = [
    'site_name' => Validator::cleanStr($body, 'site_name', $defaults['site_name']),
    'title_suffix' => htmlspecialchars(strip_tags((string) ($body['title_suffix'] ?? $defaults['title_suffix'])), ENT_QUOTES, 'UTF-8'),
    'default_meta_description' => Validator::cleanStr($body, 'default_meta_description', $defaults['default_meta_description']),
    'default_og_image' => htmlspecialchars(strip_tags(trim((string) ($body['default_og_image'] ?? $defaults['default_og_image']))), ENT_QUOTES, 'UTF-8'),
    'google_verification' => Validator::cleanStr($body, 'google_verification'),
    'bing_verification' => Validator::cleanStr($body, 'bing_verification'),
    'ga4_id' => strtoupper($ga4),
    'gtm_id' => strtoupper($gtm),
    'default_robots' => Validator::cleanStr($body, 'default_robots', 'index, follow'),
    'robots_txt' => trim((string) ($body['robots_txt'] ?? $defaults['robots_txt'])),
    'updated_at' => new \MongoDB\BSON\UTCDateTime(),
];

$col->updateOne(
    ['_id' => 'global_seo'],
    ['$set' => $update],
    ['upsert' => true]
);

ActivityLogger::log('global_seo_updated', 'settings', 'global_seo');
Response::ok(['settings' => $update], 'Global SEO settings saved successfully!');
