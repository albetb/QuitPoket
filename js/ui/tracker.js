// Tracker view: smoke button, savings, last 7 days, calendar and the day sheet.
import { state } from '../store.js';
import { $, pad, dateKey, dayOf, dayStart, typedMoment, parse, prevKey, nextKey, fmtMoney, fmt1, nowHM, buzz } from '../util.js';
import { countOn, dayVal, color, rings, savings, weekAvg, perCig, startKey, isSim, simCigs } from '../stats.js';
import { addSmoke, delSmoke, setSim } from '../actions.js';
import { RARITIES } from '../cards.js';
import { BASE_TIERS, SIM_MIN, SIM_MAX } from '../appsettings.js';
import { bonusRows } from '../weekly.js';
import { t, fmtDate } from '../i18n.js';
import { roll, shownOf } from './roll.js';
import { dayCarousel } from './days.js';

/** The first of today's month: at 2 at night of the 1st, still that of the month before. */
const thisMonth = () => { const d = parse(dayOf(Date.now())); d.setDate(1); return d; };
let view = thisMonth();
let sel = null;
let days; // the day sheet's carousel
let tt;

export function toast(m) {
  $('sub').textContent = m;
  clearTimeout(tt);
  tt = setTimeout(() => { tt = null; renderSub(); }, 2600);
}

function renderSub() {
  const last = state.smokes[state.smokes.length - 1];
  if (!last) { $('sub').textContent = ''; return; }
  const mins = Math.round((Date.now() - last.t) / 60000);
  const ago = mins < 1 ? t('tracker.agoNow')
    : mins < 60 ? t('tracker.agoMin', { m: mins })
    : mins < 1440 ? t('tracker.agoHours', { h: Math.floor(mins / 60), m: mins % 60 })
    : t('tracker.agoDays', { n: Math.floor(mins / 1440) });
  $('sub').textContent = t('tracker.last', { ago });
}

// "Undo" only for a cigarette logged within the last minute (older ones go from the day sheet).
const UNDO_MS = 60000;
let ut;
function renderUndo() {
  clearTimeout(ut);
  const last = state.smokes[state.smokes.length - 1];
  const left = last ? UNDO_MS - (Date.now() - last.t) : 0;
  const on = left > 0;
  $('undo').disabled = !on;
  $('undo').style.visibility = on ? '' : 'hidden';
  if (on) ut = setTimeout(renderUndo, left + 50);
}

// The average's colour: a rarity, from Legendary (0) down to Common (21 and more).
const tierColor = m => RARITIES[BASE_TIERS.find(([top]) => top === null || m <= top)[1]].color;

function renderPill() {
  const p = $('basePill'), m = state.cfg.base;
  p.hidden = !state.setup.done;
  if (p.hidden) return;
  p.innerHTML = `<span>${m}</span>`;
  p.setAttribute('aria-label', t('tracker.basePillLabel', { n: m }));
  p.style.setProperty('--rc', tierColor(m));
  p.classList.toggle('one', String(m)[0] === '1');
  p.classList.toggle('grey', tierColor(m) === RARITIES[0].color);
}

/** The Sunday packs for every average: each row has its colour on the left edge, the user's is all tinted. */
function openBonus() {
  const m = state.cfg.base;
  $('bonusRows').innerHTML = bonusRows().map(({ from, to, packs }) => {
    const range = to === null ? `${from}+` : from === to ? `${from}` : `${from}–${to}`;
    const mine = m >= from && (to === null || m <= to);
    return `<tr${mine ? ' class="mine"' : ''} style="--rc:${tierColor(from)}"><td>${range}</td><td>${packs}</td></tr>`;
  }).join('');
  $('bonusDlg').showModal();
}

// From 100 € on no cents (€123, not €123,45), from two digits on no decimals (12, not 12,4): the numbers must fit.
const moneyText = v => fmtMoney(v, state.cfg.currency, Math.round(v * 100) / 100 >= 100 ? 0 : 2);
const avgText = v => fmt1(Math.round(v * 10) / 10 >= 10 ? Math.round(v) : v);

