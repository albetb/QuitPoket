// The catalogue and the cards (cards.js): quotas, pull rates, pity, dust and crafting.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { dustIn, addDust, cleanDust, expireNew, pullGroups, rollPack, addToCollection, craft, craftCost, pityDue, countDry, STAT_MAX, VERSION, ALT, otherVersions, withVersions, cardIndex, codeOf, copies, dustOf, cleanAlt, ownedCount, versionCount, SECRET, hasVersion, inAlbum, dustRows } from '../js/cards.js';
import { SLOTS, PITY, MAX_DUST } from '../js/appsettings.js';

const CAT = JSON.parse(fs.readFileSync(new URL('../data/sostanze.json', import.meta.url)));
// The six cards that were Epic before R11 and keep their alternative version until the reset (cards.js).
const ALT_BEFORE = [1, 38, 81, 94, 100, 105];

test('catalog: 111 cards, quotas 32/31/25/15/8, levels 0-5', () => {
  assert.equal(CAT.length, 111);
  assert.deepEqual([0, 1, 2, 3, 4].map(r => CAT.filter(c => c.rarity === r).length), [32, 31, 25, 15, 8]);
  for (const c of CAT) for (const v of Object.values(c.stats)) assert.ok(v >= 0 && v <= STAT_MAX, c.name);
  const avg = r => { const l = CAT.filter(c => c.rarity === r); return l.reduce((s, c) => s + c.score, 0) / l.length; };
  for (let r = 1; r < 5; r++) assert.ok(avg(r) > avg(r - 1), 'higher rarity, higher average stats');
});

test('catalog: every card has a chemical family named in every language, and no family is empty', async () => {
  const langs = await Promise.all(['it', 'en', 'es'].map(l => import(`../locales/${l}.js`).then(m => m.default)));
  const names = Object.keys(langs[0]).filter(k => k.startsWith('family.')).map(k => k.slice(7));
  for (const c of CAT) assert.ok(names.includes(c.family), `${c.id} ${c.name}: ${c.family}`);
  for (const f of names) {
    assert.ok(CAT.some(c => c.family === f), `family.${f} has no card`);
    for (const l of langs) assert.ok(l['family.' + f], `family.${f} missing in a language`);
  }
});

test('catalog: the statistics follow the official sources, one card per rule', () => {
  const by = id => CAT.find(c => c.id === id);
  const st = (id, k) => by(id).stats[k];
  // cancer: IARC (2B 1, 2A 2, 1 3) + CLP Carc 1A/1B + 1 if the potency is at least 1
  assert.deepEqual([st(31, 'cancer'), by(31).pot >= 1, by(31).iarc, by(31).why.cancer.includes('CLP 1B')], [5, true, '1', true]);
  assert.deepEqual([st(7, 'cancer'), by(7).pot], [2, undefined]);                  // Acroleina: IARC 2A and nothing else
  assert.deepEqual([st(1, 'cancer'), by(1).pot < 1], [2, true]);                   // Acetaldeide: a potency under 1 gives nothing
  assert.equal(st(102, 'cancer'), 0);                                             // Selenio: the FDA does not list it for cancer
  // lungs: FDA RT 2 + inal + 1 if OEHHA marks the respiratory tract
  assert.deepEqual([st(31, 'lungs'), by(31).why.lungs], [5, ['FDA', 'CLP inalazione', 'OEHHA resp']]);
  assert.deepEqual([st(105, 'lungs'), by(105).why.lungs], [2, ['FDA']]);           // Toluene: only the FDA category
  // heart: FDA CT 2 + 1 if OEHHA marks the heart and blood vessels
  assert.deepEqual([st(94, 'heart'), by(94).why.heart], [3, ['FDA', 'OEHHA cardio']]);
  assert.deepEqual([st(7, 'heart'), by(7).why.heart], [2, ['FDA']]);
  // repro: FDA RDT 2 + CLP Repr (1A +2, 1B +1) + 1 if OEHHA marks reproduction or development
  assert.deepEqual([st(72, 'repro'), by(72).why.repro], [4, ['FDA', 'CLP Repr 1B', 'OEHHA repro']]);
  assert.equal(st(79, 'repro'), 0);          // Nichel: OEHHA marks reproduction, but the FDA does not classify it
  // addict: FDA AD 2, with no bonus of the abbreviated list any more
  assert.equal(st(1, 'addict'), 2);
  assert.equal(st(14, 'addict'), 0);         // Ammoniaca
  for (const c of CAT) for (const r of Object.values(c.why).flat()) assert.doesNotMatch(r, /ridotta/, c.name);
});

