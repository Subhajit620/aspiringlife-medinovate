# Backend — PHP 8+ / MongoDB Atlas

Doctor Appointment Booking & Video Consultation System, built directly into
the existing static site. **The public site's HTML/CSS was not redesigned**
— this is a backend + a handful of new pages (login/dashboard screens that
didn't exist before), wired behind the pages that already existed.

Everything here was built and tested against a **real MongoDB** (a local
Docker container during development) and a **real PHP built-in server** —
not just written and eyeballed. See "What was actually tested" below for
specifics, including one real concurrency bug that was caught and fixed.

## 1. Install

```bash
cd backend
composer install
cp .env.example .env
```

Edit `.env`:

```
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=medinovate
APP_KEY=<random 64-char string>
JWT_SECRET=<another random string>
```

Get the `MONGODB_URI` from **Atlas → Connect → Drivers → PHP**. Everything
else in `.env.example` (SMTP, SMS provider, payment gateway) is optional —
the app degrades gracefully without them (see "What's stubbed" below).

## 2. Create indexes + seed sample data

```bash
php database/migrate.php    # creates all collection indexes (safe to re-run)
php database/seed.php       # seeds departments, specializations, 67 real doctor
                             # profiles ported from js/translate.js, and 1 admin
```

The seed prints the credentials it created:

- **Admin:** username `admin` / password `admin12345` — login is by plain
  username (see `api/auth/admin-login.php`), not an email address. **Change
  this password before deploying** (there's no "forgot password" flow yet;
  update it directly in the `admins` collection or via a one-off script).
- **Every seeded doctor:** password `Doctor@123`, mobile numbers
  `9000010000`–`9000010066` (synthetic — see the big comment at the top of
  `database/seed.php` for why).

## 3. Run

For local development, one PHP server serves both the static site and the
API (this is what `/backend/api/*.php` on relative paths assumes):

```bash
# from the repo root, not from backend/  (same as `npm start`)
php -S 0.0.0.0:8000 router.php
```

Then open `http://localhost:8000/index.html`. The `router.php` is
required: the site's `.html` pages pull in the shared top bar + nav with
`<?php include 'partials/…' ?>`, and PHP's built-in server won't run
`.html` through PHP on its own (Apache does this via `AddType` in
`.htaccess`, which the built-in server ignores). Without the router the
navbar silently disappears on every page.

In production, point your web server's document root at the repo root,
keep the `.htaccess` (or an equivalent Nginx config) so `.html` is parsed
by PHP, and make sure PHP handles `.php` files under `/backend/api/`.

**Deploying the two folders separately (e.g. static site on one host, API
on another)?** Change `API_BASE` in `js/api-client.js` to the API's full
URL, and set `CORS_ORIGIN`/`CORS_ORIGINS` in both `backend/.env` and
`video-signaling/.env` to the site's real origin.

## What was actually tested

Not just linted — driven end-to-end with real HTTP requests against a real
database while building this:

- **Auth, all 3 roles**: admin login (correct + wrong password + rate
  limiting after 5 attempts), doctor login, patient register/login, OTP
  send+verify (dev mode).
- **RBAC**: a patient session gets 403 trying a doctor-only action; `/api/admin/*`
  requires an admin session; `admin-dashboard.html` now actually rejects a
  non-admin session (previously any logged-in visitor could reach it).
- **Full booking flow**: doctor search/filter → slot availability → book
  (multipart, with the CSRF header) → doctor sees + accepts it → slot
  disappears from availability → patient sees `accepted` status.
- **Prescriptions**: doctor writes one → patient downloads a real
  Dompdf-generated PDF (verified: correct `%PDF` header, valid `/Page`
  object, correct trailer — not just "didn't error").
- **Admin doctor management**: verify/unverify a doctor → they
  disappear/reappear from the public `/api/doctors/list.php` results.
- **Text search index**: initially only covered `name`/`hospital` and
  missed specialty searches like "cardiology" — caught by testing an actual
  query, fixed by adding `specialization` to the text index.
- **Contact form** (`contact.html`) now posts to `/backend/api/contact/submit.php`
  and stores real messages (`admin-dashboard.html` shows them). It previously
  posted to a dead Google Apps Script endpoint with `mode:'no-cors'`, which
  meant it showed "submitted successfully" even when the request silently
  failed — verified end-to-end with the CSRF-missing case, the success case,
  and admin viewing + marking a message read.

### Two real concurrency bugs found and fixed by testing, not just review

- **Double-booking race** (`appointments/book.php`, `update-status.php`'s
  reschedule branch): both did a `findOne()` "is this slot taken?" check
  before `insertOne()`/`updateOne()` — a classic check-then-act race where
  two near-simultaneous requests for the same doctor/date/slot could both
  pass the check before either had written. Fixed with a partial unique
  index (`uniq_active_doctor_slot` in `models/Collections.php`) that makes
  double-booking impossible at the database level regardless of app-code
  timing, verified by inserting two conflicting documents directly via
  `mongosh` (bypassing the app entirely) and confirming the second is
  rejected — and that a `cancelled` appointment correctly does *not* block
  the slot from being rebooked. The same class of race existed in
  `patient-register.php` and `admin/doctors-save.php` (both check-then-insert
  against a unique `mobile` field) — fixed the same way, by catching the
  driver's duplicate-key exception instead of trusting the pre-check alone.

## What's stubbed / needs your own credentials

These are real, structurally-correct integration points, but functionally
inert until you provide credentials — they were left this way rather than
faked, so nothing here pretends to be more finished than it is:

| Feature | State |
|---|---|
| SMS/WhatsApp OTP delivery | `OtpService` generates and stores real OTPs; delivery is a `TODO` in `includes/OtpService.php::deliver()`. With no `SMS_PROVIDER` set, OTPs are echoed back in the API response + PHP error log ("dev mode") so the flow is testable without a paid SMS account. |
| Email (booking confirmations, prescription-ready) | Real PHPMailer wrapper (`includes/Mailer.php`); does nothing but log if `SMTP_HOST`/`SMTP_USER` aren't set in `.env`. |
| Payments | `payments` collection + indexes exist; no gateway is wired up (no API keys were available). Appointment fee is tracked (`fee` field), but nothing charges a card yet. |
| Video consultation (Mediasoup) | Separate Node service, see `/video-signaling` — the signaling server itself was tested against real mediasoup (including error paths and abrupt-disconnect cleanup — see its README); the browser client (`js/webrtc-client.js`) is written but not wired into `video-call.html` or tested with real camera hardware. |
| Reviews | `reviews` collection + read path (`/api/doctors/get.php` returns them) exist; no endpoint to submit one yet. |

## Login/register no longer use Google Apps Script

The site's existing login/register modal (`js/auth.js`) previously called a
Google Apps Script Web App whose `doPost()` was broken — GET requests
worked, every POST (i.e. every login/register attempt) failed. That's now
replaced with this backend; the request/response shapes were kept
identical so no HTML/CSS changed, just the URL `js/auth.js` calls.

`account-setup.html` and `dashboard.html`'s `getProfile` call still point at
the old Apps Script URL — not migrated in this pass since that flow (medical
history parsing, report uploads tied to a Google Sheet) is a separate, larger
piece of surface area than auth/booking. Worth doing next if that page needs
to keep working.

## Project layout

```
backend/
  config/      env loading, Mongo connection
  includes/    Response, Auth (sessions/RBAC/CSRF), Validator, RateLimiter,
               OtpService, Mailer, ActivityLogger, UploadHandler
  models/      Collections.php — collection names + index definitions
  database/    migrate.php, seed.php, seed_data/*.json
  api/
    auth/          admin-login, doctor-login, patient-login, patient-register,
                    send-otp, verify-otp, logout, me, csrf
    admin/          stats, doctors-list, doctors-save, doctors-status
    doctor/         schedule-get, schedule-save
    doctors/        list, get, slots           (public)
    departments/    list                        (public)
    specializations/list                        (public)
    appointments/   book, list, update-status
    prescriptions/  create, list, pdf
  uploads/     medical report / attachment storage (gitignored)
```

## Security notes

- Passwords: bcrypt (`password_hash`/`PASSWORD_BCRYPT`, cost 12).
- Sessions: `httponly`, `SameSite=Lax`, regenerated on login (fixation
  protection), idle-timeout enforced server-side independent of the cookie.
- CSRF: session-bound token, required via `X-CSRF-Token` header on every
  state-changing endpoint (`Auth::verifyCsrf()`).
- Rate limiting: Mongo-backed sliding window (`RateLimiter`), applied to
  login/register/OTP endpoints; TTL-indexed so it self-cleans.
- Input: `Validator::cleanStr()` strips tags + HTML-encodes before storage
  (stored-XSS defense); Mongo's driver parameterizes queries (no
  string-concatenated queries anywhere, so no NoSQL injection via `$where`-
  style string building).
- Uploads: MIME-sniffed (not trusted from the client), size-capped, renamed
  to a random filename on disk (never the client-supplied name).
- `noindex, nofollow` + no visual redesign needed on the 3 new
  login/dashboard pages, but they are **not** behind any additional network
  restriction — same posture as the rest of this app. Put them behind IP
  allowlisting or a VPN if that matters for your deployment.