/** The savings simulation: what it is, and how many a day it counts. */
function openSim() {
  $('simN').value = simCigs();
  $('simDlg').showModal();
}

/** Write el's HTML only when it changed: the tracker is drawn again at every save and every 30 s, also while hidden. */
const drawn = {};
function draw(id, html) { if (drawn[id] !== html) $(id).innerHTML = drawn[id] = html; }

export function render() {
  const cfg = state.cfg, tk = dayOf(Date.now()), today = parse(tk);
  renderPill();
  const nT = countOn(tk);
  $('todayN').textContent = nT;
  const C = 282.7, r = rings(nT);
  $('ring').style.strokeDashoffset = C * (1 - r.ratio);
  $('ring').style.stroke = r.color;
  // Above the average: the second ring, over the first (hidden at 0, where its round ends would leave a dot).
  $('over').classList.toggle('on', r.over > 0);
  for (const c of $('over').children) c.style.strokeDashoffset = C * (1 - r.over);
  if (!tt) renderSub();
  renderUndo();

  // Started at 0: the savings are a simulation, explained (and changed) from the "?".
  const sim = isSim();
  $('simHelp').hidden = !sim;
  $('savedLbl').textContent = sim ? t('tracker.savedSim', { n: simCigs() }) : t('tracker.saved');
  const avg = weekAvg();
  $('sAvg').classList.toggle('over', state.setup.done && avg > cfg.base);
  const money = savings().money;
  // Fitted once, to the longer of the texts shown before and after (no measuring at every frame); again at the end.
  const long = (k, el, v, f) => { const a = f(shownOf(k) ?? v), b = f(v); $(el).textContent = a.length >= b.length ? a : b; };
  long('saved', 'saved', money, moneyText); long('avg', 'sAvg', avg, avgText);
  fitTop();
  roll('saved', money, (v, last) => { $('saved').textContent = moneyText(v); if (last) fitTop(); }, moneyText);
  roll('avg', avg, (v, last) => { $('sAvg').textContent = avgText(v); if (last) fitTop(); }, avgText);

  const wk = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today); d.setDate(d.getDate() - 6 + i);
    const k = dateKey(d);
    return { d, k, v: dayVal(k) };
  });
  const wmax = Math.max(cfg.base || 1, ...wk.map(w => w.v.n), 1);
  // The bar's height is a share (--h) of the room its column leaves it, under the number and over the day (B1).
  draw('week', wk.map(({ d, k, v }) => `<button class="bar" data-k="${k}" aria-label="${t('tracker.weekBar', { day: fmtDate(d, { weekday: 'long', day: 'numeric' }), n: v.n })}"><span><em>${v.kind === 'off' ? '–' : v.n}</em><i style="--h:${v.kind === 'off' ? 0 : v.n / wmax};background:${v.kind === 'off' ? 'var(--line)' : color(v.n, k)}"></i></span>${fmtDate(d, { weekday: 'short' }).slice(0, 3)}</button>`).join(''));

  const y = view.getFullYear(), m = view.getMonth(), dim = new Date(y, m + 1, 0).getDate();
  $('monthTitle').textContent = fmtDate(view, { month: 'long', year: 'numeric' });
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  // Whole weeks: the first and last rows are filled with the days of the months before and after, faded (.out).
  const cells = Math.ceil((lead + dim) / 7) * 7;
  // How far today's glass goes past the day: 1px, rounded to whole pixels of the screen (.day.today).
  const px = globalThis.devicePixelRatio || 1, edge = Math.max(1, Math.round(px)) / px;
  let h = '';
  for (let i = 1 - lead; i <= cells - lead; i++) {
    const date = new Date(y, m, i), d = date.getDate(), out = i < 1 || i > dim, k = dateKey(date), v = dayVal(k);
    const cls = ['day', out ? 'out' : '', v.kind !== 'off' ? 'on' : '', v.kind === 'off' && k > tk ? 'off' : '', k === tk ? 'today' : ''].join(' ');
    const st = (v.kind !== 'off' ? `background-color:${color(v.n, k)};` : '') + (k === tk ? `--edge:${edge}px` : '');
    const label = v.kind === 'off' ? '' : v.n;
    h += `<button class="${cls}" data-k="${k}" style="${st}" aria-label="${t('tracker.calDay', { day: out ? fmtDate(date, { day: 'numeric', month: 'long' }) : d, n: v.n })}"><span class="d">${d}</span><span class="c">${label}</span></button>`;
  }
  draw('grid', h);
  $('next').disabled = y > today.getFullYear() || (y === today.getFullYear() && m >= today.getMonth());
  if (sel) renderDay();
}

