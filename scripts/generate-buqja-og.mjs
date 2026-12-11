// One-off: render the 1200×630 share image with a real browser, because next/og
// cannot shape Arabic. Needs network access for Google Fonts.
// Run: node scripts/generate-buqja-og.mjs
import fs from 'node:fs';
import { chromium } from '@playwright/test';

const uri = (file) => `data:image/svg+xml;base64,${fs.readFileSync(`public/brand/${file}`).toString('base64')}`;

const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Aref+Ruqaa:wght@700&family=Tajawal:wght@500&display=block">
<style>
body{margin:0;width:1200px;height:630px;background:#F3EADB;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative}
img{width:230px;height:230px}
h1{margin:6px 0 0;font:700 130px/1.35 'Aref Ruqaa';color:#8A1C2B}
p{margin:6px 0 44px;font:500 46px/1.4 'Tajawal';color:#2B1D17}
div{position:absolute;bottom:24px;left:0;width:1200px;height:42px;background:url('${uri('patterns/tatreez-band-tile-saffron.svg')}') repeat-x}
</style></head><body>
<img src="${uri('buqja-mark-burgundy.svg')}" alt="">
<h1>بُقجة</h1>
<p>كل زينتك بصُرّة وحدة</p>
<div></div>
</body></html>`;

// Uses the installed Edge so no browser download is needed.
const browser = await chromium.launch({ channel: process.env.OG_BROWSER_CHANNEL || 'msedge' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'src/app/opengraph-image.png' });
await browser.close();
fs.writeFileSync('src/app/opengraph-image.alt.txt', 'بُقجة — كل زينتك بصُرّة وحدة');
console.log('opengraph-image.png written');
