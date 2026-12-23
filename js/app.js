import { $, $$, el, toast, run, when, empty, audio, signInForm, moodStrip } from './ui.js';
import { MOODS, moodTimeline, checkInCount, heavyStretch, dealCards, dayKey, byNewest } from './logic.js';
import { openStore } from './store.js';

const SCREENS = $$('.screen').map((s) => s.id);
const data = { moods: [], goals: [], assignedGoals: [], voiceNotes: [], cardMessages: [], settings: {} };
let store;

// ---------- navigation (hash based, so Back works) ----------
function show() {
  const id = SCREENS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'mood';
  document.body.dataset.screen = id;
  for (const s of $$('.screen')) s.classList.toggle('active', s.id === id);
  for (const a of $$('nav a')) {
    if (a.hash === `#${id}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  if (id !== 'calm') stopBreathing();
  if (id === 'cards') deal();
  scrollTo(0, 0);
}
addEventListener('hashchange', show);

const stamp = () => ({ timestamp: new Date().toISOString(), date: dayKey() });

// ---------- mood ----------
let mood = null;
for (const m of MOODS) {
  $('#moodOptions').append(el('button', {
    class: 'mood', role: 'radio', 'aria-checked': 'false', 'data-mood': m.id,
    onclick: (e) => {
      mood = m.id;
      document.body.dataset.sky = m.id;
      for (const b of $$('.mood')) b.setAttribute('aria-checked', String(b === e.currentTarget));
      $('#saveMood').disabled = false;
    },
  }, m.label));
}
$('#saveMood').addEventListener('click', async (e) => {
  const note = $('#moodNote').value.trim();
  const ok = await run(e.currentTarget, () => store.push('moods', { mood, ...(note && { note }), ...stamp() }), 'Checked in');
  if (!ok) return;
  mood = null;
  $('#moodNote').value = '';
  for (const b of $$('.mood')) b.setAttribute('aria-checked', 'false');
  $('#saveMood').disabled = true;
  location.hash = 'cards';
});
function renderMoods() {
  $('#history').replaceChildren(moodStrip(moodTimeline(data.moods, 14)));
  const n = checkInCount(data.moods, 14);
  $('#historyText').textContent = n ? `You checked in on ${n} of the last 14 days.` : 'Your check-ins will show up here.';
  if (!mood) document.body.dataset.sky = moodTimeline(data.moods, 1)[0].entry?.mood ?? 'okay';
  $('#gentleNote').hidden = !heavyStretch(data.moods);
}

// ---------- cards ----------
function deal() {
  const count = Math.min(24, Math.max(1, Number(data.settings.cardCount) || 8));
  const messages = dealCards(data.cardMessages.map((c) => c.text).filter(Boolean), count);
  $('#cardGrid').replaceChildren(...messages.map((text) => {
    const back = el('span', { class: 'face back' });
    const card = el('button', { class: 'card', 'aria-label': 'Turn over this card' },
      el('span', { class: 'inner' }, el('span', { class: 'face front', 'aria-hidden': 'true' }, '♡'), back));
    card.addEventListener('click', () => {
      const flipped = card.classList.toggle('flipped');
      back.textContent = text;
      card.setAttribute('aria-label', flipped ? text : 'Turn over this card');
    });
    return card;
  }));
}
$('#reshuffle').addEventListener('click', deal);

// ---------- dustbin ----------
function renderShare() {
  const on = $('#share').checked;
  $('#dustbinGo').textContent = on ? 'Share it' : 'Throw it away';
  $('#shareHint').textContent = on
    ? 'Your supporter will be able to read this.'
    : 'This will be erased. It is not saved or sent anywhere.';
}
$('#share').addEventListener('change', renderShare);
$('#dustbinGo').addEventListener('click', async (e) => {
  const box = $('#dustbinText');
  const text = box.value.trim();
  if (!text) return box.focus();
  if ($('#share').checked) {
    if (!await run(e.currentTarget, () => store.push('dustbin', { text, ...stamp() }), 'Shared')) return;
  } else {
    box.classList.add('crumple');
    await new Promise((r) => setTimeout(r, 700));
    box.classList.remove('crumple');
    toast('Gone');
  }
  box.value = '';
  $('#share').checked = false;
  renderShare();
  location.hash = 'cards';
});

// ---------- calm ----------
const PHASES = [['Breathe in', 4, 'in'], ['Hold', 4, 'hold'], ['Breathe out', 6, 'out']];
let breathTimer = null;
function stopBreathing() {
  clearTimeout(breathTimer);
  breathTimer = null;
  $('#orb').className = 'orb';
  $('#breathText').textContent = 'In for 4, hold for 4, out for 6';
  $('#breatheToggle').textContent = 'Start';
}
function breathe(i = 0) {
  const [text, seconds, cls] = PHASES[i % PHASES.length];
  $('#breathText').textContent = text;
  $('#orb').className = `orb ${cls}`;
  breathTimer = setTimeout(() => breathe(i + 1), seconds * 1000);
}
$('#breatheToggle').addEventListener('click', () => {
  if (breathTimer) return stopBreathing();
  $('#breatheToggle').textContent = 'Stop';
  breathe();
});
const GROUND = ['Name 5 things you can see.', 'Notice 4 things you can feel.', 'Listen for 3 things you can hear.',
  'Find 2 things you can smell.', 'Name 1 thing you can taste.', 'You are here. That is enough for now.'];
let step = 0;
function renderGround() {
  $('#groundStep').textContent = GROUND[step];
  $('#groundNext').textContent = step === GROUND.length - 1 ? 'Start over' : 'Next';
}
$('#groundNext').addEventListener('click', () => { step = (step + 1) % GROUND.length; renderGround(); });
for (const tab of $$('[data-calm]')) {
  tab.addEventListener('click', () => {
    stopBreathing();
    for (const t of $$('[data-calm]')) {
      t.setAttribute('aria-pressed', String(t === tab));
      $(`#${t.dataset.calm}`).hidden = t !== tab;
    }
  });
}

