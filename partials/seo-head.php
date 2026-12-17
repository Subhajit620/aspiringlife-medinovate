<?php
/**
 * Shared SEO <head> partial — emits dynamic canonical URL, robots, Open Graph,
 * Twitter Card, Google/Bing Search Console verification, GA4/GTM, and
 * MedicalOrganization JSON-LD (on homepage) using Admin's Global SEO Settings.
 */
declare(strict_types=1);

require_once __DIR__ . '/../backend/config/config.php';
require_once is_file(__DIR__ . '/../backend/config/database.php')
    ? __DIR__ . '/../backend/config/database.php'
    : __DIR__ . '/../backend/config/database.recover.php';
require_once __DIR__ . '/../backend/models/Collections.php';

$__seoGlobal = [];
try {
    $__doc = DB::collection(Collections::SETTINGS)->findOne(['_id' => 'global_seo']);
    if (is_array($__doc)) {
        $__seoGlobal = $__doc;
    }
} catch (\Throwable $e) {
    $__seoGlobal = [];
}

$__scheme = requestScheme();
$__host = $_SERVER['HTTP_HOST'] ?? 'localhost:8000';
$__reqPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$__origin = $__scheme . '://' . $__host;
$__canonical = $__origin . $__reqPath;

$__siteName = (string) ($__seoGlobal['site_name'] ?? 'Aspiring Medinovate Healthcare');
$__pageTitle = isset($seoTitle) && $seoTitle !== '' ? (string) $seoTitle : $__siteName;
$__pageDesc = isset($seoDescription) && $seoDescription !== ''
    ? (string) $seoDescription
    : (string) ($__seoGlobal['default_meta_description'] ?? 'World-class affordable healthcare & medical tourism in India with verified doctors and accredited hospitals.');
$__robots = (string) ($__seoGlobal['default_robots'] ?? 'index, follow');
$__ogImgRel = isset($seoImage) && $seoImage !== ''
    ? (string) $seoImage
    : (string) ($__seoGlobal['default_og_image'] ?? 'image/banner.png');
$__ogImgAbs = preg_match('#^https?://#i', $__ogImgRel) ? $__ogImgRel : ($__origin . '/' . ltrim($__ogImgRel, '/'));
?>
    <meta name="robots" content="<?= htmlspecialchars($__robots, ENT_QUOTES, 'UTF-8') ?>">
    <link rel="canonical" href="<?= htmlspecialchars($__canonical, ENT_QUOTES, 'UTF-8') ?>">
<?php if (!empty($__seoGlobal['google_verification'])): ?>
    <meta name="google-site-verification" content="<?= htmlspecialchars((string) $__seoGlobal['google_verification'], ENT_QUOTES, 'UTF-8') ?>">
<?php endif; ?>
<?php if (!empty($__seoGlobal['bing_verification'])): ?>
    <meta name="msvalidate.01" content="<?= htmlspecialchars((string) $__seoGlobal['bing_verification'], ENT_QUOTES, 'UTF-8') ?>">
<?php endif; ?>
    <meta property="og:type" content="website">
    <meta property="og:site_name" content="<?= htmlspecialchars($__siteName, ENT_QUOTES, 'UTF-8') ?>">
    <meta property="og:title" content="<?= htmlspecialchars($__pageTitle, ENT_QUOTES, 'UTF-8') ?>">
    <meta property="og:description" content="<?= htmlspecialchars($__pageDesc, ENT_QUOTES, 'UTF-8') ?>">
    <meta property="og:url" content="<?= htmlspecialchars($__canonical, ENT_QUOTES, 'UTF-8') ?>">
    <meta property="og:image" content="<?= htmlspecialchars($__ogImgAbs, ENT_QUOTES, 'UTF-8') ?>">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="<?= htmlspecialchars($__pageTitle, ENT_QUOTES, 'UTF-8') ?>">
    <meta name="twitter:description" content="<?= htmlspecialchars($__pageDesc, ENT_QUOTES, 'UTF-8') ?>">
    <meta name="twitter:image" content="<?= htmlspecialchars($__ogImgAbs, ENT_QUOTES, 'UTF-8') ?>">
<?php if (!empty($seoIncludeOrgSchema)):
    $__orgSchema = [
        '@context' => 'https://schema.org',
        '@type' => 'MedicalOrganization',
        'name' => $__siteName,
        'url' => $__origin . '/',
        'logo' => $__origin . '/image/Medical-Logo.webp',
        'telephone' => '+91-90517-73700',
        'email' => 'aspiring.designing@gmail.com',
        'medicalSpecialty' => ['Cardiology', 'Orthopedics', 'Oncology', 'Neurology', 'PlasticSurgery', 'Gynecology'],
    ];
?>
    <script type="application/ld+json"><?= json_encode($__orgSchema, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE) ?></script>
<?php endif; ?>
<?php if (!empty($__seoGlobal['ga4_id'])): $__ga4 = htmlspecialchars((string) $__seoGlobal['ga4_id'], ENT_QUOTES, 'UTF-8'); ?>
    <script async src="https://www.googletagmanager.com/gtag/js?id=<?= $__ga4 ?>"></script>
    <script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','<?= $__ga4 ?>');</script>
<?php endif; ?>
<?php if (!empty($__seoGlobal['gtm_id'])): $__gtm = htmlspecialchars((string) $__seoGlobal['gtm_id'], ENT_QUOTES, 'UTF-8'); ?>
    <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','<?= $__gtm ?>');</script>
<?php endif; ?>
