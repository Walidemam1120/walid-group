-- الوليد جورج — schema (idempotent; safe to run on every deploy)

CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_provider text NOT NULL DEFAULT 'web' CHECK (auth_provider IN ('pi','web')),
  pi_uid text UNIQUE,
  pi_username text,
  email text UNIQUE,
  password_hash text,
  role text NOT NULL CHECK (role IN ('worker','employer','admin')),
  name text,
  phone text UNIQUE,
  governorate text,
  city text,
  suspended boolean NOT NULL DEFAULT false,
  phone_verified boolean NOT NULL DEFAULT false,
  verified_badge boolean NOT NULL DEFAULT false,
  id_photo text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS worker_profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  photo text,
  category text,
  years_experience int,
  daily_rate int,
  bio text,
  available boolean NOT NULL DEFAULT true,
  rating_avg numeric(3,2) NOT NULL DEFAULT 0,
  rating_count int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS employer_profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  company_name text,
  business_type text,
  logo text,
  rating_avg numeric(3,2) NOT NULL DEFAULT 0,
  rating_count int NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  slug text PRIMARY KEY,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  active boolean NOT NULL DEFAULT true,
  sort int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  governorate text NOT NULL,
  area text,
  pay_amount int NOT NULL,
  pay_type text NOT NULL CHECK (pay_type IN ('daily','monthly','per_job')),
  duration text,
  workers_needed int NOT NULL DEFAULT 1,
  contact_phone text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed','removed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  closed_at timestamptz
);
CREATE INDEX IF NOT EXISTS jobs_status_created ON jobs (status, created_at DESC);
CREATE INDEX IF NOT EXISTS jobs_gov ON jobs (governorate);

CREATE TABLE IF NOT EXISTS applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  UNIQUE (job_id, worker_id)
);
CREATE INDEX IF NOT EXISTS applications_worker ON applications (worker_id, created_at DESC);

CREATE TABLE IF NOT EXISTS offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id uuid REFERENCES jobs(id) ON DELETE SET NULL,
  message text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS offers_worker ON offers (worker_id, created_at DESC);

CREATE TABLE IF NOT EXISTS ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id uuid NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  rater_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  ratee_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  stars int NOT NULL CHECK (stars BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (job_id, rater_id)
);

CREATE TABLE IF NOT EXISTS reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type text NOT NULL CHECK (target_type IN ('job','profile')),
  target_id uuid NOT NULL,
  reason text NOT NULL,
  note text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')),
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  resolved_by uuid REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS reports_status ON reports (status, created_at DESC);

CREATE TABLE IF NOT EXISTS plans (
  id serial PRIMARY KEY,
  code text UNIQUE NOT NULL,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  price_egp int NOT NULL DEFAULT 0,
  duration_days int NOT NULL DEFAULT 30,
  max_active_jobs int NOT NULL DEFAULT 1,
  can_browse_workers boolean NOT NULL DEFAULT false,
  is_trial boolean NOT NULL DEFAULT false,
  active boolean NOT NULL DEFAULT true,
  sort int NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id int NOT NULL REFERENCES plans(id),
  starts_at timestamptz NOT NULL DEFAULT now(),
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','canceled')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS subscriptions_employer ON subscriptions (employer_id, ends_at DESC);

CREATE TABLE IF NOT EXISTS subscription_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id int NOT NULL REFERENCES plans(id),
  amount_egp int NOT NULL,
  method text NOT NULL DEFAULT 'instapay' CHECK (method IN ('instapay','vodafone_cash')),
  screenshot text,
  note text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  decided_by uuid REFERENCES users(id) ON DELETE SET NULL
);
CREATE INDEX IF NOT EXISTS subreq_status ON subscription_requests (status, created_at DESC);

CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value text NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind text NOT NULL,
  body_ar text NOT NULL,
  body_en text NOT NULL,
  href text,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_user ON notifications (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employer_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id uuid REFERENCES jobs(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_message_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (employer_id, worker_id)
);
CREATE INDEX IF NOT EXISTS conversations_employer ON conversations (employer_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS conversations_worker ON conversations (worker_id, last_message_at DESC);

CREATE TABLE IF NOT EXISTS messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz
);
CREATE INDEX IF NOT EXISTS messages_conv ON messages (conversation_id, created_at DESC);

CREATE TABLE IF NOT EXISTS phone_codes (
  phone text PRIMARY KEY,
  code text NOT NULL,
  expires_at timestamptz NOT NULL
);

-- ---- seed: categories (admin can add / edit later) ----
INSERT INTO categories (slug, name_ar, name_en, sort) VALUES
  ('electrician','كهربائي','Electrician',10),
  ('plumber','سباك','Plumber',20),
  ('carpenter','نجار','Carpenter',30),
  ('painter','نقاش','Painter',40),
  ('mason','بنّاء','Mason',50),
  ('tiler','سيراميك','Tiler',60),
  ('welder','لحام','Welder',70),
  ('ac-technician','فني تكييف','AC technician',80),
  ('machine-operator','مشغّل ماكينات','Machine operator',90),
  ('factory-worker','عامل مصنع','Factory worker',100),
  ('driver','سائق','Driver',110),
  ('security','أمن','Security',120),
  ('cleaner','عامل نظافة','Cleaner',130),
  ('helper','مساعد / عمالة عامة','Helper / general labor',140),
  ('other','أخرى','Other',150)
ON CONFLICT (slug) DO NOTHING;

-- ---- seed: plans (prices are placeholders the admin edits) ----
INSERT INTO plans (code, name_ar, name_en, price_egp, duration_days, max_active_jobs, can_browse_workers, is_trial, sort) VALUES
  ('trial','تجربة مجانية','Free trial',0,14,1,false,true,5),
  ('monthly','باقة شهرية','Monthly',199,30,3,true,false,10),
  ('yearly','باقة سنوية','Yearly',1499,365,10,true,false,20)
ON CONFLICT (code) DO NOTHING;

-- ---- seed: settings ----
INSERT INTO settings (key, value) VALUES
  ('instapay_number',''),
  ('vodafone_cash_number',''),
  ('trial_days','14'),
  ('trial_max_jobs','1'),
  ('contact_whatsapp','')
ON CONFLICT (key) DO NOTHING;
