// DOM helpers. Text always goes in through textContent, never as HTML.
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null) continue;
    if (k === 'class') node.className = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && typeof v !== 'string') node[k] = v;
    else node.setAttribute(k, v);
  }
  node.append(...children.filter((c) => c != null));
  return node;
}

let timer;
export function toast(message, type = 'ok') {
  const box = $('#toast');
  box.textContent = message;
  box.dataset.type = type;
  box.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { box.hidden = true; }, type === 'error' ? 6000 : 2600);
}

/** Runs an async action from a button: blocks double taps and reports failures. */
export async function run(button, action, done) {
  button.disabled = true;
  try {
    await action();
    if (done) toast(done);
    return true;
  } catch (err) {
    toast(err.message || 'Something went wrong.', 'error');
    return false;
  } finally {
    button.disabled = false;
  }
}

export const when = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
};

export const empty = (text) => el('p', { class: 'empty' }, text);

/** Voice notes are stored as data URLs; refuse anything else as a source. */
export const audio = (src) =>
  /^data:audio\//.test(src ?? '') ? el('audio', { controls: true, src, preload: 'none' }) : empty('This recording cannot be played.');

export function signInForm(tryLogin) {
  return new Promise((resolve) => {
    const dialog = $('#signIn');
    const form = $('form', dialog);
    dialog.addEventListener('cancel', (e) => e.preventDefault());
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const button = $('button', form);
      const ok = await run(button, async () => {
        try { await tryLogin(form.email.value, form.password.value); }
        catch { throw new Error('Could not sign in. Check the email and password.'); }
      });
      if (ok) { dialog.close(); resolve(); }
    });
    dialog.showModal();
  });
}

export function moodStrip(timeline) {
  return el('div', { class: 'strip', role: 'list', 'aria-label': 'Mood by day' },
    ...timeline.map((d) => {
      const day = d.date.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
      const label = `${day}: ${d.mood ? d.mood.label : 'no check-in'}`;
      return el('div', { class: 'strip-day', role: 'listitem', title: label, 'aria-label': label },
        el('span', { class: 'strip-bar', 'data-score': String(d.mood?.score ?? 0) }),
        el('span', { class: 'strip-label', 'aria-hidden': 'true' }, String(d.date.getDate())));
    }));
}
