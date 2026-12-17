<?php
declare(strict_types=1);

/**
 * Dynamic XML Sitemap — includes all public site pages and every published
 * SEO blog post from MongoDB. Accessible at /sitemap.xml.
 */

require_once __DIR__ . '/backend/config/config.php';
require_once is_file(__DIR__ . '/backend/config/database.php')
    ? __DIR__ . '/backend/config/database.php'
    : __DIR__ . '/backend/config/database.recover.php';
require_once __DIR__ . '/backend/models/Collections.php';

header('Content-Type: application/xml; charset=utf-8');

$scheme = requestScheme();
$host = $_SERVER['HTTP_HOST'] ?? 'localhost:8000';
$base = $scheme . '://' . $host;

$staticPages = [
    ['loc' => '/index.html', 'priority' => '1.0', 'changefreq' => 'daily'],
    ['loc' => '/blog.html', 'priority' => '0.9', 'changefreq' => 'daily'],
    ['loc' => '/doctors.html', 'priority' => '0.9', 'changefreq' => 'weekly'],
    ['loc' => '/procedures.html', 'priority' => '0.9', 'changefreq' => 'weekly'],
    ['loc' => '/cardiology.html', 'priority' => '0.8', 'changefreq' => 'monthly'],
    ['loc' => '/Orthopedics.html', 'priority' => '0.8', 'changefreq' => 'monthly'],
    ['loc' => '/Oncology.html', 'priority' => '0.8', 'changefreq' => 'monthly'],
    ['loc' => '/Organ-Transplant.html', 'priority' => '0.8', 'changefreq' => 'monthly'],
    ['loc' => '/Cosmetic-Surgery.html', 'priority' => '0.8', 'changefreq' => 'monthly'],
    ['loc' => '/IVF-Treatment.html', 'priority' => '0.8', 'changefreq' => 'monthly'],
    ['loc' => '/accommodation.html', 'priority' => '0.7', 'changefreq' => 'monthly'],
    ['loc' => '/about-us.html', 'priority' => '0.7', 'changefreq' => 'monthly'],
    ['loc' => '/contact.html', 'priority' => '0.7', 'changefreq' => 'monthly'],
];

echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n";

foreach ($staticPages as $p) {
    echo "  <url>\n";
    echo "    <loc>" . htmlspecialchars($base . $p['loc'], ENT_XML1, 'UTF-8') . "</loc>\n";
    echo "    <changefreq>{$p['changefreq']}</changefreq>\n";
    echo "    <priority>{$p['priority']}</priority>\n";
    echo "  </url>\n";
}

try {
    $blogs = DB::collection(Collections::BLOGS)->find(
        [
            'status' => 'published',
            'include_in_sitemap' => ['$ne' => false],
            'robots' => ['$not' => new \MongoDB\BSON\Regex('noindex', 'i')],
        ],
        [
            'sort' => ['published_at' => -1],
            'projection' => ['slug' => 1, 'updated_at' => 1, 'published_at' => 1, 'sitemap_priority' => 1, 'sitemap_changefreq' => 1],
        ]
    );
    foreach ($blogs as $b) {
        if (empty($b['slug'])) {
            continue;
        }
        $ts = $b['updated_at'] ?? $b['published_at'] ?? null;
        $lastmod = ($ts instanceof \MongoDB\BSON\UTCDateTime) ? $ts->toDateTime()->format('Y-m-d') : date('Y-m-d');
        $priority = number_format((float) ($b['sitemap_priority'] ?? 0.8), 1);
        $freq = htmlspecialchars((string) ($b['sitemap_changefreq'] ?? 'weekly'), ENT_XML1, 'UTF-8');
        echo "  <url>\n";
        echo "    <loc>" . htmlspecialchars($base . '/blog/' . $b['slug'], ENT_XML1, 'UTF-8') . "</loc>\n";
        echo "    <lastmod>{$lastmod}</lastmod>\n";
        echo "    <changefreq>{$freq}</changefreq>\n";
        echo "    <priority>{$priority}</priority>\n";
        echo "  </url>\n";
    }
} catch (\Throwable $e) {
    error_log('[sitemap.php] ' . $e->getMessage());
}

echo "</urlset>\n";
