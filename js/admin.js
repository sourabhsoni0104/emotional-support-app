import { $, $$, el, toast, run, when, empty, audio, signInForm, moodStrip } from './ui.js';
import { moodById, moodTimeline, heavyStretch, byNewest } from './logic.js';
import { openStore } from './store.js';

const MAX_AUDIO = 2 * 1024 * 1024;
let store;

for (const tab of $$('[data-tab]')) {
  tab.addEventListener('click', () => {
    for (const t of $$('[data-tab]')) {
      t.setAttribute('aria-pressed', String(t === tab));
      $(`#${t.dataset.tab}`).hidden = t !== tab;
    }
  });
}

const fill = (id, rows, item, none) => $(id).replaceChildren(...(rows.length ? [...rows].sort(byNewest).map(item) : [empty(none)]));
const line = (title, ...rest) => el('article', { class: 'item' }, el('p', { class: 'item-title' }, title), ...rest);
const small = (text) => (text ? el('p', { class: 'muted' }, text) : null);
const remover = (path, key, what) => el('button', {
  class: 'danger',
  onclick: (e) => { if (confirm(`Delete this ${what}?`)) run(e.currentTarget, () => store.remove(path, key), 'Deleted'); },
}, 'Delete');

const views = {
  moods(rows) {
    $('#moodStrip').replaceChildren(moodStrip(moodTimeline(rows, 30)));
    $('#heavy').hidden = !heavyStretch(rows);
    fill('#moodList', [...rows].sort(byNewest).slice(0, 10), (r) => {
      const m = moodById(r.mood);
      return line(m ? `${m.emoji} ${m.label}` : 'Unknown', r.note ? el('p', {}, r.note) : null, small(when(r.timestamp)));
    }, 'No check-ins yet.');
  },
  dustbin: (rows) => fill('#dustbinList', rows, (r) => line(r.text, small(when(r.timestamp)), remover('dustbin', r.key, 'entry')), 'Nothing shared yet.'),
  goals: (rows) => fill('#userGoals', rows, (r) => line(`${r.done ? '✓ ' : ''}${r.goal}`, small(r.progress || 'No progress note'), small(when(r.progressTimestamp || r.timestamp))), 'No goals yet.'),
  voiceNotes: (rows) => fill('#voiceList', rows, (r) => line(r.label, audio(r.data), small(when(r.timestamp)), remover('voiceNotes', r.key, 'voice note')), 'No voice notes yet.'),
  cardMessages(rows) {
    $('#cardHint').textContent = rows.length ? 'Only your own cards are dealt.' : 'The built-in cards are used until you add one. After that, only yours are dealt.';
    fill('#cardList', rows, (r) => line(r.text, remover('cardMessages', r.key, 'card')), 'No cards of your own yet.');
  },
  assignedGoals: (rows) => fill('#goalList', rows, (r) => line(`${r.done ? '✓ ' : ''}${r.text}`, small(r.progress), small(when(r.timestamp)), remover('assignedGoals', r.key, 'goal')), 'No goals yet.'),
};

for (const [id, path] of [['#cardForm', 'cardMessages'], ['#goalForm', 'assignedGoals']]) {
  $(id).addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = e.target.text.value.trim();
    if (text && await run($('.primary', e.target), () => store.push(path, { text, timestamp: new Date().toISOString() }), 'Added')) e.target.reset();
  });
}

$('#settingsForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  run($('.primary', f), () => store.set('settings', {
    userName: f.userName.value.trim(), supporterName: f.supporterName.value.trim(), cardCount: Number(f.cardCount.value),
  }), 'Settings saved');
});

// ---------- voice notes ----------
const toDataUrl = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result);
  r.onerror = () => reject(new Error('Could not read that file.'));
  r.readAsDataURL(blob);
});
let recorder = null;
let recording = null;
function setRecording(blob) {
  recording = blob;
  $('#preview').replaceChildren(...(blob ? [el('audio', { controls: true, src: URL.createObjectURL(blob) })] : []));
}
$('#record').addEventListener('click', async () => {
  if (recorder) return recorder.stop();
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const chunks = [];
    recorder = new MediaRecorder(stream);
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      // Drop codec parameters so the data URL has a plain audio type.
      setRecording(new Blob(chunks, { type: (recorder.mimeType || 'audio/webm').split(';')[0] }));
      recorder = null;
      $('#record').textContent = '● Record again';
      $('#recordState').textContent = 'Recorded. Listen, then add it.';
    };
    recorder.start();
    $('#record').textContent = '■ Stop';
    $('#recordState').textContent = 'Recording...';
  } catch {
    recorder = null;
    toast('The microphone is not available. You can choose a file instead.', 'error');
  }
});
$('#voiceForm').file.addEventListener('change', () => setRecording(null));
$('#voiceForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const blob = recording ?? f.file.files[0];
  const ok = await run($('.primary', f), async () => {
    if (!blob) throw new Error('Record something or choose an audio file first.');
    if (!blob.type.startsWith('audio/')) throw new Error('That is not an audio file.');
    if (blob.size > MAX_AUDIO) throw new Error('Keep voice notes under 2 MB (about two minutes).');
    await store.push('voiceNotes', { label: f.label.value.trim(), data: await toDataUrl(blob), timestamp: new Date().toISOString() });
  }, 'Voice note added');
  if (ok) { f.reset(); setRecording(null); $('#recordState').textContent = 'or choose a file'; }
});

async function start() {
  store = await openStore(signInForm);
  if (store.kind === 'cloud' && store.role !== 'supporter') {
    $('#mode').textContent = 'This account is not set up as the supporter.';
    $$('.tabs, section').forEach((n) => { n.hidden = true; });
    if (store.signOut) $('main').append(el('button', { onclick: async () => { await store.signOut(); location.reload(); } }, 'Sign out'));
    return;
  }
  $('#mode').textContent = store.kind === 'local'
    ? 'This device only: what you add here shows up in the app in this same browser.'
    : 'Synced: changes appear on their phone right away.';
  for (const [path, render] of Object.entries(views)) store.watch(path, render, (err) => toast(err.message, 'error'));
  const s = (await store.get('settings')) ?? {};
  for (const k of ['userName', 'supporterName', 'cardCount']) if (s[k]) $('#settingsForm')[k].value = s[k];
  document.body.dataset.ready = store.kind;
}
start().catch((err) => toast(`Could not start: ${err.message}`, 'error'));
