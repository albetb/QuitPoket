// Tracker view: smoke button, savings, last 7 days, calendar and the day sheet.
import { state } from '../store.js';
import { $, pad, key, parse, eur, fmt1, nowHM, buzz } from '../util.js';
import { countOn, dayVal, color, savings, monthAvg, perCig, startKey } from '../stats.js';
import { addSmoke, delSmoke, setFree } from '../actions.js';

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
  if (!last) { $('sub').textContent = 'Tocca il pulsante ogni volta che fumi'; return; }
  const mins = Math.round((Date.now() - last.t) / 60000);
  const ago = mins < 1 ? 'adesso' : mins < 60 ? mins + ' min fa' : mins < 1440 ? Math.floor(mins / 60) + ' h ' + pad(mins % 60) + ' min fa' : Math.floor(mins / 1440) + ' giorni fa';
  $('sub').textContent = 'Ultima sigaretta: ' + ago;
}

export function render() {
  const cfg = state.cfg, today = new Date(), tk = key(today);
  const nT = countOn(tk);
  $('todayN').textContent = nT;
  const C = 282.7, ratio = cfg.base ? Math.min(nT / cfg.base, 1) : (nT ? 1 : 0);
  $('ring').style.strokeDashoffset = C * (1 - ratio);
  $('ring').style.stroke = color(nT);
  if (!tt) renderSub();
  $('undo').disabled = !state.smokes.length;

  $('saved').textContent = eur(savings().money);
  $('sAvg').textContent = fmt1(monthAvg(view));

  const wk = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today); d.setDate(d.getDate() - 6 + i);
    return { d, v: dayVal(key(d)) };
  });
  const wmax = Math.max(cfg.base || 1, ...wk.map(w => w.v.n), 1);
  $('week').innerHTML = wk.map(({ d, v }) => `<button class="bar" data-k="${key(d)}" aria-label="${d.toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric' })}: ${v.n}"><em>${v.kind === 'off' ? '–' : (v.kind === 'est' ? '~' : '') + v.n}</em><i class="${v.kind === 'est' ? 'est' : ''}" style="height:${v.kind === 'off' ? 0 : Math.max(3, v.n / wmax * 80)}%;background:${v.kind === 'off' ? 'var(--line)' : color(v.n)}"></i>${d.toLocaleDateString('it-IT', { weekday: 'short' }).slice(0, 3)}</button>`).join('');

  const y = view.getFullYear(), m = view.getMonth(), dim = new Date(y, m + 1, 0).getDate();
  $('monthTitle').textContent = view.toLocaleDateString('it-IT', { month: 'long', year: 'numeric' });
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  let h = '<span class="day blank"></span>'.repeat(lead);
  for (let d = 1; d <= dim; d++) {
    const k = key(new Date(y, m, d)), v = dayVal(k);
    const cls = ['day', v.kind !== 'off' ? 'on' : '', v.kind === 'est' ? 'est' : '', v.kind === 'free' ? 'free' : '', v.kind === 'off' && k > tk ? 'off' : '', k === tk ? 'today' : '', k === sel ? 'sel' : ''].join(' ');
    const st = v.kind !== 'off' ? `background-color:${color(v.n)}` : '';
    const label = v.kind === 'off' ? '' : (v.kind === 'est' ? '~' : '') + v.n;
    h += `<button class="${cls}" data-k="${k}" style="${st}" aria-label="${d}: ${v.kind === 'est' ? 'stimate ' + v.n : v.n} sigarette"><span class="d">${d}</span><span class="c">${label}</span></button>`;
  }
  $('grid').innerHTML = h;
  $('next').disabled = y > today.getFullYear() || (y === today.getFullYear() && m >= today.getMonth());
  if (sel) renderDay();
}

function renderDay() {
  const k = sel, tk = key(new Date()), v = dayVal(k), pc = perCig(), cfg = state.cfg;
  const list = state.smokes.filter(s => key(s.t) === k);
  $('detTitle').textContent = k === tk ? 'Oggi' : parse(k).toLocaleDateString('it-IT', { weekday: 'long', day: 'numeric', month: 'long' });
  $('detMeta').textContent = v.kind === 'est' ? `Stimate ${v.n} sigarette · ${eur(v.n * pc)}` : `${list.length} ${list.length === 1 ? 'sigaretta' : 'sigarette'} · ${eur(list.length * pc)}`;
  const note = $('detNote');
  if (v.kind === 'est') { note.hidden = false; note.textContent = `Nessuna registrazione: per i calcoli questo giorno vale la tua media (${cfg.base}). Aggiungi le sigarette che ricordi oppure segnalo come giornata senza fumo.`; }
  else if (v.kind === 'free') { note.hidden = false; note.textContent = 'Giornata senza fumo, complimenti! 🎉'; }
  else if (v.kind === 'off' && k < startKey()) { note.hidden = false; note.textContent = 'Questo giorno è prima della data di inizio, quindi non entra nei calcoli.'; }
  else note.hidden = true;
  $('times').innerHTML = list.map(s => { const d = new Date(s.t); return `<li>${pad(d.getHours())}:${pad(d.getMinutes())}<button data-del="${s.id}" aria-label="Elimina">✕</button></li>`; }).join('');
  const fb = $('freeBtn');
  fb.hidden = !(v.kind === 'est' || v.kind === 'free');
  fb.textContent = v.kind === 'free' ? 'Togli "senza fumo"' : 'Segna come giornata senza fumo';
  fb.className = v.kind === 'free' ? 'btn ghost' : 'btn ok';
}

export function init() {
  $('smoke').addEventListener('click', () => {
    buzz();
    const b = $('smoke'); b.classList.remove('pulse'); void b.offsetWidth; b.classList.add('pulse');
    view = new Date(); view.setDate(1);
    addSmoke(Date.now());
    toast('Registrata alle ' + nowHM());
  });
  $('undo').addEventListener('click', () => {
    const l = state.smokes[state.smokes.length - 1];
    if (l) { delSmoke(l.id); toast('Ultima sigaretta annullata'); }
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
  $('freeBtn').addEventListener('click', () => setFree(sel, dayVal(sel).kind !== 'free'));
  $('addBtn').addEventListener('click', () => {
    const v = $('addTime').value; if (!v) { $('addTime').focus(); return; }
    const [hh, mm] = v.split(':').map(Number), d = parse(sel); d.setHours(hh, mm);
    if (d.getTime() > Date.now()) { $('detMeta').textContent = 'Non puoi aggiungere un orario nel futuro'; return; }
    addSmoke(d.getTime()); $('addTime').value = nowHM();
  });
  $('prev').addEventListener('click', () => { view.setMonth(view.getMonth() - 1); render(); });
  $('next').addEventListener('click', () => { view.setMonth(view.getMonth() + 1); render(); });
  $('dows').innerHTML = ['L', 'M', 'M', 'G', 'V', 'S', 'D'].map(d => `<span class="dow">${d}</span>`).join('');
}
