<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';
require_once __DIR__ . '/../../includes/UploadHandler.php';

/**
 * Admin-only: Create or update an SEO-friendly blog post with full SEO control
 * (meta tags, Open Graph, Twitter Cards, robots, canonical, E-E-A-T reviewer,
 * FAQPage rich snippets, custom JSON-LD, and sitemap priority/frequency).
 */

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('admin');
Auth::verifyCsrf();

$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
$data = str_contains($contentType, 'application/json') ? Validator::body() : $_POST;

Validator::required($data, ['title', 'content']);

function makeSeoSlug(string $text): string
{
    $text = strtolower(trim($text));
    $text = preg_replace('/[^a-z0-9]+/', '-', $text) ?? '';
    $text = trim($text, '-');
    return $text !== '' ? substr($text, 0, 120) : ('post-' . bin2hex(random_bytes(3)));
}

function sanitizeBlogHtml(string $html): string
{
    $html = preg_replace('#<(script|style|iframe|object|embed)[^>]*>.*?</\1>#is', '', $html) ?? '';
    $allowed = '<h2><h3><h4><p><br><ul><ol><li><strong><b><em><i><u><blockquote><a><hr>';
    $clean = strip_tags($html, $allowed);
    $clean = preg_replace('/\son\w+\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+)/i', '', $clean) ?? $clean;
    $clean = preg_replace('/href\s*=\s*(["\'])\s*javascript:[^"\']*\1/i', 'href="#"', $clean) ?? $clean;
    return trim($clean);
}

$id = trim((string) ($data['id'] ?? ''));
$title = Validator::cleanStr($data, 'title');
$rawSlug = trim((string) ($data['slug'] ?? ''));
$slug = makeSeoSlug($rawSlug !== '' ? $rawSlug : $title);

$category = Validator::cleanStr($data, 'category', 'Medical Tourism');
$authorName = Validator::cleanStr($data, 'author_name', Auth::name() ?: 'Aspiring Medinovate Editorial Team');
$reviewedBy = Validator::cleanStr($data, 'reviewed_by');
$excerpt = Validator::cleanStr($data, 'excerpt');
$contentRaw = (string) ($data['content'] ?? '');
$content = sanitizeBlogHtml($contentRaw);

if (strlen(strip_tags($content)) < 20) {
    Response::error('Blog content must be at least 20 characters', 422);
}

if ($excerpt === '') {
    $plain = preg_replace('/\s+/', ' ', trim(strip_tags($content))) ?? '';
    $excerpt = mb_substr($plain, 0, 160) . (mb_strlen($plain) > 160 ? '...' : '');
}

$tagsRaw = $data['tags'] ?? '';
if (is_array($tagsRaw)) {
    $tags = array_values(array_filter(array_map(fn ($t) => htmlspecialchars(strip_tags(trim((string) $t)), ENT_QUOTES, 'UTF-8'), $tagsRaw)));
} else {
    $tags = array_values(array_filter(array_map(
        fn ($t) => htmlspecialchars(strip_tags(trim($t)), ENT_QUOTES, 'UTF-8'),
        explode(',', (string) $tagsRaw)
    )));
}

$focusKeyword = Validator::cleanStr($data, 'focus_keyword');
$metaTitle = Validator::cleanStr($data, 'meta_title') ?: mb_substr($title, 0, 60);
$metaDescription = Validator::cleanStr($data, 'meta_description') ?: mb_substr($excerpt, 0, 160);
$metaKeywords = Validator::cleanStr($data, 'meta_keywords');
if ($metaKeywords === '' && $tags) {
    $metaKeywords = implode(', ', $tags);
}

$canonicalUrl = trim((string) ($data['canonical_url'] ?? ''));
if ($canonicalUrl !== '' && !filter_var($canonicalUrl, FILTER_VALIDATE_URL)) {
    Response::error('Canonical URL must be a valid full URL (e.g. https://...)', 422);
}

