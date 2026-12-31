import test from 'node:test';
import assert from 'node:assert/strict';
import { createMonthGrid } from 'diary-month-grid';

test('a Sunday-start month can use six rows; a Monday start changes the range', () => {
  const sunday = createMonthGrid(2026, 8).weeks;
  const monday = createMonthGrid(2026, 8, { weekStartsOn: 1 }).weeks;
  assert.equal(sunday.length, 6);
  assert.equal(sunday[0][0].date, '2026-07-26');
  assert.equal(sunday.at(-1)[6].date, '2026-09-05');
  assert.equal(monday[0][0].date, '2026-07-27');
  assert.equal(monday.at(-1)[6].date, '2026-09-06');
  assert.equal(createMonthGrid(2026, 2).weeks.length, 4);
});

test('today can be in a neighboring year, be disabled, or default to local time', () => {
  const options = { today: '2025-12-31', weekStartsOn: 1 };
  const days = createMonthGrid(2026, 1, options).weeks.flat();
  assert.deepEqual(days.filter(day => day.isToday), [{
    date: '2025-12-31', day: 31, weekday: 3, inMonth: false, isToday: true,
  }]);
  const now = new Date();
  const current = [now.getFullYear(), now.getMonth() + 1];
  assert.equal(createMonthGrid(...current).weeks.flat().find(day => day.isToday).day, now.getDate());
  assert.ok(createMonthGrid(...current, { today: null }).weeks.flat().every(day => !day.isToday));
});

test('complete weeks cover every date once, including leap years and DST transitions', () => {
  for (const year of [4, 99, 1900, 2000, 2024, 2026, 2100]) {
    for (let month = 1; month <= 12; month++) {
      for (const weekStartsOn of [0, 1]) {
        const { weeks } = createMonthGrid(year, month, { weekStartsOn });
        assert.ok(weeks.every(week => week.length === 7 && week[0].weekday === weekStartsOn));
        const days = weeks.flat();
        const inMonth = days.filter(day => day.inMonth);
        const leap = [4, 2000, 2024].includes(year);
        assert.equal(inMonth.length, [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1]);
        assert.equal(inMonth[0].date, `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-01`);
        for (let i = 1; i < days.length; i++) {
          assert.equal(Date.parse(days[i].date) - Date.parse(days[i - 1].date), 86_400_000);
        }
      }
    }
  }
});

test('rejects invalid inputs rather than rolling them to another month', () => {
  for (const year of [0, 10000, 2026.5, NaN]) assert.throws(() => createMonthGrid(year, 1), RangeError);
  for (const month of [0, 13, 1.5, '2']) assert.throws(() => createMonthGrid(2026, month), RangeError);
  for (const options of [{ weekStartsOn: 2 }, { today: '2026-02-29' }, { today: 'yesterday' }]) {
    assert.throws(() => createMonthGrid(2026, 2, options), RangeError);
  }
});
