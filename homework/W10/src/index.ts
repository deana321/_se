export interface MonthOptions {
  /** 0 = Sunday (default), 1 = Monday. */
  weekStartsOn?: 0 | 1;
  /** Local date by default. Supply YYYY-MM-DD for reproducible results, or null to disable. */
  today?: string | null;
}

export interface CalendarDay {
  /** ISO calendar date, without a time or offset. */
  date: string;
  day: number;
  /** 0 = Sunday through 6 = Saturday, regardless of the first column. */
  weekday: number;
  inMonth: boolean;
  isToday: boolean;
}

export interface MonthGrid {
  year: number;
  month: number;
  weekStartsOn: 0 | 1;
  weeks: CalendarDay[][];
}

function localToday(): string {
  const now = new Date();
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')].join('-');
}

/** Build complete, consecutive weeks for a Gregorian month (1–12) in year 1–9999. */
export function createMonthGrid(year: number, month: number, options: MonthOptions = {}): MonthGrid {
  if (!Number.isInteger(year) || year < 1 || year > 9999) {
    throw new RangeError('year must be an integer from 1 to 9999');
  }
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError('month must be an integer from 1 to 12');
  }
  const { weekStartsOn = 0, today = localToday() } = options;
  if (weekStartsOn !== 0 && weekStartsOn !== 1) {
    throw new RangeError('weekStartsOn must be 0 (Sunday) or 1 (Monday)');
  }
  if (today !== null) {
    const stamp = Date.parse(`${today}T00:00:00Z`);
    if (!Number.isFinite(stamp) || new Date(stamp).toISOString().slice(0, 10) !== today) {
      throw new RangeError('today must be a valid YYYY-MM-DD date or null');
    }
  }

  // UTC arithmetic avoids daylight-saving gaps. setUTCFullYear preserves years 1–99.
  const cursor = new Date(0);
  cursor.setUTCFullYear(year, month - 1, 1);
  const offset = (cursor.getUTCDay() - weekStartsOn + 7) % 7;
  cursor.setUTCDate(1 - offset);

  const weeks: CalendarDay[][] = [];
  do {
    const week: CalendarDay[] = [];
    for (let i = 0; i < 7; i++) {
      const date = cursor.toISOString().split('T')[0];
      week.push({
        date,
        day: cursor.getUTCDate(),
        weekday: cursor.getUTCDay(),
        inMonth: cursor.getUTCMonth() === month - 1,
        isToday: date === today,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }
    weeks.push(week);
  } while (cursor.getUTCMonth() === month - 1);
  return { year, month, weekStartsOn, weeks };
}
