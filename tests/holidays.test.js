// The holiday gift (holidays.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { easter, holidayOn, holidayGift, claimHoliday } from '../js/holidays.js';
import { HOLIDAY_PACKS, HOLIDAY_LATE } from '../js/appsettings.js';

test('holidays: Easter by year, the fixed days, nothing else', () => {
  assert.deepEqual([2024, 2025, 2026, 2027, 2038].map(easter), ['2024-03-31', '2025-04-20', '2026-04-05', '2027-03-28', '2038-04-25']);
  assert.equal(holidayOn('2026-12-25'), 'christmas');
  assert.equal(holidayOn('2027-03-28'), 'easter');
  assert.equal(holidayOn('2027-08-15'), 'ferragosto');
  assert.equal(holidayOn('2027-10-31'), 'halloween');
  assert.equal(holidayOn('2026-04-05'), 'easter');
  assert.equal(holidayOn('2027-04-05'), null);
  assert.equal(holidayOn('2026-12-24'), null);
});

test('holidays: the gift is taken once per holiday, every year', () => {
  const g = { extra: 0 };
  assert.equal(holidayGift(g, '2026-12-24'), null);
  const h = holidayGift(g, '2026-12-25');
  assert.deepEqual(h, { id: 'christmas', day: '2026-12-25' });
  assert.equal(claimHoliday(g, h), HOLIDAY_PACKS);
  assert.equal(claimHoliday(g, h), 0);
  assert.equal(g.extra, HOLIDAY_PACKS);
  assert.equal(holidayGift(g, '2026-12-25'), null);
  assert.deepEqual(holidayGift(g, '2027-12-25'), { id: 'christmas', day: '2027-12-25' });
});

test('holidays: the gift can be taken up to HOLIDAY_LATE days after, still once', () => {
  const g = { extra: 0 };
  assert.equal(HOLIDAY_LATE, 2);
  assert.deepEqual(holidayGift(g, '2026-12-26'), { id: 'christmas', day: '2026-12-25' });
  const h = holidayGift(g, '2026-12-27');
  assert.deepEqual(h, { id: 'christmas', day: '2026-12-25' });
  assert.equal(holidayGift(g, '2026-12-28'), null);
  assert.deepEqual(holidayGift(g, '2027-01-01'), null);
  // Easter across the end of a month (2027-03-28 -> 30), Halloween into November.
  assert.deepEqual(holidayGift(g, '2027-03-30'), { id: 'easter', day: '2027-03-28' });
  assert.deepEqual(holidayGift(g, '2027-11-02'), { id: 'halloween', day: '2027-10-31' });
  assert.equal(holidayGift(g, '2027-11-03'), null);
  // Taken on the 27th: not again on the 25th-27th, again the next year.
  assert.equal(claimHoliday(g, h), HOLIDAY_PACKS);
  for (const d of ['2026-12-25', '2026-12-26', '2026-12-27']) assert.equal(holidayGift(g, d), null);
  assert.equal(claimHoliday(g, h), 0);
  assert.equal(g.extra, HOLIDAY_PACKS);
  assert.deepEqual(holidayGift(g, '2027-12-26'), { id: 'christmas', day: '2027-12-25' });
});

test('holidays: a gift taken on the day is not given again in the days after', () => {
  const g = { extra: 0 };
  claimHoliday(g, holidayGift(g, '2026-12-25'));
  assert.equal(holidayGift(g, '2026-12-26'), null);
  assert.equal(holidayGift(g, '2026-12-27'), null);
  assert.equal(g.extra, HOLIDAY_PACKS);
});
