// Special events (events.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eventToday, claimEvent, giftsOf } from '../js/events.js';
import { EVENTS, PAST_EVENTS, MAX_EXTRA, MAX_DUST } from '../js/appsettings.js';

const EV = [
  { id: 'a', from: '2027-01-10', to: '2027-01-12', packs: 3, dust: 25 },
  { id: 'b', from: '2027-01-11', dust: 10, need: 'opened' },
];
const NEEDS = { opened: g => g.opened > 0 };
const game = () => ({ extra: 0, dust: {}, opened: 0 });

test('events: only between from and to, both included; no to = one day', () => {
  const g = game();
  assert.equal(eventToday(g, '2027-01-09', EV, NEEDS), null);
  assert.equal(eventToday(g, '2027-01-10', EV, NEEDS).id, 'a');
  assert.equal(eventToday(g, '2027-01-12', EV, NEEDS).id, 'a');
  assert.equal(eventToday(g, '2027-01-13', EV, NEEDS), null);
  g.opened = 1;
  assert.equal(eventToday({ ...g, events: { a: '2027-01-10' } }, '2027-01-11', EV, NEEDS).id, 'b');
  assert.equal(eventToday({ ...g, events: { a: '2027-01-10' } }, '2027-01-12', EV, NEEDS), null);
});

test('events: until ends the event at that local time on its last day', () => {
  const ev = [{ id: 'u', from: '2027-01-10', to: '2027-01-11', until: '17:00', packs: 1 }];
  const at = (d, h, m) => new Date(2027, 0, d, h, m).getTime();
  assert.equal(eventToday(game(), '2027-01-10', ev, NEEDS, at(10, 23, 59)).id, 'u');   // not the last day: no limit
  assert.equal(eventToday(game(), '2027-01-11', ev, NEEDS, at(11, 16, 59)).id, 'u');
  assert.equal(eventToday(game(), '2027-01-11', ev, NEEDS, at(11, 17, 0)), null);
});

test('events: taken once, gifts within the limits', () => {
  const g = { ...game(), extra: MAX_EXTRA - 1, dust: { 1: 5 } };
  const e = eventToday(g, '2027-01-10', EV, NEEDS);
  assert.deepEqual(claimEvent(g, e, '2027-01-10'), { packs: 1, dust: 25 });
  assert.equal(g.extra, MAX_EXTRA);
  assert.deepEqual(g.dust, { 1: 30 });
  assert.equal(claimEvent(g, e, '2027-01-11'), null);
  assert.equal(eventToday(g, '2027-01-11', EV, NEEDS), null);
  const h = { ...game(), dust: { 1: MAX_DUST } };
  assert.deepEqual(claimEvent(h, EV[0], '2027-01-10'), { packs: 3, dust: 0 });
});

test('events: a condition not met hides the event until it is', () => {
  const g = { ...game(), events: { a: '2027-01-10' } };
  assert.equal(eventToday(g, '2027-01-11', EV, NEEDS), null);
  g.opened = 2;
  assert.equal(eventToday(g, '2027-01-11', EV, NEEDS).id, 'b');
  assert.deepEqual(giftsOf(EV[1]), { dust: 10 });
  assert.equal(eventToday(g, '2027-01-11', EV, {}), null);   // an unknown condition never holds
});

test('events: the real list has unique ids and valid days', () => {
  assert.equal(new Set(EVENTS.map(e => e.id)).size, EVENTS.length);
  for (const e of EVENTS) {
    assert.ok(!PAST_EVENTS.includes(e.id), `${e.id}: id of a past event, never reused`);
    assert.match(e.from, /^\d{4}-\d\d-\d\d$/);
    assert.ok(!e.to || e.to >= e.from);
    assert.ok(Object.keys(giftsOf(e)).length);
  }
});

test('events: every event has its title and text in every language', async () => {
  for (const l of ['it', 'en', 'es']) {
    const dict = (await import(`../locales/${l}.js`)).default;
    for (const e of EVENTS) for (const k of ['title', 'text']) assert.ok(dict[`event.${e.id}.${k}`], `${l}: event.${e.id}.${k}`);
  }
});
