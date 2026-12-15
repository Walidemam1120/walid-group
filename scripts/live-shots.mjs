import puppeteer from 'puppeteer-core';
const BASE = process.env.BASE_URL;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--lang=ar-EG'] });
const p = await (await b.createBrowserContext()).newPage();
await p.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
for (const [path, name] of [['/', 'live-01-home'], ['/login', 'live-02-login-chooser'], ['/web/signup?role=employer', 'live-03-web-signup'], ['/pi/login', 'live-04-pi-login']]) {
  await p.goto(BASE + path, { waitUntil: 'networkidle2', timeout: 60000 });
  await new Promise((r) => setTimeout(r, 800));
  await p.screenshot({ path: `/downloads/${name}.png` });
  console.log('shot', name, p.url());
}
await b.close();
