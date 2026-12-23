// Tracker view: smoke button, savings, last 7 days, calendar and the day sheet.
import { state } from '../store.js';
import { $, pad, key, parse, eur, fmt1, nowHM, buzz } from '../util.js';
import { countOn, dayVal, color, savings, weekAvg, perCig, startKey, isSim, simCigs } from '../stats.js';
import { addSmoke, delSmoke, setSim } from '../actions.js';
import { RARITIES } from '../cards.js';
import { BASE_TIERS, SIM_MIN, SIM_MAX } from '../appsettings.js';
import { bonusRows } from '../weekly.js';
import { t, fmtDate } from '../i18n.js';

let view = new Date(); view.setDate(1);
let sel = null;
let tt;

export function toast(m) {
  $('sub').textContent = m;
  clearTimeout(tt);
  tt = setTimeout(() => { tt = null; renderSub(); }, 2600);
}

function renderSub() {
  const last = state.smokes[state.smokes.length - 1];
  if (!last) { $('sub').textContent = t('tracker.hint'); return; }
  const mins = Math.round((Date.now() - last.t) / 60000);
  const ago = mins < 1 ? t('tracker.agoNow')
    : mins < 60 ? t('tracker.agoMin', { m: mins })
    : mins < 1440 ? t('tracker.agoHours', { h: Math.floor(mins / 60), m: pad(mins % 60) })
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
  p.textContent = m;
  p.setAttribute('aria-label', t('tracker.basePillLabel', { n: m }));
  p.style.setProperty('--rc', tierColor(m));
}

/** The Sunday packs for every average, the user's row coloured. */
function openBonus() {
  const m = state.cfg.base;
  $('bonusRows').innerHTML = bonusRows().map(({ from, to, packs }) => {
    const range = to === null ? `${from}+` : from === to ? `${from}` : `${from}–${to}`;
    const mine = m >= from && (to === null || m <= to);
    return `<tr${mine ? ` class="mine" style="--rc:${tierColor(m)}"` : ''}><td>${range}</td><td>${packs}</td></tr>`;
  }).join('');
  $('bonusDlg').showModal();
}

/** The savings simulation: what it is, and how many a day it counts. */
function openSim() {
  $('simN').value = simCigs();
  $('simDlg').showModal();
}

export function render() {
  const cfg = state.cfg, today = new Date(), tk = key(today);
  renderPill();
  const nT = countOn(tk);
  $('todayN').textContent = nT;
  const C = 282.7, ratio = cfg.base ? Math.min(nT / cfg.base, 1) : (nT ? 1 : 0);
  $('ring').style.strokeDashoffset = C * (1 - ratio);
  $('ring').style.stroke = color(nT);
  if (!tt) renderSub();
  renderUndo();

  // From 100 € on no cents (€123, not €123,45): the number must fit its card.
  const money = savings().money;
  $('saved').textContent = eur(money, Math.round(money * 100) / 100 >= 100 ? 0 : 2);
  // Started at 0: the savings are a simulation, explained (and changed) from the "?".
  const sim = isSim();
  $('simHelp').hidden = !sim;
  $('savedLbl').textContent = sim ? t('tracker.savedSim', { n: simCigs() }) : t('tracker.saved');
  // From two digits on no decimals (12, not 12,4): the number must fit its small box.
  const avg = weekAvg();
  $('sAvg').textContent = fmt1(Math.round(avg * 10) / 10 >= 10 ? Math.round(avg) : avg);
  $('sAvg').classList.toggle('over', !!cfg.base && avg > cfg.base);
  fitTop();

  const wk = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today); d.setDate(d.getDate() - 6 + i);
    return { d, v: dayVal(key(d)) };
  });
  const wmax = Math.max(cfg.base || 1, ...wk.map(w => w.v.n), 1);
  $('week').innerHTML = wk.map(({ d, v }) => `<button class="bar" data-k="${key(d)}" aria-label="${t('tracker.weekBar', { day: fmtDate(d, { weekday: 'long', day: 'numeric' }), n: v.n })}"><em>${v.kind === 'off' ? '–' : v.n}</em><i style="height:${v.kind === 'off' ? 0 : Math.max(3, v.n / wmax * 80)}%;background:${v.kind === 'off' ? 'var(--line)' : color(v.n)}"></i>${fmtDate(d, { weekday: 'short' }).slice(0, 3)}</button>`).join('');

  const y = view.getFullYear(), m = view.getMonth(), dim = new Date(y, m + 1, 0).getDate();
  $('monthTitle').textContent = fmtDate(view, { month: 'long', year: 'numeric' });
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  let h = '<span class="day blank"></span>'.repeat(lead);
  for (let d = 1; d <= dim; d++) {
    const k = key(new Date(y, m, d)), v = dayVal(k);
    const cls = ['day', v.kind !== 'off' ? 'on' : '', v.kind === 'off' && k > tk ? 'off' : '', k === tk ? 'today' : '', k === sel ? 'sel' : ''].join(' ');
    const st = v.kind !== 'off' ? `background-color:${color(v.n)}` : '';
    const label = v.kind === 'off' ? '' : v.n;
    h += `<button class="${cls}" data-k="${k}" style="${st}" aria-label="${t('tracker.calDay', { day: d, n: v.n })}"><span class="d">${d}</span><span class="c">${label}</span></button>`;
  }
  $('grid').innerHTML = h;
  $('next').disabled = y > today.getFullYear() || (y === today.getFullYear() && m >= today.getMonth());
  if (sel) renderDay();
}

