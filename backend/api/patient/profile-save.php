<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient');
Auth::verifyCsrf();

$userId = Auth::userId();
$body = Validator::body();

$getVal = function(array $keys, string $default = '') use ($body): string {
    foreach ($keys as $k) {
        if (isset($body[$k]) && is_string($body[$k]) && trim($body[$k]) !== '') {
            return trim($body[$k]);
        }
    }
    return $default;
};

$name = $getVal(['name', 'fieldName']);
if (empty($name)) {
    Response::error('Name is required', 400);
}

$email = $getVal(['email', 'fieldEmail']);
$gender = $getVal(['gender', 'fieldGender']);
$dob = $getVal(['dob', 'fieldDob']);
$bloodGroup = $getVal(['blood_group', 'bloodGroup', 'fieldBloodGroup']);
$timezone = $getVal(['timezone', 'fieldTimezone']);
$passport = $getVal(['passport', 'fieldPassport']);
$passportExpiry = $getVal(['passport_expiry', 'passportExpiry', 'fieldPassportExpiry']);
$department = $getVal(['department', 'fieldDepartment']);
$diseaseHistory = $getVal(['disease_history', 'diseaseHistory', 'fieldDiseaseHistory']);
$obgynGender = $getVal(['obgyn_gender', 'obgynGender', 'fieldObgynGender']);
$budget = $getVal(['budget', 'fieldBudget']);
$consultationTime = $getVal(['consultation_time', 'consultationTime', 'fieldConsultationTime']);
$shortHistory = $getVal(['short_history', 'shortHistory', 'fieldShortHistory']);
$longHistory = $getVal(['long_history', 'longHistory', 'fieldLongHistory']);

$currentAddress = [
    'house_no' => $getVal(['current_house_no', 'currentHouseNo', 'fieldCurrentHouseNo']),
    'colony' => $getVal(['current_colony', 'currentColony', 'fieldCurrentColony']),
    'city' => $getVal(['current_city', 'currentCity', 'fieldCurrentCity']),
    'state' => $getVal(['current_state', 'currentState', 'fieldCurrentState']),
    'country' => $getVal(['current_country', 'currentCountry', 'fieldCurrentCountry'], 'India'),
    'pincode' => $getVal(['current_pincode', 'currentPincode', 'fieldCurrentPincode']),
];

$permanentAddress = [
    'house_no' => $getVal(['house_no', 'houseNo', 'fieldHouseNo']),
    'colony' => $getVal(['colony', 'fieldColony']),
    'city' => $getVal(['city', 'fieldCity']),
    'state' => $getVal(['state', 'fieldState']),
    'country' => $getVal(['country', 'fieldCountry'], 'India'),
    'pincode' => $getVal(['pincode', 'fieldPincode']),
];

$extraPhone = $getVal(['extra_phone', 'extraPhone', 'fieldExtraPhone']);
$language = $getVal(['language', 'fieldLanguage'], 'English');
$treatmentLocation = $getVal(['treatment_location', 'treatmentLocation', 'fieldTreatmentLocation']);
$historyReportLink = $getVal(['history_report_link', 'historyReportLink']);
$postSurgeryReportLink = $getVal(['post_surgery_report_link', 'postSurgeryReportLink']);

$update = [
    'name' => $name,
    'email' => $email,
    'gender' => $gender,
    'dob' => $dob,
    'blood_group' => $bloodGroup,
    'timezone' => $timezone,
    'passport' => $passport,
    'passport_expiry' => $passportExpiry,
    'department' => $department,
    'disease_history' => $diseaseHistory,
    'obgyn_gender' => $obgynGender,
    'budget' => $budget,
    'consultation_time' => $consultationTime,
    'short_history' => $shortHistory,
    'long_history' => $longHistory,
    'current_address' => $currentAddress,
    'permanent_address' => $permanentAddress,
    'extra_phone' => $extraPhone,
    'language' => $language,
    'treatment_location' => $treatmentLocation,
    'has_profile' => true,
    'updated_at' => new MongoDB\BSON\UTCDateTime(),
];

if (!empty($historyReportLink)) {
    $update['history_report_link'] = $historyReportLink;
}
if (!empty($postSurgeryReportLink)) {
    $update['post_surgery_report_link'] = $postSurgeryReportLink;
}

try {
    $filter = ['_id' => new MongoDB\BSON\ObjectId($userId)];
} catch (Throwable $e) {
    $filter = ['_id' => $userId];
}

DB::collection(Collections::PATIENTS)->updateOne($filter, ['$set' => $update]);
$_SESSION['name'] = $name;

ActivityLogger::log('patient_profile_update', 'patients', $userId);

Response::ok([
    'message' => 'Profile saved successfully!',
    'hasProfile' => true,
    'name' => $name,
]);