/** One slide of the day sheet: the day `k`, or nothing (after today). Its times are rewritten only when they change,
 *  not to lose the focus of a delete button. */
function fillDay(el, k) {
  if (!el) return;
  const [title, meta, note, times] = el.children;
  const today = dayOf(Date.now());
  el.hidden = k > today;
  if (el.hidden) return;
  // In order of time: the hours after midnight, which end the day, are at the bottom.
  const from = dayStart(k), to = dayStart(nextKey(k)), list = state.smokes.filter(s => s.t >= from && s.t < to);
  title.textContent = k === today ? t('day.today') : fmtDate(parse(k), { weekday: 'long', day: 'numeric', month: 'long' });
  meta.textContent = t('day.count', { n: list.length, money: fmtMoney(list.length * perCig(k), state.cfg.currency) });
  note.hidden = !(dayVal(k).kind === 'off' && k < startKey());
  if (!note.hidden) note.textContent = t('day.noteBefore');
  const html = list.map(s => { const d = new Date(s.t); return `<li>${pad(d.getHours())}:${pad(d.getMinutes())}<button data-del="${s.id}" aria-label="${t('common.delete')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></li>`; }).join('');
  if (times.dayHTML !== html) times.innerHTML = times.dayHTML = html;
}

const hasNext = () => sel !== null && sel < dayOf(Date.now());

function renderDay() {
  const [mid, prev, next] = $('dayTrack').children;
  fillDay(mid, sel); fillDay(prev, prevKey(sel)); fillDay(next, nextKey(sel));
  // Not `disabled`: an arrow that has just brought to today must keep the focus.
  $('nextDay').setAttribute('aria-disabled', !hasNext());
  days.measure();
}

/** The day before (-1) or after (1) in the open sheet; the calendar behind goes to its month once the row is still. */
function stepDay(d) {
  // The focus on a time's delete button would be lost with the list: to the title.
  if ($('times').contains(document.activeElement)) $('detTitle').focus({ preventScroll: true });
  sel = (d < 0 ? prevKey : nextKey)(sel);
  const day = parse(sel);
  view = new Date(day.getFullYear(), day.getMonth(), 1);
  renderDay();
  $('dayLive').textContent = `${$('detTitle').textContent}. ${$('detMeta').textContent}`;
}

/** A label or number of the two top boxes on one line: from its CSS size down to 9px until it fits (the boxes keep their size). */
function fitLine(el) {
  el.style.fontSize = '';
  const w = el.clientWidth, sw = el.scrollWidth;
  if (!w || sw <= w) return;
  el.style.fontSize = Math.max(9, Math.floor(parseFloat(getComputedStyle(el).fontSize) * w / sw * 10) / 10) + 'px';
}
// Not while the tab is hidden (measuring lays the page out for nothing): the observer in init() refits it when shown.
const fitTop = () => $('view-tracker').hidden || document.querySelectorAll('.top2 .lbl, .top2 .num').forEach(fitLine);