// Social / Open Graph / Twitter
$ogTitle = Validator::cleanStr($data, 'og_title') ?: $metaTitle;
$ogDescription = Validator::cleanStr($data, 'og_description') ?: $metaDescription;
$ogImage = htmlspecialchars(strip_tags(trim((string) ($data['og_image'] ?? ''))), ENT_QUOTES, 'UTF-8');
$twitterCard = (string) ($data['twitter_card'] ?? 'summary_large_image');
if (!in_array($twitterCard, ['summary_large_image', 'summary'], true)) {
    $twitterCard = 'summary_large_image';
}
$twitterTitle = Validator::cleanStr($data, 'twitter_title') ?: $ogTitle;
$twitterDescription = Validator::cleanStr($data, 'twitter_description') ?: $ogDescription;

// Granular robots directives
$robotsRaw = trim((string) ($data['robots'] ?? 'index, follow'));
$allowedDirectives = ['index', 'noindex', 'follow', 'nofollow', 'noarchive', 'nosnippet', 'max-image-preview:large'];
$parsedDirectives = array_values(array_filter(
    array_map('trim', explode(',', strtolower($robotsRaw))),
    fn ($d) => in_array($d, $allowedDirectives, true)
));
$robots = $parsedDirectives ? implode(', ', array_unique($parsedDirectives)) : 'index, follow';

// Schema.org type + FAQ Rich Snippets + Optional Custom JSON-LD
$schemaType = (string) ($data['schema_type'] ?? 'MedicalWebPage');
if (!in_array($schemaType, ['MedicalWebPage', 'BlogPosting', 'Article', 'NewsArticle', 'HowTo'], true)) {
    $schemaType = 'MedicalWebPage';
}

$faqItems = [];
$faqRaw = $data['faq_items'] ?? '';
if (is_string($faqRaw) && trim($faqRaw) !== '') {
    $decodedFaq = json_decode($faqRaw, true);
    if (is_array($decodedFaq)) {
        $faqRaw = $decodedFaq;
    }
}
if (is_array($faqRaw)) {
    foreach ($faqRaw as $item) {
        if (!is_array($item)) continue;
        $q = htmlspecialchars(strip_tags(trim((string) ($item['q'] ?? $item['question'] ?? ''))), ENT_QUOTES, 'UTF-8');
        $a = htmlspecialchars(strip_tags(trim((string) ($item['a'] ?? $item['answer'] ?? ''))), ENT_QUOTES, 'UTF-8');
        if ($q !== '' && $a !== '') {
            $faqItems[] = ['q' => $q, 'a' => $a];
        }
    }
}

$customJsonLd = trim((string) ($data['custom_jsonld'] ?? ''));
if ($customJsonLd !== '') {
    json_decode($customJsonLd);
    if (json_last_error() !== JSON_ERROR_NONE) {
        Response::error('Custom JSON-LD must be valid JSON: ' . json_last_error_msg(), 422);
    }
}

// Sitemap per-post controls
$includeInSitemap = isset($data['include_in_sitemap']) ? Validator::bool($data, 'include_in_sitemap', true) : true;
$sitemapPriority = isset($data['sitemap_priority']) && is_numeric($data['sitemap_priority'])
    ? max(0.1, min(1.0, round((float) $data['sitemap_priority'], 1)))
    : 0.8;
$sitemapChangefreq = (string) ($data['sitemap_changefreq'] ?? 'weekly');
if (!in_array($sitemapChangefreq, ['always', 'hourly', 'daily', 'weekly', 'monthly', 'yearly', 'never'], true)) {
    $sitemapChangefreq = 'weekly';
}

$status = (string) ($data['status'] ?? 'published');
if (!in_array($status, ['published', 'draft'], true)) {
    $status = 'published';
}
$isFeatured = Validator::bool($data, 'is_featured', false);

