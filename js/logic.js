// Pure functions: no DOM, no storage. Covered by test/logic.test.mjs.

export const MOODS = [
  { id: 'very-heavy', label: 'Very heavy', emoji: '🌧️', score: 1 },
  { id: 'heavy', label: 'Heavy', emoji: '☁️', score: 2 },
  { id: 'okay', label: 'Okay', emoji: '⛅', score: 3 },
  { id: 'light', label: 'Light', emoji: '☀️', score: 4 },
];

export const DEFAULT_CARDS = [
  "You're doing better than you think.",
  "You don't have to carry all of it today.",
  'You deserve kindness, especially from yourself.',
  'Taking it one moment at a time is enough.',
  "You don't have to be perfect to be worthy.",
  "It's okay to rest.",
  'Your feelings are valid, all of them.',
  'You have made it through every hard day so far.',
  'Being gentle with yourself is strength.',
  "You're allowed to take up space.",
  "Progress isn't always visible, but it's there.",
  'You matter, even on the hard days.',
];

export const moodById = (id) => MOODS.find((m) => m.id === id) ?? null;

/** Local calendar day as YYYY-MM-DD (not UTC, so late evenings count as today). */
export function dayKey(date = new Date()) {
  const d = new Date(date);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function shiftDays(date, n) {
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
}

/** The last `days` days, oldest first, each with its latest mood or null. */
export function moodTimeline(entries, days, now = new Date()) {
  const latest = new Map();
  for (const e of entries) {
    if (!moodById(e.mood) || Number.isNaN(Date.parse(e.timestamp))) continue;
    const key = dayKey(e.timestamp);
    const seen = latest.get(key);
    if (!seen || Date.parse(e.timestamp) >= Date.parse(seen.timestamp)) latest.set(key, e);
  }
  return Array.from({ length: days }, (_, i) => {
    const date = shiftDays(now, i - days + 1);
    const entry = latest.get(dayKey(date)) ?? null;
    return { key: dayKey(date), date, entry, mood: entry ? moodById(entry.mood) : null };
  });
}

/** How many of the last `days` days have a check-in. Deliberately not a streak:
 *  missing a hard day should not reset anything. */
export const checkInCount = (entries, days, now) =>
  moodTimeline(entries, days, now).filter((d) => d.mood).length;

/** True when the three most recent days with a check-in were all heavy, and the
 *  latest is no more than two days old. */
export function heavyStretch(entries, now = new Date()) {
  const days = moodTimeline(entries, 14, now);
  const recent = days.filter((d) => d.mood).slice(-3);
  if (recent.length < 3 || recent.some((d) => d.mood.score > 2)) return false;
  return days.slice(-3).some((d) => d.mood);
}

/** `count` cards with no repeats until the messages run out. */
export function dealCards(messages, count, random = Math.random) {
  const pool = messages.length ? messages : DEFAULT_CARDS;
  const out = [];
  while (out.length < count) {
    const deck = [...pool];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    out.push(...deck.slice(0, count - out.length));
  }
  return out;
}

export const isConfigured = (c) =>
  Boolean(c?.apiKey && c?.databaseURL && !Object.values(c).some((v) => String(v).startsWith('YOUR_')));

export const byNewest = (a, b) => (Date.parse(b.timestamp) || 0) - (Date.parse(a.timestamp) || 0);
