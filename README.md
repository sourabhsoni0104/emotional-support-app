# Emotional Support App

A small web app for looking after someone you love when things are hard. They get a quiet place to check in; you get a panel for leaving them voice notes, kind words and gentle goals.

**[Open the app](https://sourabhsoni0104.github.io/emotional-support-app/)** · [Supporter panel](https://sourabhsoni0104.github.io/emotional-support-app/admin.html)

It works straight away with no account. Until you set up sync, everything stays in the browser it was typed into.

## What it does

**For them** (`index.html`)

- **Mood check-in** with an optional note and a two-week view. There are no streaks, so a missed day costs nothing.
- **Comfort cards** to turn over, using your own messages if you add some.
- **Emotional dustbin.** Writing is erased by default. It is saved only if they tick "share".
- **Calm**: paced breathing and the 5-4-3-2-1 grounding exercise.
- **Goals**, both their own and ones from you, with room for "whatever you managed".
- **Voice notes** from you.
- **Help**: crisis lines, plus a gentle pointer to them after three heavy check-ins in a row.
- Installs to the home screen and opens offline.

**For you** (`admin.html`)

- A 30-day mood view, recent notes, shared dustbin entries and goal progress
- Record voice notes in the browser, or upload a file (up to 2 MB)
- Write the comfort cards, assign goals, set both names

This is not a crisis service or a medical tool.

## Run it locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
npm test                      # needs Node 20 or newer; nothing to install
```

There is no build step. Opening `index.html` as a file will not work, because browsers block JavaScript modules on `file://`.

## Sync between two people

Use your own copy of the repo and a free Firebase project.

1. In the [Firebase console](https://console.firebase.google.com/), create a project and a **Realtime Database** in **locked mode**.
2. Under **Authentication**, enable **Email/Password** and add two users, one for each of you. Then turn off new sign-ups (Settings → User actions).
3. In the database **Data** tab, add a `members` node with both user IDs:

   ```json
   { "members": { "THEIR_UID": "user", "YOUR_UID": "supporter" } }
   ```

4. Paste `database.rules.json` into the **Rules** tab and publish.
5. Paste your web app config into `js/config.js` and deploy, for example with GitHub Pages.

Both pages now ask for a sign-in. Only accounts listed under `members` can read anything, and only the supporter can change voice notes, cards and settings.

### Coming from the first version?

The first version told you to publish rules that let **anyone** read and write the database. If you did, replace them now using steps 2 to 4. Your data stays where it is and keeps working.

## Layout

| Path | Purpose |
| --- | --- |
| `js/logic.js` | Mood timeline, card dealing and other pure functions |
| `js/store.js` | One interface over browser storage and Firebase |
| `js/app.js`, `js/admin.js` | The two pages |
| `database.rules.json` | Access rules for sync mode |
| `sw.js` | Offline support |
