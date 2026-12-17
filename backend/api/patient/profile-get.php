<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient');

$userId = Auth::userId();
$patient = null;

try {
    $patient = DB::collection(Collections::PATIENTS)->findOne(['_id' => new MongoDB\BSON\ObjectId($userId)]);
} catch (Throwable $e) {
    $patient = DB::collection(Collections::PATIENTS)->findOne(['_id' => $userId]);
}

if (!$patient) {
    Response::notFound('Patient profile not found.');
}

// Map MongoDB fields to the structure expected by the frontend forms
$profile = [
    'Name' => $patient['name'] ?? '',
    'Mobile' => $patient['mobile'] ?? '',
    'Email' => $patient['email'] ?? '',
    'Gender' => $patient['gender'] ?? '',
    'DOB' => $patient['dob'] ?? '',
    'BloodGroup' => $patient['blood_group'] ?? '',
    'Timezone' => $patient['timezone'] ?? '(UTC+05:30) Asia/Kolkata',
    'Passport' => $patient['passport'] ?? '',
    'PassportExpiry' => $patient['passport_expiry'] ?? '',
    'Department' => $patient['department'] ?? '',
    'DiseaseHistory' => $patient['disease_history'] ?? '',
    'ObgynGender' => $patient['obgyn_gender'] ?? '',
    'Budget' => $patient['budget'] ?? '',
    'ConsultationTime' => $patient['consultation_time'] ?? '',
    'ShortHistory' => $patient['short_history'] ?? '',
    'LongHistory' => $patient['long_history'] ?? '',
    'CurrentHouseNo' => $patient['current_address']['house_no'] ?? '',
    'CurrentColony' => $patient['current_address']['colony'] ?? '',
    'CurrentCity' => $patient['current_address']['city'] ?? '',
    'CurrentState' => $patient['current_address']['state'] ?? '',
    'CurrentCountry' => $patient['current_address']['country'] ?? 'India',
    'CurrentPincode' => $patient['current_address']['pincode'] ?? '',
    'HouseNo' => $patient['permanent_address']['house_no'] ?? '',
    'Colony' => $patient['permanent_address']['colony'] ?? '',
    'City' => $patient['permanent_address']['city'] ?? '',
    'State' => $patient['permanent_address']['state'] ?? '',
    'Country' => $patient['permanent_address']['country'] ?? 'India',
    'Pincode' => $patient['permanent_address']['pincode'] ?? '',
    'ExtraPhone' => $patient['extra_phone'] ?? '',
    'Language' => $patient['language'] ?? 'English',
    'TreatmentLocation' => $patient['treatment_location'] ?? '',
    'HistoryReportLink' => $patient['history_report_link'] ?? '',
    'PostSurgeryReportLink' => $patient['post_surgery_report_link'] ?? '',
    'hasProfile' => (bool) ($patient['has_profile'] ?? false),
];

Response::ok([
    'profile' => $profile,
    'hasProfile' => (bool) ($patient['has_profile'] ?? false),
]);
