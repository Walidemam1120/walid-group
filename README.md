# الوليد جروب — Al Waleed Group

سوق عمل مصري: صاحب عمل ينشر وظيفة، وباحث عن شغل يقدّم عليها، والاتنين يتكلموا جوه التطبيق.
A mobile-first Egyptian job marketplace: employers post jobs, workers apply in one tap, and both sides message inside the app.

Stack: Next.js 15 (App Router, server actions) · TypeScript · Tailwind · PostgreSQL (`pg`) · Arabic RTL by default with an English toggle.

---

## 1. Two sign-in paths, kept apart

| Path | How it signs in | Where | Session cookie |
| --- | --- | --- | --- |
| Web | email + password (mobile + OTP when an SMS gateway is configured) | any browser | `wg_web_session` |
| Pi | Pi Network account only (`Pi.authenticate` → server verifies the access token with `GET https://api.minepi.com/v2/me`) | Pi Browser | `wg_pi_session` |

They are deliberately independent: a Pi account is not a web account, the cookies are separate, and signing in on one path never signs in the other. `users.auth_provider` records which path created the account.

- Web: `/web/signup`, `/web/login`, `/web/signup/phone` (OTP)
- Pi: `/pi/signup`, `/pi/login`
- Chooser: `/login`

**Phone OTP needs an SMS gateway.** Nothing on this deployment sends SMS, so `/web/signup/phone` says so plainly and email sign-up is the working web path. Set `SMS_ENABLED=1`, `SMS_API_URL`, `SMS_API_KEY` to switch it on (`src/lib/sms.ts`, `phone_codes` table).

**The Pi path needs the app's own API key.** With `PI_API_KEY` unset the Pi pages say the path is not enabled and nothing else changes.

## 2. Environment

| Name | Required | What it is |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `AUTH_SECRET` | yes | random string used to sign session cookies |
| `PI_API_KEY` | for the Pi path | the Pi app's Server API Key from the Pi Developer Portal |
| `PI_SANDBOX` | no | `true` runs the Pi SDK in sandbox mode |
| `ADMIN_EMAILS` | no | comma-separated emails that become admin on web sign-up |
| `ADMIN_PI_USERNAMES` | no | comma-separated Pi usernames that become admin on Pi sign-up |
| `SMS_ENABLED`, `SMS_API_URL`, `SMS_API_KEY` | no | phone OTP delivery |
| `DEV_SIGNIN_TOKEN` | **leave unset** | test-only route that mints a session; disabled when unset |

Admin bootstrap: set `ADMIN_EMAILS` / `ADMIN_PI_USERNAMES` to the owner's own identifiers before the first sign-up. With both empty, the first account created becomes admin.

## 3. Run locally

```bash
npm install
npm run db:local      # bundled PostgreSQL on 127.0.0.1:55432
cp .env.example .env
npm run db:push       # apply db/schema.sql (idempotent)
npm run dev           # http://localhost:3100
```

`npm run vercel-build` runs `dbpush` then `next build`. `dbpush` skips quietly when `DATABASE_URL` is unset, so a project can be imported before its database is connected.

## 4. What is in it

- **Workers** (free): profile with photo, governorate, trade, experience, expected daily rate, availability, ID photo for a verified badge, rating average.
- **Employers** (subscription): company profile, job posts (title, trade, description, governorate/area, pay + pay type, duration, workers needed, contact phone, open/closed), applicant review (accept/reject), worker search, in-app offers.
- **Subscriptions**: plans and prices editable by the admin, free trial with its own limits, manual payment (InstaPay / Vodafone Cash numbers set by the admin, transfer screenshot upload, admin approval), posting blocked and worker contacts locked when expired. Payment is manual on purpose; Paymob/Fawry can be added behind `subscription_requests`.
- **Messaging**: one conversation per employer/worker pair, in-app only, unread counts and notifications.
- **Trust**: reports on jobs and profiles, admin suspension, ID verification badge, two-way star ratings after a job is closed.
- **Admin**: users, jobs, reports, categories, plans, subscription requests, payment settings, stats per governorate.

## 5. Assumptions made while building

1. Phone OTP cannot be delivered without an SMS provider, so the web path ships as email + password; the OTP flow is written and switches on with the SMS variables.
2. Uploaded images (profile photo, logo, ID photo, transfer screenshot) are resized in the browser and stored in the database as data URLs. No object storage is connected; swapping in a bucket only touches the upload components.
3. Plan prices (199 EGP / 30 days / 3 posts, 1499 EGP / year / 10 posts) and the 14-day / 1-post trial are placeholders for the admin to edit in `/admin/plans`.
4. Payment is manual by design for the MVP; there is no online gateway yet.
5. Pi payments are not implemented: subscriptions are paid by InstaPay / Vodafone Cash. Pi is a sign-in path here, not a payment rail.
wel
walid group.