test('catalog: a value set by hand keeps the official reasons and says what the rule gave, why and where', () => {
  const by = id => CAT.find(c => c.id === id);
  const nic = by(80);
  assert.deepEqual([nic.stats.addict, nic.man.addict.rule, nic.why.addict], [5, 2, ['FDA', 'valore fissato']]);
  assert.deepEqual([nic.stats.heart, nic.man.heart.rule, nic.est], [3, 0, ['heart']]);
  assert.match(nic.man.heart.url, /^https:\/\//);
  assert.ok(nic.man.heart.why.length > 20);
  assert.deepEqual([by(28).stats.lungs, by(28).man.lungs.rule], [3, 0]);   // Berillio: the FDA does not list it for the lungs
  assert.deepEqual([by(43).stats.lungs, by(43).man.lungs.rule], [4, 2]);   // Diacetile
  assert.deepEqual([by(33).stats.heart, by(33).man.heart.rule], [4, 0]);   // Monossido di carbonio
  assert.equal(by(14).man, undefined);                                    // Ammoniaca: no value by hand any more
  // Aflatossina B1: a potency estimated by us, with its reason, and the 4 in cancer that follows from it
  assert.deepEqual([by(10).pot, by(10).potSrc, by(10).stats.cancer], [12, 'jecfa', 4]);
  assert.match(by(10).man.potenza.url, /^https:\/\//);
  // Every value by hand has a reason and a link, and every potency says where it comes from.
  for (const c of CAT) {
    for (const [k, m] of Object.entries(c.man || {})) {
      assert.ok(m.why && m.url, `${c.name} ${k}`);
      assert.ok(k === 'potenza' || (c.why[k].includes('stima') || c.why[k].includes('valore fissato')), `${c.name} ${k}`);
    }
    for (const k of c.est || []) assert.ok(c.man?.[k], `${c.name} ${k}`);
    if (c.pot !== undefined) assert.ok(['oehha', 'prop65', 'jecfa'].includes(c.potSrc), c.name);
  }
});

test('catalog: the build stops if a value set by hand has no reason or source', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'quitpoket-'));
  const data = new URL('../data/', import.meta.url);
  fs.mkdirSync(path.join(dir, 'data'));
  const sheet = fs.readFileSync(new URL('sostanze.tsv', data), 'utf8');
  fs.writeFileSync(path.join(dir, 'data', 'sostanze.tsv'), sheet.replace(/\taddict=È la sostanza del tabacco[^\t]*\t/, '\t\t'));
  const build = fileURLToPath(new URL('../tools/build-cards.mjs', import.meta.url));
  const res = spawnSync(process.execPath, [build], { cwd: dir, encoding: 'utf8' });
  assert.notEqual(res.status, 0);
  assert.match(res.stderr, /Nicotina: il valore a mano "addict" non ha motivo o fonte/);
  fs.rmSync(dir, { recursive: true, force: true });
});

test('alternative cards: the six that are not Epic any more keep theirs, but no pack gives them', () => {
  const by = cardIndex(CAT);
  for (const id of ALT_BEFORE) {
    const c = by(id + VERSION);
    assert.ok(c && c.ver === ALT, id);
    assert.ok(c.rarity < 3, id);                                   // Rare now
    assert.equal(dustOf(c), 16 * 2, id);                           // a duplicate is worth twice a Rare one
    assert.ok(inAlbum({ alt: { [id + VERSION]: 1 } }, CAT).some(x => x.id === id + VERSION), id);
  }
  const g = { alt: Object.fromEntries(ALT_BEFORE.map(id => [id + VERSION, 1])) };
  cleanAlt(g, CAT);                                                // a save from before keeps its copies
  assert.equal(Object.keys(g.alt).length, ALT_BEFORE.length);
  // No slot draws an alternative Rare: a pack can only give the Epic and Legendary ones.
  for (const slot of SLOTS) for (const [r, , v = 0] of slot.odds) assert.ok(!v || r >= 3, `${r}:${v}`);
  for (let i = 0; i < 300; i++) for (const c of rollPack(CAT, Math.random)) assert.ok(!c.ver || c.rarity >= 3, c.name);
});

