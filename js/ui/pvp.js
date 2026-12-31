// "Sfida un amico": the screen with your QR code (and the deck it carries) and the camera to read your friend's; then
// the game, in fight.js. The two QR libraries (js/vendor) are loaded only here, the reader only where the browser has
// no QR reader of its own (iPhone). Rules in docs/modalita-sfida.md, "Sfida tra due giocatori".
import { state, loadPvp, savePvp } from '../store.js';
import { $, esc, buzz } from '../util.js';
import { battleDeck, battleCatalysts, fitsPoints } from '../duel.js';
import { cardIndex } from '../cards.js';
import { DECK_POINTS } from '../appsettings.js';
import { duel, selectDeck, duelSeen } from '../actions.js';
import { PROTO, makeOffer, encode, decode, pairError, newMatch, matchCatalysts, replay } from '../pvp.js';
import { t } from '../i18n.js';
import { ICONS } from './card.js';
import { listHTML } from './catalysts.js';
import * as fight from './fight.js';

let byId = () => null, deckCard = () => '', onClose = () => {};
// The screen: this phone's number for the game (kept while the screen is open, so a QR already read stays good),
// its offer, the friend's offer once read, 'show' (your QR) or 'scan' (the camera), and the camera itself.
let nonce = 0, offer = null, theirs = null, mode = 'show', stream = null, timer = 0, reader = null, error = '';

const X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
const CAM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M8 12h8"/></svg>';

/* ---- the libraries ---- */
const loaded = {};
function script(src) {
  return loaded[src] ??= new Promise((ok, ko) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = ok;
    s.onerror = () => { delete loaded[src]; s.remove(); ko(new Error(src)); };
    document.head.append(s);
  });
}

/** The QR as an SVG: black modules on white with the quiet zone around, readable in either theme. */
function qrSVG(text) {
  const q = window.qrcode(0, 'M');
  q.addData(text, 'Alphanumeric');
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c} ${r}h1v1h-1z`;
  return `<svg viewBox="-4 -4 ${n + 8} ${n + 8}" shape-rendering="crispEdges" aria-hidden="true"><rect x="-4" y="-4" width="${n + 8}" height="${n + 8}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}

/** A function that reads the QR codes in a video frame: the browser's own reader, or jsQR. */
async function makeReader() {
  if ('BarcodeDetector' in window) {
    try {
      if ((await window.BarcodeDetector.getSupportedFormats()).includes('qr_code')) {
        const det = new window.BarcodeDetector({ formats: ['qr_code'] });
        return async v => (await det.detect(v)).map(r => r.rawValue);
      }
    } catch (e) { /* no usable reader: jsQR below */ }
  }
  await script('js/vendor/jsQR.min.js');
  const cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
  return async v => {
    const w = v.videoWidth, h = v.videoHeight;
    if (!w || !h) return [];
    const k = Math.min(1, 640 / Math.max(w, h)); // smaller frames are read faster, and a QR fills the view anyway
    cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    cx.drawImage(v, 0, 0, cv.width, cv.height);
    const r = window.jsQR(cx.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' });
    return r ? [r.data] : [];
  };
}

/* ---- the screen ---- */
const foeName = o => o.name || t('pvp.foe');

function makeMine() {
  const d = duel(), ids = battleDeck(state.game, byId);
  offer = ids ? makeOffer(ids.map(byId), d.names[d.sel] || '', nonce, battleCatalysts(state.game)) : null;
}

/** Before the start, the catalysts of the friend's deck; if one of the two has none, that the game is without. */
function catsHTML() {
  if (!offer || !theirs || !(offer.cats?.length || theirs.cats?.length)) return '';
  const m = matchCatalysts({ mine: offer, theirs });
  return m ? `<div class="pv-cats"><h3>${t('cats.theirs')}</h3>${listHTML(m.e, true)}</div>` : `<p class="pv-nocats">${t('cats.none')}</p>`;
}

function draw() {
  const d = duel();
  const top = `<div class="ft-top"><button class="icon ft-quit" data-act="close" aria-label="${t('common.close')}">${X}</button><h2 class="pv-title">${t('pvp.title')}</h2><span class="ft-sp"></span></div>`;
  let body;
  if (mode === 'scan') {
    body = `<section class="pv-box"><p class="pv-step"><b>2</b>${t('pvp.scanning')}</p>
<div class="pv-cam"><video id="pvVideo" playsinline muted></video><span class="pv-frame"></span></div>
<p class="pv-err" role="alert">${esc(error)}</p>
<button class="btn" data-act="stop">${t('common.cancel')}</button></section>`;
  } else {
    const qr = offer && window.qrcode ? qrSVG(encode(offer)) : '';
    const decks = d.decks.length > 1
      ? `<div class="pv-decks"><h3>${t('pvp.deck')}</h3><div class="dk-list">${d.decks.map((_, i) => deckCard(d, i, { edit: false })).join('')}</div></div>` : '';
    const read = theirs
      ? `<div class="pv-ok">${ICONS.owned}<span>${t('pvp.scanned', { name: esc(foeName(theirs)) })}</span></div>${catsHTML()}<button class="btn" data-act="scan">${t('pvp.rescan')}</button>`
      : `<button class="btn pri pv-scan" data-act="scan">${CAM}<span>${t('pvp.scan')}</span></button>`;
    body = `<section class="pv-box"><p class="pv-step"><b>1</b>${t('pvp.show')}</p>
<div class="pv-qr" role="img" aria-label="${t('pvp.qr')}">${qr}</div>${decks}</section>
<section class="pv-box"><p class="pv-step"><b>2</b>${t('pvp.scanStep')}</p>${read}<p class="pv-err" role="alert">${esc(error)}</p></section>
<button class="btn pri pv-go" data-act="start"${theirs ? '' : ' disabled'}>${t('pvp.start')}</button>
<p class="pv-hint">${t('pvp.startHint')}</p>`;
  }
  $('pvp').innerHTML = top + `<div class="pv-body">${body}</div>`;
}

function showError(msg) {
  error = msg;
  const el = $('pvp').querySelector('.pv-err');
  if (el) el.textContent = msg;
}

async function startScan() {
  error = '';
  mode = 'scan';
  draw();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('camera');
    reader ??= await makeReader().catch(() => { throw new Error('lib'); });
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
  } catch (e) {
    stopScan();
    mode = 'show';
    draw();
    return showError(t(e.message === 'lib' ? 'pvp.err.lib' : 'pvp.err.camera'));
  }
  if (mode !== 'scan' || !$('pvpDlg').open) return stopScan(); // cancelled while the camera was starting
  const v = $('pvVideo');
  v.srcObject = stream;
  await v.play().catch(() => { /* it plays once it has frames */ });
  loop();
}

