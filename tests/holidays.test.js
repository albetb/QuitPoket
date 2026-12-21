// The holiday gift (holidays.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { easter, holidayOn, holidayGift, claimHoliday } from '../js/holidays.js';
import { HOLIDAY_PACKS } from '../js/appsettings.js';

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