// Cover image upload or URL
$uploadedCover = UploadHandler::store('cover_image_file', 'blogs');
$coverImageUrl = trim((string) ($data['cover_image'] ?? ''));
if ($uploadedCover !== null) {
    $coverImage = 'backend/api/blogs/image.php?file=' . rawurlencode(basename($uploadedCover));
} elseif ($coverImageUrl !== '') {
    $coverImage = htmlspecialchars(strip_tags($coverImageUrl), ENT_QUOTES, 'UTF-8');
} else {
    $coverImage = '';
}
$coverImageAlt = Validator::cleanStr($data, 'cover_image_alt') ?: $title;

$wordCount = str_word_count(strip_tags($content));
$readingTimeMin = max(1, (int) ceil($wordCount / 200));

$col = DB::collection(Collections::BLOGS);
$now = new \MongoDB\BSON\UTCDateTime();

$baseSlug = $slug;
$suffix = 2;
while (true) {
    $clashFilter = ['slug' => $slug];
    if ($id !== '' && Validator::isMongoId($id)) {
        $clashFilter['_id'] = ['$ne' => Validator::objectId($id)];
    }
    if (!$col->findOne($clashFilter)) {
        break;
    }
    $slug = $baseSlug . '-' . $suffix++;
}

$docFields = [
    'title' => $title,
    'slug' => $slug,
    'category' => $category,
    'tags' => $tags,
    'author_name' => $authorName,
    'reviewed_by' => $reviewedBy,
    'excerpt' => $excerpt,
    'content' => $content,
    'cover_image_alt' => $coverImageAlt,
    'focus_keyword' => $focusKeyword,
    'meta_title' => $metaTitle,
    'meta_description' => $metaDescription,
    'meta_keywords' => $metaKeywords,
    'canonical_url' => $canonicalUrl,
    'og_title' => $ogTitle,
    'og_description' => $ogDescription,
    'og_image' => $ogImage,
    'twitter_card' => $twitterCard,
    'twitter_title' => $twitterTitle,
    'twitter_description' => $twitterDescription,
    'robots' => $robots,
    'schema_type' => $schemaType,
    'faq_items' => $faqItems,
    'custom_jsonld' => $customJsonLd,
    'include_in_sitemap' => $includeInSitemap,
    'sitemap_priority' => $sitemapPriority,
    'sitemap_changefreq' => $sitemapChangefreq,
    'status' => $status,
    'is_featured' => $isFeatured,
    'word_count' => $wordCount,
    'reading_time_min' => $readingTimeMin,
    'updated_at' => $now,
];

if ($coverImage !== '') {
    $docFields['cover_image'] = $coverImage;
}

if ($id !== '') {
    if (!Validator::isMongoId($id)) {
        Response::error('Invalid blog id', 422);
    }
    $existing = $col->findOne(['_id' => Validator::objectId($id)]);
    if (!$existing) {
        Response::notFound('Blog post not found');
    }
    if ($status === 'published' && empty($existing['published_at'])) {
        $docFields['published_at'] = $now;
    }
    $col->updateOne(['_id' => Validator::objectId($id)], ['$set' => $docFields]);
    ActivityLogger::log('blog_updated', 'blogs', $id, ['slug' => $slug, 'status' => $status]);
    Response::ok([
        'id' => $id,
        'slug' => $slug,
        'url' => 'blog/' . $slug,
        'status' => $status,
    ], 'Blog post & SEO settings updated!');
}

$docFields['cover_image'] = $coverImage;
$docFields['published_at'] = $status === 'published' ? $now : null;
$docFields['created_at'] = $now;
$docFields['views'] = 0;

$insert = $col->insertOne($docFields);
$newId = (string) $insert->getInsertedId();

ActivityLogger::log('blog_created', 'blogs', $newId, ['slug' => $slug, 'status' => $status]);

Response::created([
    'id' => $newId,
    'slug' => $slug,
    'url' => 'blog/' . $slug,
    'status' => $status,
], $status === 'published' ? 'SEO Blog post published!' : 'Blog draft saved!');
