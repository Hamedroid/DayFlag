# Dayflag

[![Tests](https://github.com/Hamedroid/DayFlag/actions/workflows/test.yml/badge.svg)](https://github.com/Hamedroid/DayFlag/actions/workflows/test.yml)

A task manager that runs in your browser from a single file. No account, no server, no tracking.

![The Tasks screen, with lists on the left and a task's details on the right](docs/images/tasks.png)

## Try it

**[Open the live demo](https://hamedroid.github.io/DayFlag/)**, or download [`dayflag.html`](https://github.com/Hamedroid/DayFlag/raw/main/dayflag.html) and open it in your browser. That's the whole app.

Your tasks are saved only in the browser you use, so download a backup now and then. Press `?` in the app for help, or read the [help guide](docs/GUIDE.md).

## What it does

- **Understands plain language:** `Pay rent tomorrow 5pm #home !high` or `Submit report by Friday ~2h`.
- **Plans your day:** shows when you've taken on too much, and fits tasks into your free time with one click.
- **Shows tasks your way:** lists, calendar, boards, a priority matrix and saved filters such as `overdue | (next 3 days & high)`.
- **Helps you follow through:** focus timer, habits, countdowns, reminders and statistics.
- **Works from the keyboard:** Ctrl+K or ⌘K reaches everything.
- **Keeps your data private:** it sends nothing over the internet.

| | |
|---|---|
| ![Plan my day, with a capacity bar and a timeline](docs/images/plan.png) | ![A board with cards in columns](docs/images/board.png) |
| **Plan my day** | **Board** |

![The calendar in dark mode](docs/images/calendar-dark.png)

## Limits

- There is no sync between devices and no shared lists.
- Reminders ring only while Dayflag is open.
- Dragging needs a mouse. On a phone, use the task's details instead.

## Work on it

Open `app/index.html` in a browser; there is nothing to compile while developing. To bundle your changes into `dayflag.html` and run the tests:

```sh
python3 build.py
npm install
npx playwright install chromium
npm test
```

[docs/DEVELOPING.md](docs/DEVELOPING.md) explains the code, the data format and the tests.

## License

[MIT](LICENSE)