test('pull rates: three commons, then slot 4 and slot 5 odds', () => {
  const n = 200000, cnt = [Array(5).fill(0), Array(5).fill(0)];
  for (let i = 0; i < n; i++) {
    const p = rollPack(CAT);
    assert.ok(p.slice(0, 3).every(c => c.rarity === 0));
    // order is sorted, so count rarities of the two last-slot cards as a multiset
    cnt[0][p[3].rarity]++; cnt[1][p[4].rarity]++;
  }
  const all = cnt[0].map((v, i) => (v + cnt[1][i]) / n);
  const near = (a, b, tol) => assert.ok(Math.abs(a - b) < tol, `${a} vs ${b}`);
  near(all[4], 0.0142, 0.002);  // R5: 0.2% + 1%, alternative 0.02% + 0.2%
  near(all[3], 0.132, 0.005);   // R4: 1% + 10%, alternative 0.2% + 2%
  near(all[2], 0.05 + 0.868, 0.01);
  near(all[1], 0.9358, 0.01);
  assert.equal(SLOTS.length, 5);
});

/** Random numbers given in a list: the five slots first, then the card of each. */
const list = (...xs) => () => xs.length ? xs.shift() : 0;
/** What to draw to get rarity r in version v in a slot. */
const pull = (slot, r, v = 0) => {
  let x = 0;
  for (const [q, p, w = 0] of SLOTS[slot].odds) { if (q === r && w === v) return x + p / 2; x += p; }
  return 0.9999;
};

test('alternative cards: a fifth of the normal ones, taken from the base rarity of the slot', () => {
  const at = (s, r, v = 0) => SLOTS[s].odds.find(o => o[0] === r && (o[2] || 0) === v)[1];
  assert.deepEqual([at(4, 3), at(4, 4), at(4, 3, ALT), at(4, 4, ALT)], [0.10, 0.01, 0.02, 0.002]);
  assert.deepEqual([at(3, 3), at(3, 4), at(3, 3, ALT), at(3, 4, ALT)], [0.01, 0.002, 0.002, 0.0002]);
  // The whole range of the random number, in equal steps: the exact share of each.
  const n = 10000, cnt = {};
  for (let i = 0; i < n; i++) {
    const c = rollPack(CAT, list(.5, .5, .5, .5, (i + .5) / n))[4], k = `${c.rarity}:${c.ver || 0}`;
    cnt[k] = (cnt[k] || 0) + 1;
  }
  assert.deepEqual(cnt, { '4:0': 100, '3:0': 1000, '4:1': 20, '3:1': 200, '4:2': 10, '2:0': 8670 });
});

test('alternative cards: every Epic and Legendary has one, the same but for its id', () => {
  const alt = otherVersions(CAT).filter(c => c.ver === ALT);
  assert.equal(alt.length, CAT.filter(c => c.rarity >= 3).length + ALT_BEFORE.length);
  for (const c of alt) {
    const n = CAT.find(x => x.id === c.id - VERSION);
    assert.ok(n.rarity >= 3 || ALT_BEFORE.includes(n.id), n.name);
    assert.deepEqual({ ...c, id: n.id, ver: undefined }, { ...n, ver: undefined });
  }
  assert.equal(codeOf(cardIndex(CAT)(1080)), '80B');
  assert.equal(cardIndex(CAT)(1001).ver, ALT);
  assert.equal(cardIndex(CAT)(1002), undefined);    // a Common card
  // Beside the normal one, the catalogue's order kept.
  const all = withVersions(CAT);
  assert.equal(all.length, CAT.length + alt.length + 1);   // the cards, their alternatives and the secret one
  assert.deepEqual(all.filter(c => !c.ver), CAT);
  for (const c of alt) assert.equal(all[all.indexOf(c) - 1].id, c.id - VERSION);
});

test('secret card: one, (R)-nicotine, 0.1% in the last slot and 0.01% in the fourth', () => {
  const at = (s, r, v = 0) => SLOTS[s].odds.find(o => o[0] === r && (o[2] || 0) === v)?.[1];
  assert.deepEqual([at(3, 4, SECRET), at(4, 4, SECRET)], [0.0001, 0.001]);
  // Taken from the base rarity of the slot, nothing else changes; its row comes last.
  const [, four, five] = pullGroups();
  assert.ok(Math.abs(four.odds[0][1] - 0.9357) < 1e-9 && Math.abs(five.odds[0][1] - 0.867) < 1e-9);
  assert.deepEqual([four.odds.at(-1), five.odds.at(-1)], [[4, 0.0001, 2], [4, 0.001, 2]]);
  const secret = otherVersions(CAT).filter(c => c.ver === SECRET), n = CAT.find(c => c.id === 80);
  assert.deepEqual(secret.map(c => [c.id, codeOf(c)]), [[2080, '80R']]);
  const c = cardIndex(CAT)(2080);
  assert.deepEqual([c.rarity, c.stats, c.family, c.formula], [n.rarity, n.stats, n.family, n.formula]);
  for (const k of ['name', 'full', 'desc', 'where', 'note', 'cas']) assert.ok(c[k] && c[k] !== n[k], k);
  assert.deepEqual(withVersions(CAT).filter(o => o.id % VERSION === 80).map(o => o.id), [80, 1080, 2080]);
});

