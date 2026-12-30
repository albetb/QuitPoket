// The iPhone's start screens (icons/start/<width>x<height>.png): what iOS shows from the tap on the Home icon to the
// app's first drawing, white without them. They are the first frame of the app's own start screen (#splash in
// index.html, with no script run: the flat green and the icon), so the two follow each other with no jump.
//
//   node tools/start-images.mjs
//
// Run it again when #splash changes or a new iPhone has a screen of another size (add it to SCREENS). It draws the
// images with Chrome (as npm run perf does) and writes their <link>s in index.html, between "start images" marks.
// One set for both themes: the theme is chosen in the app, and a <link> only knows the phone's.
// Not in sw.js APP: only iOS reads them, when the app is added to the Home screen.
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { launch } from './perf/chrome.mjs';

// [width, height, pixel ratio, status bar] in points, upright. The iPhones that can run the app (Safari 17.5, for
// light-dark()). The page starts under the status bar: the image is centred on the page, not on the screen.
const SCREENS = [
  [375, 667, 2, 20], // SE 2, SE 3
  [375, 812, 3, 47], // XS, 11 Pro, 12 mini, 13 mini
  [414, 896, 2, 48], // XR, 11
  [414, 896, 3, 44], // XS Max, 11 Pro Max
  [390, 844, 3, 47], // 12, 13, 14, 16e, 17e
  [428, 926, 3, 47], // 12 Pro Max, 13 Pro Max, 14 Plus
  [393, 852, 3, 59], // 14 Pro, 15, 15 Pro, 16
  [430, 932, 3, 59], // 14 Pro Max, 15 Plus, 15 Pro Max, 16 Plus
  [402, 874, 3, 62], // 16 Pro, 17, 17 Pro
  [440, 956, 3, 62], // 16 Pro Max, 17 Pro Max
  [420, 912, 3, 68], // Air
];
const DIR = 'icons/start/', MARKS = /(<!-- start images[^>]*-->\n)[\s\S]*?(<!-- \/start images -->)/;

const root = new URL('../', import.meta.url), index = new URL('index.html', root);
const html = await readFile(index, 'utf8');
const splash = /<style>\s*:root\{color-scheme[\s\S]*?<\/style>\s*<div id="splash"[\s\S]*?(?=<script>)/.exec(html)?.[0];
if (!splash || !MARKS.test(html)) throw new Error('index.html: non trovo #splash o i segni "start images"');

await rm(new URL(DIR, root), { recursive: true, force: true });
await mkdir(new URL(DIR, root), { recursive: true });
const browser = await launch();
let bytes = 0;
try {
  const page = await browser.page();
  await page.send('Page.enable');
  const { frameTree } = await page.send('Page.getFrameTree');
  await page.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: `<!DOCTYPE html>${splash}<style>.sp-c{margin-top:var(--bar)}#splash *{animation:none!important}</style>` });
  for (const [w, h, ratio, bar] of SCREENS) {
    await page.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: ratio, mobile: false });
    await page.send('Runtime.evaluate', { expression: `document.documentElement.style.setProperty('--bar','${bar / 2}px');new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))`, awaitPromise: true });
    const { data } = await page.send('Page.captureScreenshot', { format: 'png' });
    const png = Buffer.from(data, 'base64');
    bytes += png.length;
    await writeFile(new URL(`${DIR}${w * ratio}x${h * ratio}.png`, root), png);
  }
} finally { await browser.close(); }

const links = SCREENS.map(([w, h, ratio]) => `<link rel="apple-touch-startup-image" media="(device-width:${w}px) and (device-height:${h}px) and (-webkit-device-pixel-ratio:${ratio}) and (orientation:portrait)" href="${DIR}${w * ratio}x${h * ratio}.png">\n`).join('');
await writeFile(index, html.replace(MARKS, (_, a, b) => a + links + b));
console.log(`${SCREENS.length} immagini in ${DIR}, ${Math.round(bytes / 1024)} kB in tutto`);
