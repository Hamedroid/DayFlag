# Developing Dayflag

Plain HTML, CSS and JavaScript, with no framework or packages. The scripts share one global scope and load in this order:

| File | What it holds |
|---|---|
| `app/parse.js` | Quick add parser and date helpers. No page access. |
| `app/query.js` | Filter language and the day arranger. No page access. |
| `app/platform.js` | Where data is kept. Lets the same page run inside a phone app, which this repository doesn't include. |
| `app/app.js` | Data, saving, the Tasks screen, task details, undo, keyboard |
| `app/extras.js` | Screen switching, calendar, focus timer, habits |
| `app/boards.js` | Board and priority matrix |
| `app/plan.js` | Plan my day, statistics, countdowns |
| `app/palette.js` | Command bar |
| `app/guide.js` | The help text. Generated from `docs/GUIDE.md`; don't edit it. |
| `app/help.js` | Help screen |
| `app/touch.js` | Dragging by touch |
| `app/reminders.js` | Reminders. Loaded last, so it also starts the app. |

## How it works

- `db` holds all data. Change it, then call `commit()`, which saves and redraws. Use `change(task, changes, message)` for a task change with Undo.
- Buttons carry `data-act="name"`, which runs `ACTS.name`. Screens are listed in `renderExtra()`.
- Typing in task details calls `save()` and redraws only the other panes, so the cursor stays put.
- Pass anything a person typed through `esc()` before putting it in HTML.
- Call `arm(task)` after changing a date, time or reminder, so that past moments don't ring. `change()` does this for dates and times.
- Another open tab picks up changes through the browser's `storage` event.

### Add a screen

1. Add a button with `data-mode="name"` to `app/index.html`. It appears in the command bar automatically.
2. Write `renderName()`, which fills `#page`, and list it in `renderExtra()`.
3. Add a grid rule for `body[data-mode=name]` in `app/style.css`.
4. Add a section to `docs/GUIDE.md`.

A new script file must also be listed in `app/index.html` and `build.py`.

## Data format

Everything is one JSON object, stored in `localStorage` under `dayflag.v1`. Data under `daymark.v1`, from before the app was renamed, is read if there is nothing newer. A backup file has the same content. `clean()` in `app/app.js` checks and repairs it on loading, so older data and backups keep working: give every new field a default there.

| Key | Contents |
|---|---|
| `lists` | `id`, `name`, `color`, `columns` (each `id`, `name`). The list with id `inbox` always exists. |
| `tasks` | See below |
| `habits` | `id`, `name`, `color`, `days` (0 is Sunday), `log` (dates done) |
| `filters` | `id`, `name`, `q` |
| `countdowns` | `id`, `name`, `date`, `yearly` |
| `sessions` | Finished focus sessions: `at`, `min`, `title`, `task` |
| `focus` | Timer state and session lengths |
| `hours` | Working hours: `start`, `end` |
| `theme` | `light`, `dark`, or empty to follow the system |

| Task field | Meaning |
|---|---|
| `id`, `title`, `notes`, `tags`, `list`, `col` | Basics. `col` is a board column; an unknown one means the first. |
| `date`, `time` | Planned day `YYYY-MM-DD` and time `HH:MM`, or empty |
| `deadline` | Last day, or empty |
| `est` | Estimate in minutes; 0 is none |
| `priority` | 0 none, 1 low, 2 medium, 3 high |
| `repeat` | `null`, or `n` and `unit` (day, weekday, week, month, year) |
| `anchor` | Day of the month a repeat returns to after a short month; 0 is unset |
| `someday` | Parked; never together with a date |
| `subs` | Subtasks: `id`, `title`, `done` |
| `done`, `created` | Time in milliseconds; `done` is 0 while open |
| `remind` | Minutes before, or `null` |
| `fired`, `snooze`, `ring` | Reminder state |

## Tests

You need Node 22 or newer.

```sh
npm install
npx playwright install chromium firefox webkit
npm test
```

| Command | What it runs |
|---|---|
| `npm test` | Everything, in Chromium |
| `npm run test:unit` | Quick add, filters, the day arranger and the guide's examples. No browser needed. |
| `npm run test:ui` | The browser tests |
| `BROWSER=firefox npm run test:ui` | The browser tests in Firefox (or `webkit`, the engine behind Safari) |
| `APP=dayflag.html npm run test:ui` | The browser tests on the bundled file |
| `node tests/plan.js some-folder` | One suite, saving screenshots |
| `npm run screenshots` | Makes the README images again |

`tests/guide.test.js` checks that the guide's quick add and filter examples do what the guide says. GitHub runs all the tests in all three browsers for every push and pull request, and checks that `dayflag.html` is up to date.

## Release

1. Add the version to `CHANGELOG.md` and set it in `package.json`.
2. Run `python3 build.py` and `npm test`, then commit.
3. On GitHub, open Actions, choose Release, then Run workflow. It tags the version in `package.json` and publishes it with `dayflag.html` attached. Pushing a matching tag, such as `v1.1.0`, does the same.

The live demo updates on every push to `main` once GitHub Pages is on (Settings, Pages, Source: GitHub Actions).