async function loop() {
  if (mode !== 'scan' || !stream) return;
  let found = [];
  try { found = await reader($('pvVideo')); } catch (e) { /* a frame not ready yet */ }
  for (const text of found) if (scanned(text)) return;
  timer = setTimeout(loop, 180);
}

function stopScan() {
  clearTimeout(timer);
  for (const tr of stream?.getTracks() || []) tr.stop();
  stream = null;
}

/** A QR read by the camera: true if it is the friend's, and then the screen goes back to your QR. */
export function scanned(text) {
  const r = decode(text);
  // A deck over the points (R6) can only come from a tampered or a newer QR: both phones of this version check it.
  const err = r.err || (r.offer.cards.some(c => !byId(c.id)) ? 'version'
    : !fitsPoints(r.offer.cards.map(c => c.id), byId) ? 'points' : pairError(offer, r.offer));
  if (err) { showError(t('pvp.err.' + err, { n: DECK_POINTS })); return false; }
  theirs = r.offer;
  error = '';
  buzz([30, 50, 60]);
  stopScan();
  mode = 'show';
  draw();
  return true;
}

function go() {
  if (!theirs || !offer) return;
  const m = newMatch(offer, theirs);
  savePvp(m);
  $('pvpDlg').close();
  play(m);
}

function play(m) {
  fight.start({ pvp: m, foe: foeName(m.theirs), onClose });
}

/** A saved game that this phone can still play: made by this version of the rules (PROTO), its cards all in the
 *  catalogue, its moves replay. */
function playable(m) {
  try {
    if (m?.proto !== PROTO || !m.mine?.cards || !m.theirs?.cards || !Array.isArray(m.moves)) return false;
    if ([...m.mine.cards, ...m.theirs.cards].some(c => !byId(c.id))) return false;
    if ([m.mine, m.theirs].some(o => !fitsPoints(o.cards.map(c => c.id), byId))) return false;
    replay(m);
    return true;
  } catch (e) { return false; }
}

/** The game saved on this phone, if it can be played. */
export function saved() {
  const m = loadPvp();
  if (m && !playable(m)) { savePvp(null); return null; }
  return m;
}

/** "Sfida un amico" in the tab: resume the game saved, or open the QR screen (the first time, after the explanation). */
export async function open() {
  const m = saved();
  if (m) return play(m);
  if (!duel().won || !battleDeck(state.game, byId)) return;
  if (!duel().seen.pvp) return $('pvpIntroDlg').showModal();
  nonce = crypto.getRandomValues(new Uint32Array(1))[0];
  theirs = null;
  mode = 'show';
  error = '';
  makeMine();
  draw();
  $('pvpDlg').showModal();
  try { await script('js/vendor/qrcode.js'); } catch (e) { return showError(t('pvp.err.lib')); }
  if ($('pvpDlg').open && mode === 'show') draw();
}

export function init(cat, opts) {
  byId = cardIndex(cat);
  deckCard = opts.deckCard;
  onClose = opts.onClose;
  $('pvp').addEventListener('click', e => {
    const sel = e.target.closest('[data-sel]');
    if (sel) {
      // Another deck: a new QR, with the same number (a friend who already read the old one must read it again).
      selectDeck(+sel.dataset.sel);
      makeMine();
      return draw();
    }
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') return $('pvpDlg').close();
    if (act === 'scan') return startScan();
    if (act === 'stop') { stopScan(); mode = 'show'; error = ''; return draw(); }
    if (act === 'start') return go();
  });
  $('pvpDlg').addEventListener('close', () => { stopScan(); mode = 'show'; $('pvp').innerHTML = ''; onClose(); });
  $('pvpIntroOk').addEventListener('click', () => $('pvpIntroDlg').close());
  $('pvpIntroDlg').addEventListener('close', () => { duelSeen('pvp'); open(); });
}
