import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE_URL, TOKEN = process.env.DEV_SIGNIN_TOKEN;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
async function page(uid, role, name, next) {
  const ctx = await b.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
  await p.goto(`${BASE}/api/dev/sign-in?token=${TOKEN}&uid=${uid}&role=${role}&name=${encodeURIComponent(name)}&next=${encodeURIComponent(next)}`, { waitUntil: 'networkidle2' });
  return p;
}
const emp = await page('employer1', 'employer', 'أحمد سمير', '/employer/jobs');
const jobLink = await emp.evaluate(() => [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')).find((h) => h && h.startsWith('/employer/jobs/') && h.split('/').length === 4));
await emp.goto(BASE + jobLink, { waitUntil: 'networkidle2' });
await emp.screenshot({ path: '/downloads/wg-11-applicants.png' });
const w = await page('worker1', 'worker', 'محمود عبد الرحمن', '/messages');
await w.screenshot({ path: '/downloads/wg-12-worker-messages.png' });
const t = await w.evaluate(() => [...document.querySelectorAll('a')].map((a) => a.getAttribute('href')).find((h) => h && h.startsWith('/messages/') && h.split('/').length === 3));
if (t) { await w.goto(BASE + t, { waitUntil: 'networkidle2' }); await w.screenshot({ path: '/downloads/wg-10-worker-thread.png' }); }
await b.close();
console.log('shots done', jobLink, t);