test('secret card: drawn, it is the last shown, kept by a guarantee and resets the wait', () => {
  const pack = (r4, r5, ensure) => rollPack(CAT, list(.5, .5, .5, r4, r5), { ensure }), NONE = 0.9999;
  for (const ensure of [null, 3, 4]) assert.equal(pack(NONE, pull(4, 4, SECRET), ensure).at(-1).id, 2080);
  assert.equal(pack(pull(3, 4, SECRET), NONE, 4).at(-1).id, 2080);
  assert.deepEqual(pack(pull(3, 4, SECRET), pull(4, 4, ALT), 4).slice(3).map(c => c.ver), [ALT, SECRET]); // even over an alternative one
  const g = { dry: 57 };
  countDry(g, pack(NONE, pull(4, 4, SECRET), null));
  assert.equal(g.dry, 0);
});

test('secret card: counted apart, 512 of dust, not for sale; a backup keeps it, and drops one of another card', () => {
  const by = cardIndex(CAT), g = { coll: {}, dust: {} };
  assert.equal(hasVersion(g, SECRET), false); assert.equal(hasVersion(null, SECRET), false);
  assert.deepEqual(addToCollection(g, [by(2080), by(2080)]).map(x => [x.isNew, x.dust]), [[true, 0], [false, 512]]);
  assert.deepEqual([g.coll, g.alt, g.dust], [{}, { 2080: 2 }, { 1: 512 }]);
  assert.deepEqual([ownedCount(g, CAT), versionCount(g, CAT, ALT), versionCount(g, CAT, SECRET), hasVersion(g, SECRET), hasVersion(g, ALT)], [0, 0, 1, true, false]);
  g.dust = { 1: 99999 };
  assert.equal(craft(g, by(2080)), false);
  g.alt[2021] = 1;                                   // benzene has none
  cleanAlt(g, CAT);
  assert.deepEqual(g.alt, { 2080: 2 });
});

test('secret card: no trace of it before it is found, but its row in the pull rates', async () => {
  const none = { coll: { 80: 1 }, alt: { 1080: 1 } }, g = { coll: {}, alt: { 2080: 1 } };
  assert.ok(!inAlbum(none, CAT).some(c => c.ver === SECRET));
  assert.ok(!dustRows(none).some(([, v]) => v === SECRET));
  assert.equal(versionCount(none, CAT, SECRET), 0);
  const at = inAlbum(g, CAT);                        // found: right after nicotine, even without it
  assert.deepEqual([at.length, at.findIndex(c => c.id === 2080) - at.findIndex(c => c.id === 80)], [112, 1]);
  assert.deepEqual(dustRows(g).at(-1), [4, SECRET]);
  assert.equal(dustRows(g).length, dustRows(none).length + 1);
  // No other text of the app speaks of it, in any language.
  const own = k => k.startsWith('secret.') || ['look.mirror', 'album.secret', 'source.mirror'].includes(k);
  for (const l of ['it', 'en', 'es']) {
    const all = (await import(`../locales/${l}.js`)).default;
    for (const [k, v] of Object.entries(all)) if (!own(k)) assert.doesNotMatch(JSON.stringify(v), /segret|secret|\(R\)|speculare|specchio|80R/i, `${l} ${k}`);
  }
});

