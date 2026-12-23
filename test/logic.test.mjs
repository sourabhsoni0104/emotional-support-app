import test from 'node:test';
import assert from 'node:assert/strict';
import { moodTimeline, checkInCount, heavyStretch, dealCards, dayKey, isConfigured, shiftDays, DEFAULT_CARDS } from '../js/logic.js';
import { LocalStore } from '../js/store.js';

const now = new Date(2026, 2, 10, 23, 30);
const at = (daysAgo, mood, hour = 12) => {
  const d = shiftDays(now, -daysAgo); d.setHours(hour);
  return { mood, timestamp: d.toISOString() };
};
const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

test('late evening belongs to the local day', () => assert.equal(dayKey(now), '2026-03-10'));
test('timeline keeps the latest mood of each day and skips bad rows', () => {
  const t = moodTimeline([at(0, 'light', 18), at(0, 'heavy', 9), at(1, 'nonsense'), { mood: 'okay', timestamp: 'x' }], 3, now);
  assert.deepEqual(t.map((d) => d.mood?.id ?? null), [null, null, 'light']);
});
test('several check-ins in a day count once', () => assert.equal(checkInCount([at(0, 'okay', 8), at(0, 'okay', 9), at(4, 'light')], 14, now), 2));
test('heavy stretch needs three heavy days that are recent', () => {
  assert.equal(heavyStretch([at(0, 'heavy'), at(1, 'very-heavy'), at(3, 'heavy')], now), true);
  assert.equal(heavyStretch([at(0, 'okay'), at(1, 'very-heavy'), at(3, 'heavy')], now), false);
  assert.equal(heavyStretch([at(0, 'heavy'), at(1, 'heavy')], now), false);
  assert.equal(heavyStretch([at(8, 'heavy'), at(9, 'heavy'), at(10, 'heavy')], now), false);
});
test('cards do not repeat until the deck runs out', () => {
  assert.equal(new Set(dealCards(['a', 'b', 'c', 'd'], 4)).size, 4);
  assert.equal(dealCards(['a'], 3).length, 3);
  assert.ok(dealCards([], 8).every((c) => DEFAULT_CARDS.includes(c)));
});
test('placeholder config means local mode', () => {
  assert.equal(isConfigured({ apiKey: 'YOUR_API_KEY', databaseURL: 'YOUR_DATABASE_URL' }), false);
  assert.equal(isConfigured({ apiKey: 'k', databaseURL: 'https://x' }), true);
});
test('local store saves, updates, removes and notifies', async () => {
  const s = new LocalStore(memory());
  let rows; const stop = s.watch('goals', (r) => { rows = r; });
  const key = await s.push('goals', { goal: 'walk' });
  await s.update('goals', key, { done: true });
  assert.deepEqual(rows, [{ key, goal: 'walk', done: true }]);
  await s.remove('goals', key);
  assert.deepEqual(rows, []);
  await assert.rejects(s.update('goals', key, {}), /no longer exists/);
  stop(); await s.push('goals', { goal: 'x' });
  assert.deepEqual(rows, []);
});
test('a full browser store gives a readable error', async () => {
  const s = new LocalStore({ getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } });
  await assert.rejects(s.push('voiceNotes', {}), /out of storage/);
});