// ---------- goals ----------
$('#goalForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const goal = $('#goalText').value.trim();
  if (goal && await run($('button', e.target), () => store.push('goals', { goal, progress: '', ...stamp() }), 'Goal saved')) e.target.reset();
});
function progressEditor(path, row) {
  const box = el('textarea', { rows: '2', maxlength: '500', 'aria-label': 'How much could you do?', placeholder: 'Whatever you managed is enough' });
  box.value = row.progress ?? '';
  const save = (patch, msg) => (e) => run(e.currentTarget, () =>
    store.update(path, row.key, { ...patch(), progressTimestamp: new Date().toISOString() }), msg);
  return el('div', {}, box, el('div', { class: 'row' },
    el('button', { onclick: save(() => ({ progress: box.value.trim() }), 'Progress saved') }, 'Save progress'),
    el('button', { 'aria-pressed': String(Boolean(row.done)), onclick: save(() => ({ done: !row.done, progress: box.value.trim() })) }, row.done ? '✓ Done' : 'Mark done')));
}
function renderList(target, path, rows, textKey, none) {
  // Leave the list alone while someone is typing in it.
  if (target.contains(document.activeElement) && document.activeElement.tagName === 'TEXTAREA') return;
  target.replaceChildren(...(rows.length ? [...rows].sort(byNewest).map((r) =>
    el('article', { class: r.done ? 'item done' : 'item' },
      el('p', { class: 'item-title' }, r[textKey]), el('p', { class: 'muted' }, when(r.timestamp)), progressEditor(path, r))) : [empty(none)]));
}
const renderGoals = () => renderList($('#goalList'), 'goals', data.goals, 'goal', 'No goals yet.');
const renderAssigned = () => renderList($('#assigned'), 'assignedGoals', data.assignedGoals, 'text', 'Nothing here yet.');

// ---------- voice, names, data ----------
const renderVoice = () => $('#voiceList').replaceChildren(...(data.voiceNotes.length
  ? [...data.voiceNotes].sort(byNewest).map((n) => el('article', { class: 'item' }, el('p', { class: 'item-title' }, n.label), audio(n.data)))
  : [empty('No voice notes yet.')]));
function renderNames() {
  const { userName, supporterName } = data.settings;
  $('#greeting').textContent = userName ? `How does today feel, ${userName}?` : 'How does today feel?';
  $('#fromTitle').textContent = `From ${supporterName || 'your supporter'}`;
  $('#shareLabel').textContent = `Share this with ${supporterName || 'my supporter'}`;
}
$('#exportData').addEventListener('click', () => {
  const { moods, goals, assignedGoals } = data;
  const url = URL.createObjectURL(new Blob([JSON.stringify({ exported: new Date().toISOString(), moods, goals, assignedGoals }, null, 2)], { type: 'application/json' }));
  el('a', { href: url, download: `support-${dayKey()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});

// ---------- start ----------
async function start() {
  renderShare(); renderGround(); renderMoods(); show();
  store = await openStore(signInForm);
  $('#dataNote').textContent = store.kind === 'local'
    ? 'Everything you save stays in this browser. Clearing its site data erases it.'
    : 'Check-ins, goals and anything you choose to share are visible to your supporter.';
  if (store.signOut) {
    $('#signOut').hidden = false;
    $('#signOut').addEventListener('click', async () => { await store.signOut(); location.reload(); });
  }
  const failed = () => toast('This account cannot open the shared space. Check the setup steps in the README.', 'error');
  const renders = { moods: renderMoods, goals: renderGoals, assignedGoals: renderAssigned, voiceNotes: renderVoice, cardMessages: () => {} };
  for (const [path, render] of Object.entries(renders)) store.watch(path, (rows) => { data[path] = rows; render(); }, failed);
  data.settings = (await store.get('settings').catch(() => null)) ?? {};
  renderNames();
  document.body.dataset.ready = store.kind;
}
start().catch((err) => toast(`Could not start: ${err.message}`, 'error'));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