test('guarantee: what is drawn stays, otherwise the last card is a normal one of that rarity', () => {
  const pack = (r4, r5, ensure) => rollPack(CAT, list(.5, .5, .5, r4, r5), { ensure }).slice(3).map(c => [c.rarity, c.ver || 0]);
  const NONE = 0.9999, U = [1, 0];
  assert.deepEqual(pack(NONE, NONE, 4), [U, [4, 0]]);
  assert.deepEqual(pack(NONE, pull(4, 4, ALT), 4), [U, [4, 1]]);             // an alternative Legendary stays
  assert.deepEqual(pack(pull(3, 4), NONE, 4), [[2, 0], [4, 0]]);             // one drawn in slot 4 is enough
  assert.deepEqual(pack(NONE, pull(4, 3, ALT), 4), [U, [4, 0]]);             // an Epic is not
  assert.deepEqual(pack(NONE, NONE, 3), [U, [3, 0]]);
  assert.deepEqual(pack(NONE, pull(4, 3, ALT), 3), [U, [3, 1]]);
  assert.deepEqual(pack(NONE, pull(4, 4), 3), [U, [4, 0]]);                  // better than the Epic asked for
  assert.deepEqual(pack(pull(3, 3, ALT), pull(4, 3), null), [[3, 0], [3, 1]]); // the alternative comes last
  for (let i = 0; i < 200; i++) assert.equal(rollPack(CAT, Math.random, { ensure: 4 })[4].rarity, 4);
});

test('alternative cards: counted apart, twice the dust, not for sale, not in the album', () => {
  const by = cardIndex(CAT), g = { coll: {}, dust: {} };            // a game from before: no g.alt
  const r = addToCollection(g, [by(1080), by(1080), by(80), by(1025), by(1025), by(25), by(25)]);
  assert.deepEqual(r.map(x => [x.isNew, x.dust]), [[true, 0], [false, 512], [true, 0], [true, 0], [false, 128], [true, 0], [false, 64]]);
  assert.deepEqual(g.coll, { 80: 1, 25: 2 });
  assert.deepEqual(g.alt, { 1080: 2, 1025: 2 });
  assert.equal(dustIn(g), 512 + 128 + 64);
  assert.equal(dustOf(by(1080)), 512);
  assert.equal(copies(g, 1080), 2); assert.equal(copies(g, 1021), 0); assert.equal(copies({ coll: {} }, 1021), 0);
  assert.equal(ownedCount(g, CAT), 2);
  assert.equal(versionCount(g, CAT), 2);
  assert.equal(versionCount({ coll: { 80: 1 } }, CAT), 0);
  g.dust = { 1: 99999 };
  assert.equal(craft(g, by(1021)), false);
  // Having only the alternative one does not unlock the normal one, which can still be made.
  const h = { coll: {}, alt: { 1021: 1 }, dust: { 1: craftCost(4) } };
  assert.equal(ownedCount(h, CAT), 0);
  assert.equal(craft(h, by(21)), true);
  assert.deepEqual(h.coll, { 21: 1 });
});

test('alternative cards: a wrong count, or a card that has none, is dropped', () => {
  const g = { alt: { 1080: 2, 1025: 0, 1021: -1, 1031: 1.5, 1029: '3', 80: 1, x: 1, 1000: 1, 5080: 1, 1002: 4 } };
  cleanAlt(g);
  assert.deepEqual(g.alt, { 1080: 2, 1002: 4 });
  cleanAlt(g, CAT);                                  // 2 is a Common card
  assert.deepEqual(g.alt, { 1080: 2 });
  for (const alt of [undefined, null, 7, 'x', []]) { const h = { alt }; cleanAlt(h, CAT); assert.deepEqual(h.alt, {}); }
  const k = { alt: { 1080: 1 } }; cleanAlt(k, []);   // no catalogue loaded: nothing is lost
  assert.deepEqual(k.alt, { 1080: 1 });
});

test('pity: the 100th pack in a row without a Legendary card holds one', () => {
  const g = {}, noLeg = rollPack(CAT, () => 0.99), leg = rollPack(CAT, () => 0.99, { ensure: 4 }), alt = rollPack(CAT, list(.5, .5, .5, .99, pull(4, 4, ALT)));
  for (let i = 1; i < PITY; i++) { assert.equal(pityDue(g), false, `pack ${i}`); countDry(g, noLeg); }
  assert.equal(pityDue(g), true);                    // the 100th
  countDry(g, leg);
  assert.equal(g.dry, 0); assert.equal(pityDue(g), false);
  for (let i = 0; i < 50; i++) countDry(g, noLeg);
  countDry(g, leg);                                  // a Legendary card drawn by luck resets it too
  assert.equal(g.dry, 0);
  countDry(g, noLeg);
  countDry(g, alt);                                  // and so does an alternative one
  assert.equal(g.dry, 0);
});

