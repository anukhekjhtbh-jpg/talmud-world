import { CONFIG } from '../config.js';

let shabbatCache = { date: null, isFrozen: false };

/** Returns true if today is Shabbat or a major holiday (streak frozen). */
export async function isStreakFrozenToday() {
  const today = new Date().toISOString().slice(0, 10);
  if (shabbatCache.date === today) return shabbatCache.isFrozen;

  try {
    const res = await fetch(CONFIG.HEBCAL_API);
    const data = await res.json();
    const now = new Date();
    const day = now.getDay();
    const isShabbat = day === 6;
    const hasHoliday = (data.items || []).some(
      (item) => item.category === 'holiday' || item.category === 'yomtov'
    );
    shabbatCache = { date: today, isFrozen: isShabbat || hasHoliday };
    return shabbatCache.isFrozen;
  } catch {
    return new Date().getDay() === 6;
  }
}