export function init() {
  // Refit when the boxes change size (rotation, the tab shown after being hidden).
  new ResizeObserver(fitTop).observe(document.querySelector('.top2'));
  $('basePill').addEventListener('click', openBonus);
  $('bonusOk').addEventListener('click', () => $('bonusDlg').close());
  $('simHelp').addEventListener('click', openSim);
  // Whole numbers from SIM_MIN to SIM_MAX only: no sign, decimals or exponent typed or pasted, and never above SIM_MAX.
  const simN = $('simN');
  simN.min = SIM_MIN; simN.max = SIM_MAX;
  simN.addEventListener('beforeinput', e => { if (e.data && /\D/.test(e.data)) e.preventDefault(); });
  simN.addEventListener('input', () => { if (+simN.value > SIM_MAX) simN.value = SIM_MAX; });
  simN.addEventListener('change', () => {
    // Empty (or not a number): back to the current value; else clamped to the range.
    if (/^\d+$/.test(simN.value)) {
      const n = Math.min(SIM_MAX, Math.max(SIM_MIN, parseInt(simN.value, 10)));
      if (n !== simCigs()) setSim(n);
    }
    simN.value = simCigs();
  });
  $('simOk').addEventListener('click', () => { $('simN').dispatchEvent(new Event('change')); $('simDlg').close(); });
  $('smoke').addEventListener('click', () => {
    buzz();
    // The class goes at the end, or the pulse would restart when the tab is shown again.
    const b = $('smoke'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
    b.onanimationend = e => { if (e.target === b) b.classList.remove('pulse'); };
    view = thisMonth();
    addSmoke(Date.now());
    toast(t('tracker.recorded', { time: nowHM() }));
  });
  $('undo').addEventListener('click', () => {
    const l = state.smokes[state.smokes.length - 1];
    if (l) { delSmoke(l.id); toast(t('tracker.undone')); }
  });

  const dayDlg = $('dayDlg');
  const openDay = e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    sel = b.dataset.k; days.reset(); $('addTime').value = nowHM(); $('dayLive').textContent = ''; render(); dayDlg.showModal();
  };
  $('grid').addEventListener('click', openDay);
  $('week').addEventListener('click', openDay);
  dayDlg.addEventListener('close', () => { sel = null; days.reset(); render(); });
  const [mid, prev, next] = $('dayTrack').children;
  days = dayCarousel({
    sheet: dayDlg.querySelector('.sheet'), view: $('dayView'), track: $('dayTrack'), slides: { mid, prev, next },
    canNext: hasNext, step: stepDay, settled: () => { if (sel) render(); },
  });
  $('prevDay').addEventListener('click', () => days.go(-1));
  $('nextDay').addEventListener('click', () => days.go(1));
  // The arrows of the keyboard, but in a field they are the field's.
  document.addEventListener('keydown', e => {
    const d = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0;
    if (!d || !sel || !dayDlg.open || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.target.closest?.('input, select, textarea')) return;
    e.preventDefault();
    days.go(d);
  });
  $('closeDay').addEventListener('click', () => dayDlg.close());
  $('times').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (b) delSmoke(b.dataset.del); });
  // The time, tapped, shows no ring (base.css) until Tab is used. On phones its picker is a window of its own: once closed,
  // the browser gives the focus back to the field, which would look selected. Not on `change`: on iPhone it comes at
  // every turn of the wheel, and leaving the field would close it.
  const time = $('addTime');
  time.addEventListener('pointerdown', e => { time.dataset.tap = e.pointerType; });
  document.addEventListener('keydown', e => { if (e.key === 'Tab') delete time.dataset.tap; }, true);
  window.addEventListener('focus', () => { if (time.dataset.tap === 'touch') time.blur(); });
  $('addBtn').addEventListener('click', () => {
    const v = $('addTime').value; if (!v) { $('addTime').focus(); return; }
    const at = typedMoment(sel, v, Date.now());   // 02:00 is the night that ends the day shown
    if (at === null) { $('detMeta').textContent = t('day.future'); return; }
    addSmoke(at); $('addTime').value = nowHM();
    if (dayOf(at) < sel) days.go(-1);   // last night's, typed in today: show the day it went to
  });
  $('prev').addEventListener('click', () => { view.setMonth(view.getMonth() - 1); render(); });
  $('next').addEventListener('click', () => { view.setMonth(view.getMonth() + 1); render(); });
  // Week starts on Monday (5 Jan 2026 was a Monday); initials in the current language (L M M G V S D).
  $('dows').innerHTML = Array.from({ length: 7 }, (_, i) => `<span class="dow">${fmtDate(new Date(2026, 0, 5 + i), { weekday: 'narrow' })}</span>`).join('');
}
