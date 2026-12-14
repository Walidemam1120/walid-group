# نشر الوليد جروب — خطوات النشر

الريبو: https://github.com/Walidemam1120/walid-group

## 1) مشروع Vercel (لازم من حساب المالك)
توكن Vercel المتاح للوكيل ينشر على مشروع apexai فقط ومش قادر ينشئ مشروع جديد.
- vercel.com/new → استورد `Walidemam1120/walid-group` → Framework: Next.js → Deploy.

## 2) قاعدة البيانات
- المشروع → Storage → Create Database → Neon (خطة مجانية) → اربطها بالمشروع.
- Vercel بيحط `DATABASE_URL` تلقائياً. بعد كده:
  `DATABASE_URL=... node scripts/dbpush.mjs` أو أعد النشر (vercel-build بينفذ dbpush الأول).

## 3) متغيرات البيئة
| المفتاح | القيمة |
| --- | --- |
| `AUTH_SECRET` | سلسلة عشوائية طويلة |
| `ADMIN_EMAILS` | إيميل المالك (بيبقى أدمن أول ما يسجل من الويب) |
| `ADMIN_PI_USERNAMES` | يوزر الباي بتاعه (اختياري) |
| `PI_API_KEY` | مفتاح تطبيق الباي الجديد من Pi Developer Portal |
| `PI_SANDBOX` | `false` في الإنتاج |
| `SMS_ENABLED` + `SMS_API_URL` + `SMS_API_KEY` | لتشغيل كود الموبايل |
| `DEV_SIGNIN_TOKEN` | **مايتحطش أبداً** في الإنتاج |

## 4) بوابة الباي (لازم من حساب المالك)
- Pi Developer Portal → تطبيق جديد → اسم الوليد جروب.
- App Configuration: الـ URL بعد النشر + ملف التحقق `validation-key.txt`.
- Pi Sign-In: Server API Key → يتحط في `PI_API_KEY`.
- PiNet subdomain لو مطلوب، والدومين `.pi` لو حيبقى له.
- مفتاح apexai بتاع تطبيق تاني ومش ينفع هنا.

## 5) اللي بيتحط من لوحة الأدمن بعد أول دخول
- `/admin/settings`: أرقام InstaPay وفودافون كاش + أيام ووظائف التجربة.
- `/admin/plans`: أسعار وحدود الباقات.
- `/admin/categories`: الحرف.

## 6) فحص سريع بعد النشر
- الصفحة الرئيسية بتفتح عربي RTL، وحالة فاضية حقيقية لو مفيش وظائف.
- `/web/signup` بيعمل حساب ويب ويوديك على الملف.
- `/pi/login` بيقول "مش مفعّل" لحد ما `PI_API_KEY` يتحط.
- `/admin` بيشتغل لحساب الأدمن فقط.
