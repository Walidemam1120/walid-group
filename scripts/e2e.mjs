import puppeteer from 'puppeteer-core';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3100';
const TOKEN = process.env.DEV_SIGNIN_TOKEN || '';
const OUT = process.env.OUT_DIR || '/downloads';
mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--lang=ar-EG'],
});
const log = (...a) => console.log(...a);

async function newPage() {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  page.on('pageerror', (e) => log('PAGEERROR', e.message));
  return page;
}
async function shot(page, name) {
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: true });
  log('shot', name);
}
async function setValue(page, selector, value) {
  await page.waitForSelector(selector, { timeout: 15000 });
  await page.$eval(selector, (el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}
async function clickText(page, text, tag = 'button') {
  const ok = await page.evaluate((t, g) => {
    const el = [...document.querySelectorAll(g)].find((e) => (e.textContent || '').includes(t));
    if (el) { el.click(); return true; }
    return false;
  }, text, tag);
  if (!ok) throw new Error(`no ${tag} with text ${text}`);
  await new Promise((r) => setTimeout(r, 2500));
}
async function go(page, path) {
  await page.goto(BASE + path, { waitUntil: 'networkidle2', timeout: 60000 });
}
const signIn = (page, uid, role, name, next) =>
  go(page, `/api/dev/sign-in?token=${TOKEN}&uid=${uid}&role=${role}&name=${encodeURIComponent(name)}&next=${encodeURIComponent(next)}`);

// 1 landing
const p1 = await newPage();
await go(p1, '/');
await shot(p1, 'wg-01-landing');

// 2 web signup form
await go(p1, '/web/signup?role=employer');
await shot(p1, 'wg-02-web-signup');

// 3 pi path page
await go(p1, '/pi/login');
await shot(p1, 'wg-03-pi-login');

// 4 employer profile
await signIn(p1, 'employer1', 'employer', 'أحمد سمير', '/employer/profile');
await setValue(p1, 'input[name=company_name]', 'ورشة النيل للتصنيع');
await setValue(p1, 'select[name=business_type]', 'workshop');
await setValue(p1, 'select[name=governorate]', 'sharqia');
await setValue(p1, 'input[name=city]', 'العاشر من رمضان');
await setValue(p1, 'input[name=phone]', '01011112222');
await clickText(p1, 'حفظ');
await shot(p1, 'wg-04-employer-home');

// 5 post a job
await go(p1, '/employer/jobs/new');
await setValue(p1, 'input[name=title]', 'مطلوب ٢ فنيين تكييف');
await setValue(p1, 'select[name=category]', 'ac-technician');
await setValue(p1, 'textarea[name=description]', 'تركيب وصيانة تكييفات سبليت في مصنع بالعاشر من رمضان. شغل ٦ أيام في الأسبوع والأجر يومي، والسكن متاح لو من محافظة تانية. مطلوب خبرة سنة على الأقل.');
await setValue(p1, 'select[name=governorate]', 'sharqia');
await setValue(p1, 'input[name=area]', 'العاشر من رمضان');
await setValue(p1, 'input[name=pay_amount]', '450');
await setValue(p1, 'select[name=pay_type]', 'daily');
await setValue(p1, 'input[name=workers_needed]', '2');
await setValue(p1, 'input[name=duration]', 'شهر');
await shot(p1, 'wg-05-new-job-form');
await clickText(p1, 'نشر الوظيفة');
const jobId = p1.url().split('/employer/jobs/')[1].split('?')[0];
log('jobId', jobId);

// 6 worker
const p2 = await newPage();
await signIn(p2, 'worker1', 'worker', 'محمود عبد الرحمن', '/worker/profile');
await setValue(p2, 'select[name=governorate]', 'sharqia');
await setValue(p2, 'input[name=city]', 'بلبيس');
await setValue(p2, 'select[name=category]', 'ac-technician');
await setValue(p2, 'input[name=years_experience]', '6');
await setValue(p2, 'input[name=daily_rate]', '400');
await setValue(p2, 'textarea[name=bio]', 'فني تكييفات خبرة ٦ سنين، شغال في تركيب وصيانة السبليت والمركزي، ومعايا عدة كاملة.');
await setValue(p2, 'input[name=phone]', '01099998888');
await clickText(p2, 'حفظ');
await shot(p2, 'wg-06-worker-home');

await go(p2, '/jobs');
await shot(p2, 'wg-07-jobs-list');
await go(p2, `/jobs/${jobId}`);
await shot(p2, 'wg-08-job-detail');
await clickText(p2, 'قدّم على الوظيفة');
await shot(p2, 'wg-09-applied');

// 7 worker messages employer
await clickText(p2, 'راسل صاحب العمل');
await setValue(p2, 'textarea[name=body]', 'السلام عليكم، أنا محمود فني تكييفات خبرة ٦ سنين. الوظيفة لسه متاحة؟ ومكان السكن فين؟');
await clickText(p2, 'إرسال');
await shot(p2, 'wg-10-worker-thread');

// 8 employer accepts + replies
await go(p1, `/employer/jobs/${jobId}`);
await shot(p1, 'wg-11-applicants');
await clickText(p1, 'قبول');
await go(p1, '/messages');
await shot(p1, 'wg-12-employer-messages');
await clickText(p1, 'محمود عبد الرحمن', 'a');
await setValue(p1, 'textarea[name=body]', 'وعليكم السلام يا محمود. متاحة، والسكن في سكن الورشة نفسه. ابعتلي ميعاد تقدر تبدأ فيه.');
await clickText(p1, 'إرسال');
await shot(p1, 'wg-13-employer-thread');

// 9 worker sees accepted
await go(p2, '/worker/applications');
await shot(p2, 'wg-14-worker-applications');

// 10 admin
const p3 = await newPage();
await signIn(p3, 'admin1', 'admin', 'وليد إمام', '/admin');
await shot(p3, 'wg-15-admin-dashboard');
await go(p3, '/admin/plans');
await shot(p3, 'wg-16-admin-plans');

await browser.close();
log('done');