function renderDay() {
  const k = sel, tk = key(new Date()), v = dayVal(k), pc = perCig(k);
  const list = state.smokes.filter(s => key(s.t) === k);
  $('detTitle').textContent = k === tk ? t('day.today') : fmtDate(parse(k), { weekday: 'long', day: 'numeric', month: 'long' });
  $('detMeta').textContent = t('day.count', { n: list.length, money: eur(list.length * pc) });
  const note = $('detNote');
  note.hidden = !(v.kind === 'off' && k < startKey());
  if (!note.hidden) note.textContent = t('day.noteBefore');
  $('times').innerHTML = list.map(s => { const d = new Date(s.t); return `<li>${pad(d.getHours())}:${pad(d.getMinutes())}<button data-del="${s.id}" aria-label="${t('common.delete')}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button></li>`; }).join('');
}

/** A label or number of the two top boxes on one line: from its CSS size down to 9px until it fits (the boxes keep their size). */
function fitLine(el) {
  el.style.fontSize = '';
  const w = el.clientWidth, sw = el.scrollWidth;
  if (!w || sw <= w) return;
  el.style.fontSize = Math.max(9, Math.floor(parseFloat(getComputedStyle(el).fontSize) * w / sw * 10) / 10) + 'px';
}
const fitTop = () => document.querySelectorAll('.top2 .lbl, .top2 .num').forEach(fitLine);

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
    view = new Date(); view.setDate(1);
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
    sel = b.dataset.k; $('addTime').value = nowHM(); render(); dayDlg.showModal();
  };
  $('grid').addEventListener('click', openDay);
  $('week').addEventListener('click', openDay);
  dayDlg.addEventListener('close', () => { sel = null; render(); });
  $('closeDay').addEventListener('click', () => dayDlg.close());
  $('times').addEventListener('click', e => { const b = e.target.closest('[data-del]'); if (b) delSmoke(b.dataset.del); });
  $('addBtn').addEventListener('click', () => {
    const v = $('addTime').value; if (!v) { $('addTime').focus(); return; }
    const [hh, mm] = v.split(':').map(Number), d = parse(sel); d.setHours(hh, mm);
    if (d.getTime() > Date.now()) { $('detMeta').textContent = t('day.future'); return; }
    addSmoke(d.getTime()); $('addTime').value = nowHM();
  });
  $('prev').addEventListener('click', () => { view.setMonth(view.getMonth() - 1); render(); });
  $('next').addEventListener('click', () => { view.setMonth(view.getMonth() + 1); render(); });
  // Week starts on Monday (5 Jan 2026 was a Monday); initials in the current language (L M M G V S D).
  $('dows').innerHTML = Array.from({ length: 7 }, (_, i) => `<span class="dow">${fmtDate(new Date(2026, 0, 5 + i), { weekday: 'narrow' })}</span>`).join('');
}
