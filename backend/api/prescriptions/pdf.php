<?php
declare(strict_types=1);
require_once __DIR__ . '/../_bootstrap.php';
require_once __DIR__ . '/../../models/Collections.php';

use Dompdf\Dompdf;
use Dompdf\Options;

// GET ?appointment_id=... — streams a PDF. Patient (own), doctor (own), or admin.

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    Response::methodNotAllowed();
}

Auth::requireRole('patient', 'doctor', 'admin');

$appointmentId = (string) ($_GET['appointment_id'] ?? '');
if ($appointmentId === '') {
    Response::error('appointment_id is required', 422);
}

$rx = DB::collection(Collections::PRESCRIPTIONS)->findOne(['appointment_id' => $appointmentId]);
if (!$rx) {
    Response::notFound('No prescription found for this appointment');
}
if (Auth::role() === 'patient' && $rx['patient_id'] !== Auth::userId()) {
    Response::forbidden();
}
if (Auth::role() === 'doctor' && $rx['doctor_id'] !== Auth::userId()) {
    Response::forbidden();
}

$appt = DB::collection(Collections::APPOINTMENTS)->findOne(['appointment_id' => $appointmentId]);
$doctorDoc = null;
if (!empty($rx['doctor_id']) && Validator::isMongoId((string)$rx['doctor_id'])) {
    $doctorDoc = DB::collection(Collections::DOCTORS)->findOne(['_id' => Validator::objectId((string)$rx['doctor_id'])]);
}
if (!$doctorDoc && !empty($rx['doctor_name'])) {
    $doctorDoc = DB::collection(Collections::DOCTORS)->findOne(['name' => $rx['doctor_name']]);
}

$dateStr = isset($rx['created_at']) ? $rx['created_at']->toDateTime()->format('d M Y') : date('d M Y');
$patientAge = htmlspecialchars((string) ($rx['patient_age'] ?? ($appt['patient_age'] ?? '—')));
$patientGender = htmlspecialchars((string) ($rx['patient_gender'] ?? ($appt['patient_gender'] ?? '—')));
$doctorQual = htmlspecialchars((string) ($doctorDoc['qualification'] ?? 'MBBS, MD'));
$doctorSpec = htmlspecialchars((string) ($doctorDoc['specialization'] ?? ($appt['specialization'] ?? 'General Medicine')));
$doctorReg = htmlspecialchars((string) ($doctorDoc['reg_number'] ?? 'MCI-74829-WB'));
$doctorPhone = htmlspecialchars((string) ($doctorDoc['mobile'] ?? '+91 90517 73700'));

$medicineRows = '';
if (!empty($rx['medicines']) && is_array($rx['medicines'])) {
    foreach ($rx['medicines'] as $i => $m) {
        $name = htmlspecialchars($m['name'] ?? '');
        $dosage = htmlspecialchars($m['dosage'] ?? '—');
        $frequency = htmlspecialchars($m['frequency'] ?? '—');
        $duration = htmlspecialchars($m['duration'] ?? '—');
        $instructions = htmlspecialchars($m['instructions'] ?? '—');

        $medicineRows .= '<tr>'
            . '<td style="text-align:center; font-weight:bold; color:#0d9488;">' . ($i + 1) . '</td>'
            . '<td style="font-weight:600; color:#0f172a;">' . $name . '</td>'
            . '<td>' . $dosage . '</td>'
            . '<td>' . $frequency . '</td>'
            . '<td>' . $duration . '</td>'
            . '<td style="color:#0d9488; font-weight:500;">' . $instructions . '</td>'
            . '</tr>';
    }
} else {
    $medicineRows = '<tr><td colspan="6" style="text-align:center; color:#94a3b8; padding:12px;">No medicines prescribed.</td></tr>';
}

$symptomsHtml = !empty($rx['symptoms']) 
    ? '<div class="section-title">Symptoms & Chief Complaints</div><div class="content-box">' . nl2br(htmlspecialchars($rx['symptoms'])) . '</div>' 
    : '';

$adviceHtml = !empty($rx['advice']) 
    ? '<div class="section-title">Doctor’s Advice & Instructions</div><div class="content-box">' . nl2br(htmlspecialchars($rx['advice'])) . '</div>' 
    : '';

$followUpHtml = !empty($rx['follow_up_date']) 
    ? '<div class="section-title">Follow-up Recommendation</div><div class="content-box"><strong>Recommended Follow-up Date:</strong> ' . htmlspecialchars($rx['follow_up_date']) . '</div>' 
    : '';

$labTestsHtml = !empty($rx['lab_tests']) && is_array($rx['lab_tests']) 
    ? '<div class="section-title">Advised Investigations & Lab Tests</div><ul style="margin:4px 0 10px 20px; padding:0; font-size:11px; color:#334155;">' . implode('', array_map(fn ($t) => '<li style="margin-bottom:3px;">' . htmlspecialchars($t) . '</li>', $rx['lab_tests'])) . '</ul>' 
    : '';