test('ensure: a pack without the rarity gets it in the last slot', () => {
  const p = rollPack(CAT, () => 0.99, { ensure: 3 });          // 0.99 never draws an Epic by itself
  assert.deepEqual(p.map(c => c.rarity), [0, 0, 0, 1, 3]);
  for (let i = 0; i < 200; i++) assert.ok(rollPack(CAT, Math.random, { ensure: 3 }).some(c => c.rarity >= 3));
});

test('cards: duplicates become dust, crafting', () => {
  const cat = [{ id: 1, rarity: 0 }, { id: 2, rarity: 1 }, { id: 3, rarity: 4 }];
  const g = { coll: {}, dust: {} };
  const pack = rollPack(cat, () => 0.99);          // slots 1-3 common, 4 -> R2, 5 -> R3 (empty) falls to R2
  assert.equal(pack.length, 5);
  const res = addToCollection(g, pack);
  assert.equal(res.filter(r => r.isNew).length, 2);
  assert.equal(dustIn(g), 2 * 1 + 1 * 4);
  assert.equal(craft(g, cat[2]), false);           // costs 2560
  g.dust = { 1: craftCost(4) };
  assert.equal(craft(g, cat[2]), true);
  assert.equal(dustIn(g), 0);
});

test('cards: dust stops at MAX_DUST', () => {
  const g = { coll: { 1: 1 }, dust: { 1: MAX_DUST - 1 } };
  addToCollection(g, [{ id: 1, rarity: 0 }, { id: 1, rarity: 0 }]);
  assert.equal(dustIn(g), MAX_DUST);
});

test('pullGroups: the pull rates of every slot, from the config, each adding up to 1', () => {
  const groups = pullGroups();
  assert.equal(groups[0].from, 0);
  assert.equal(groups.at(-1).to, SLOTS.length - 1);
  for (const g of groups) assert.ok(Math.abs(g.odds.reduce((s, [, p]) => s + p, 0) - 1) < 1e-9);
  for (const slot of SLOTS) {
    const g = groups.find(x => SLOTS.indexOf(slot) >= x.from && SLOTS.indexOf(slot) <= x.to);
    for (const [r, p, v = 0] of slot.odds) assert.equal(g.odds.find(o => o[0] === r && o[2] === v)[1], p);
  }
});

test('pullGroups: another version of a card has its own line, after its rarity', () => {
  assert.deepEqual(pullGroups().at(-1).odds.map(([r, , v]) => [r, v]), [[2, 0], [3, 0], [3, 1], [4, 0], [4, 1], [4, 2]]);
});

test('expireNew: cards obtained before today (from 4 at night) lose the new marker', () => {
  const at = (d, h) => new Date(2026, 0, d, h).getTime();
  const g = { seen: { 1: at(10, 23), 2: at(11, 4), 3: 0 } };
  assert.equal(expireNew(g, at(11, 3)), true);   // 3 at night: the cut is 4 of the 10th
  assert.deepEqual(Object.keys(g.seen), ['1', '2']);
  assert.equal(expireNew(g, at(11, 8)), true);   // 8 am: the cut is 4 of the 11th
  assert.deepEqual(Object.keys(g.seen), ['2']);
  assert.equal(expireNew(g, at(11, 9)), false);
});

test('dust: each collection has its own, and it pays only for the cards of that collection', () => {
  const g = { coll: {}, dust: {} }, one = CAT.find(c => c.rarity === 4), two = { ...one, id: 501, set: 2 };
  addToCollection(g, [one, one, two, two, two]);
  assert.deepEqual(g.dust, { 1: 256, 2: 512 });
  const other = { ...two, id: 502 };
  g.dust = { 1: MAX_DUST, 2: craftCost(4) - 1 };
  assert.equal(craft(g, other), false);                 // the first one's dust is of no use
  addDust(g, 1, 2);
  assert.equal(craft(g, other), true);
  assert.deepEqual(g.dust, { 1: MAX_DUST, 2: 0 });
});

test('dust: the one number of an older game becomes the first collection\'s; junk is dropped', () => {
  const clean = dust => { const g = { dust }; cleanDust(g); return g.dust; };
  assert.deepEqual(clean(9000), { 1: 9000 });
  assert.deepEqual(clean({ 1: 5, 2: 7 }), { 1: 5, 2: 7 });
  assert.deepEqual([clean(undefined), clean(null), clean(0), clean(-3), clean({ x: 4, 2: 'a' })], [{}, {}, {}, {}, {}]);
  assert.deepEqual(clean(1e9), { 1: MAX_DUST });
});