$html = <<<HTML
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<style>
    @page { margin: 28px 32px 35px 32px; }
    body { font-family: DejaVu Sans, Helvetica, Arial, sans-serif; font-size: 11px; color: #1e293b; line-height: 1.45; }
    .header-table { width: 100%; border-bottom: 2.5px solid #0d9488; padding-bottom: 12px; margin-bottom: 14px; }
    .clinic-title { font-size: 17px; font-weight: bold; color: #0d9488; letter-spacing: -0.3px; margin: 0; }
    .clinic-tagline { font-size: 9.5px; color: #64748b; margin-top: 2px; }
    .doc-name { font-size: 14px; font-weight: bold; color: #0f172a; margin: 0; }
    .doc-spec { font-size: 10.5px; font-weight: 600; color: #0d9488; margin-top: 1px; }
    .doc-meta { font-size: 9.5px; color: #64748b; margin-top: 2px; }
    
    .patient-card { width: 100%; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; margin-bottom: 14px; padding: 10px 14px; }
    .patient-table { width: 100%; }
    .patient-table td { font-size: 10.5px; padding: 3px 6px; color: #334155; }
    .patient-table td strong { color: #0f172a; }

    .section-title { font-size: 11.5px; font-weight: bold; color: #0d9488; margin-top: 12px; margin-bottom: 4px; text-transform: uppercase; letter-spacing: 0.5px; border-bottom: 1px solid #e2e8f0; padding-bottom: 3px; }
    .content-box { font-size: 11px; color: #1e293b; padding: 4px 2px 8px 2px; }
    
    .rx-symbol { font-size: 18px; font-weight: bold; color: #0d9488; margin-top: 10px; margin-bottom: 4px; }
    table.med-table { width: 100%; border-collapse: collapse; margin-top: 4px; margin-bottom: 12px; }
    table.med-table th { background: #f0fdfa; color: #0f766e; font-size: 10px; font-weight: bold; text-align: left; padding: 7px 8px; border: 1px solid #cbd5e1; text-transform: uppercase; }
    table.med-table td { border: 1px solid #e2e8f0; padding: 7px 8px; font-size: 10.5px; vertical-align: middle; }
    table.med-table tr:nth-child(even) td { background: #fafafa; }

    .footer-table { width: 100%; margin-top: 25px; border-top: 1px solid #e2e8f0; padding-top: 14px; }
    .signature-box { text-align: right; }
    .signature-line { width: 160px; border-top: 1.5px solid #0f172a; margin-left: auto; margin-top: 35px; margin-bottom: 4px; }
    .signature-title { font-size: 10.5px; font-weight: bold; color: #0f172a; }
    .digital-note { font-size: 8.5px; color: #94a3b8; text-align: center; margin-top: 20px; }
</style>
</head>
<body>

    <!-- Header Section -->
    <table class="header-table" cellpadding="0" cellspacing="0">
        <tr>
            <td style="width: 55%; vertical-align: top;">
                <div class="clinic-title">ASPIRING MEDINOVATE HEALTHCARE</div>
                <div class="clinic-tagline">Advanced Telemedicine & Healthcare Solutions</div>
                <div style="font-size: 9px; color: #64748b; margin-top: 4px;">
                    Email: aspiring.designing@gmail.com | Phone: +91 90517 73700
                </div>
            </td>
            <td style="width: 45%; text-align: right; vertical-align: top;">
                <div class="doc-name">Dr. {$rx['doctor_name']}</div>
                <div class="doc-spec">{$doctorSpec}</div>
                <div class="doc-meta">{$doctorQual} | Reg No: {$doctorReg}</div>
            </td>
        </tr>
    </table>

    <!-- Patient & Consultation Meta -->
    <div class="patient-card">
        <table class="patient-table" cellpadding="0" cellspacing="0">
            <tr>
                <td style="width: 38%;"><strong>Patient Name:</strong> {$rx['patient_name']}</td>
                <td style="width: 24%;"><strong>Age / Gender:</strong> {$patientAge} / {$patientGender}</td>
                <td style="width: 38%; text-align: right;"><strong>Date:</strong> {$dateStr}</td>
            </tr>
            <tr>
                <td><strong>Appointment ID:</strong> {$appointmentId}</td>
                <td><strong>Prescription ID:</strong> RX-{$appointmentId}</td>
                <td style="text-align: right;"><strong>Type:</strong> Tele-Consultation</td>
            </tr>
        </table>
    </div>

    <!-- Clinical Details -->
    {$symptomsHtml}

    <div class="section-title">Diagnosis</div>
    <div class="content-box"><strong>{$rx['diagnosis']}</strong></div>

    <!-- Medicines -->
    <div class="rx-symbol">℞</div>
    <table class="med-table" cellpadding="0" cellspacing="0">
        <thead>
            <tr>
                <th style="width: 5%; text-align: center;">#</th>
                <th style="width: 32%;">Medicine Name</th>
                <th style="width: 15%;">Dosage</th>
                <th style="width: 18%;">Frequency</th>
                <th style="width: 12%;">Duration</th>
                <th style="width: 18%;">Instructions</th>
            </tr>
        </thead>
        <tbody>
            {$medicineRows}
        </tbody>
    </table>

    {$labTestsHtml}
    {$adviceHtml}
    {$followUpHtml}

    <!-- Footer & Signature -->
    <table class="footer-table" cellpadding="0" cellspacing="0">
        <tr>
            <td style="width: 50%; vertical-align: bottom; font-size: 9px; color: #64748b;">
                <strong>Aspiring Medinovate Healthcare</strong><br>
                Valid digital medical prescription.<br>
                Issued on {$dateStr}
            </td>
            <td style="width: 50%; vertical-align: bottom;" class="signature-box">
                <div class="signature-line"></div>
                <div class="signature-title">Dr. {$rx['doctor_name']}</div>
                <div style="font-size: 9px; color: #64748b;">{$doctorSpec}</div>
            </td>
        </tr>
    </table>

    <div class="digital-note">
        This is a digitally generated medical prescription issued through Aspiring Medinovate Healthcare Telemedicine Platform.
    </div>

</body>
</html>
HTML;


$options = new Options();
$options->set('isRemoteEnabled', false);
$dompdf = new Dompdf($options);
$dompdf->loadHtml($html);
$dompdf->setPaper('A4', 'portrait');
$dompdf->render();

ActivityLogger::log('prescription_pdf_downloaded', 'prescriptions', $appointmentId);

$dompdf->stream("prescription-{$appointmentId}.pdf", ['Attachment' => true]);
exit;
