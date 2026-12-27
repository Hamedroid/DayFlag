# Dayflag help guide

## Start here

Dayflag is a task manager that runs entirely in your browser. There is no account and nothing to install: open `dayflag.html` and start typing.

1. On the Tasks screen, type `Pay rent tomorrow 5pm` in the box at the top and press Enter.
2. Click the task to open its details, where you can add subtasks, notes, a reminder and more.
3. Tick the circle when it's done. If you tick the wrong one, choose Undo at the bottom of the screen.
4. Click the download icon now and then to save a backup. Your tasks are stored only in this browser. On a phone, the download icon is in the command bar, as Download a backup.

The icons on the left (along the top on a phone) switch between screens:

| Screen | Use it to |
|---|---|
| Tasks | See your lists, tags and filters |
| Plan my day | Decide what fits into today or tomorrow |
| Calendar | See a month or a week, and move tasks between days |
| Board | Move a list's tasks through columns |
| Priority matrix | Sort tasks by how urgent and important they are |
| Focus timer | Work in timed sessions with breaks |
| Habits | Tick off daily habits and count down to dates |
| Statistics | See what you've finished |

## Add tasks quickly

Write a task the way you'd say it. Dayflag picks out the details and shows what it understood under the box before you press Enter.

| Type this | The task becomes | What is set |
|---|---|---|
| `Pay rent tomorrow 5pm #home !high` | Pay rent | Tomorrow at 17:00, tag, high priority |
| `Call Sam at 9am` | Call Sam | Next time it's 09:00 |
| `Review budget in 2 weeks` | Review budget | Date in two weeks |
| `Trip Jan 5` | Trip | Next 5 January |
| `Standup every weekday 9am` | Standup | Repeats Monday to Friday |
| `Water plants every 3 days` | Water plants | Repeats every three days |
| `Submit report by Friday` | Submit report | Deadline on Friday |
| `Draft slides tomorrow ~45m` | Draft slides | Tomorrow, 45 minute estimate |
| `Read contract for 2 hours` | Read contract | 2 hour estimate |
| `Meeting 11am remind me 10 min before` | Meeting | Reminder at 10:50 |
| `Remind me to call Ana 5pm` | Call Ana | Reminder at 17:00 |
| `Learn piano someday` | Learn piano | Goes to Someday |

- **Dates:** `today`, `tomorrow`, a weekday such as `monday`, `next week`, `in 3 days`, `Jan 5` or `2027-01-05`.
- **Weekdays** mean the next one. On a Friday, `friday` means a week from today.
- **Times:** `5pm`, `5:30pm` or `17:30`. A time without a date means today, or tomorrow if that time has passed.
- **Priority:** `!high`, `!medium` or `!low`.
- **Tags:** `#` and a word, as many as you like.
- **Where it goes:** a task joins the list you're looking at. In Today it's dated today, and in Calendar or Plan it gets the day you've chosen.

## Task details

Click any task to open its details. Changes save as you type.

- **Date and time:** when you plan to do it.
- **Deadline:** the last day it can be done. It can differ from the date. A task with a deadline shows up in Today once the deadline arrives, even if you planned it for later.
- **Estimate:** how many minutes it should take. Plan my day uses this.
- **Priority:** colors the circle and decides the box in the priority matrix.
- **Repeat and interval:** every day, weekday, week, month or year. The interval 2 with "Every week" means every two weeks.
- **Reminder:** see Reminders below.
- **Board column:** the task's place on its list's board.
- **Subtasks:** smaller steps. The list shows how many are done, such as 1/3.
- **Focus:** opens the focus timer with this task chosen.
- **Someday:** parks the task without a date.

**Repeating tasks:** finishing one keeps it in Completed and adds the next. If you're late, Dayflag skips the dates you missed. A task on the 31st uses the last day of shorter months, then returns to the 31st.

## Lists, tags and Someday

- **Inbox** holds tasks that aren't in a list.
- **New list:** click + beside Lists. Open a list to rename or delete it. Deleting a list moves its tasks to Inbox.
- **Tags** appear in the sidebar while an open task uses them.
- **Someday** is for ideas you aren't ready to schedule. They stay out of All tasks until you give them a date or choose Not someday.
- **Completed** keeps everything you've finished. Untick a task there to reopen it.
- **Search** looks through titles, notes, tags and subtasks, including finished tasks.
- **On a phone,** the menu icon at the top left opens your lists.

## Filters

A filter is a saved search that stays up to date. Click + beside Filters, name it, and write what to show. Results appear as you type.

| Write | To find tasks that |
|---|---|
| `today` | Are planned or due today |
| `tomorrow` | Are planned or due tomorrow |
| `overdue` | Have a date or deadline in the past |
| `next 7 days` | Fall within the next 7 days, today included |
| `no date` | Have no date and no deadline |
| `deadline` | Have a deadline |
| `high` | Are high priority (also `medium`, `low` and `no priority`) |
| `#home` | Have the tag home |
| `@Work` | Are in the list called Work |
| `under 30 min` | Are estimated at less than 30 minutes |
| `no estimate` | Have no estimate |
| `repeating` | Repeat |
| `reminder` | Have a reminder |
| `someday` | Are parked in Someday |
| `invoice` | Contain that word in the title or notes |

Combine them with `&` (and), `|` (or), `!` (not) and brackets:

- `today & high` finds today's most important tasks.
- `overdue | (next 3 days & high)` finds what needs attention.
- `under 30 min & !#home` finds quick jobs that aren't tagged home.

Finished tasks never appear in filters. Someday tasks appear only if the filter says `someday`.

## Plan my day

1. Choose Today or Tomorrow.
2. Deal with **Left over** tasks from earlier days. Move all to today brings them forward.
3. Add tasks from **Could do**, or type new ones in the box below.
4. Give each task an estimate. The bar shows how much of your working hours is planned and warns you when it's too much. A task without an estimate counts as 30 minutes.
5. Choose **Arrange my day** to give the remaining tasks a time.

**How arranging works:** tasks due that day go first, then by priority, then by deadline. Tasks that already have a time never move. For today, it starts from the current time. Tasks that don't fit stay in the list without a time.

You can also drag a task onto the timeline, move it to another time, or drag it back to the list to remove the time. Set your working hours in the box at the top. On a phone, the timeline is below the list: hold the task near the bottom of the screen and the page scrolls to it.

## Calendar

- Switch between Month and Week, and use the arrows to move.
- Click a day to see its tasks below, then add one in the box.
- Drag a task to another day. On a phone, drag it from the list under the month.
- **To drag on a touch screen,** press and hold the task until it lifts, then move your finger.
- Tasks with a dashed edge are future repeats. They become real tasks when you finish the one before.
- A flag marks a deadline.

## Board and priority matrix

**Board:** each list has its own board. Choose the list at the top. Drag cards between columns, and drop one on Done to finish it. You can add, rename and delete columns. Deleting a column moves its tasks to the first one. Done shows the latest 20 tasks.

**Priority matrix:** shows open tasks from every list in four boxes. Dragging a task to another box changes its priority and nothing else.

| Box | Priority |
|---|---|
| Urgent and important | High |
| Important, not urgent | Medium |
| Urgent, not important | Low |
| Neither | None |

On a touch screen, press and hold a card to drag it. You can also change the column or priority in the task's details.

## Focus timer

Choose a task if you like, then press Start. After each 25 minute session comes a 5 minute break, with a 15 minute break after every fourth session. Each one starts when you press Start. You can change all three lengths while the timer is stopped.

The timer keeps time if you reload the page or switch tabs. Only finished focus sessions are counted. A task's details show the focus time you've spent on it.

## Habits and countdowns

**Habits:** name the habit, choose its days and add it. Tick off any of the last seven days. Your streak counts scheduled days in a row, so days off don't break it, and today doesn't count against you until it's over.

**Countdowns:** add a name and a date to see the days to go, or the days since. Tick Every year for birthdays and anniversaries.

## Statistics

See what you finished today and over 7 days, your focus time, and how many days in a row you've finished something. The charts cover the last 14 days. Point at a bar for its details, or open the table below it.

Deleting a finished task removes it from the statistics.

## Reminders

Choose a reminder in a task's details, or type one when adding the task. If a task has a date but no time, reminders count from 09:00.

When it's time, a card appears with a sound. Complete the task, snooze it for 10 minutes, or dismiss it. The card stays until you choose.

- **Dayflag must be open.** Reminders you miss while it's closed appear when you next open it.
- If Dayflag is in a background tab, a reminder can come a little late.
- For notifications outside the page, open a task with a reminder and choose Allow system notifications. Some browsers don't allow this for a page opened as a file.

## Command bar and keyboard

Press Ctrl+K (⌘K on a Mac), or the last icon in the main group, and type what you want: a screen, a list, a task or a command such as `priority high`. Commands for a task apply to the one that's open. If nothing matches, Enter adds what you typed as a new task.

| Key | What it does |
|---|---|
| Ctrl+K or ⌘K | Open the command bar |
| N | Jump to the add box |
| / | Search |
| ? | Open this guide |
| Esc | Close the open task |
| Enter | Add the task, or run the chosen command |

On a phone, the command bar is also where you find light and dark, backup, restore and this guide.

## Backups and privacy

**Your data stays on your device.** Dayflag sends nothing over the internet. It also means there is no copy anywhere else.

- **Back up:** click the download icon. You get a file called `dayflag-` and the date.
- **Restore:** click the upload icon and choose a backup. This replaces everything currently in Dayflag. You can undo it for a few seconds.
- **Move to another device or browser:** back up on the first and restore on the second. The two don't stay in sync.
- **Get a new version of Dayflag:** back up first, open the new file, and restore the backup if your tasks aren't there.

Clearing your browser's site data deletes your tasks. Private windows forget them when closed.

## Fix a problem

| Problem | Try this |
|---|---|
| My tasks are gone | Check you're using the same browser and the same file as before. Otherwise, restore a backup. |
| "This browser is not saving changes" | Storage is full or blocked, often in a private window. Download a backup straight away, then use a normal window. |
| "Saved data could not be read" | Dayflag kept a copy of the damaged data in the browser. Restore your latest backup. |
| No sound | Click anywhere in Dayflag once. Browsers block sound until you do. |
| A reminder didn't ring | Dayflag was closed, or its time had already passed when you set it. |
| Arrange my day does nothing | Your working hours may be over or full. Change them, or plan tomorrow. |
| I can't drag on my phone | Press and hold the task for half a second before you move. |
| A word was taken out of my task | Dayflag read it as a date or time. Correct the title in the task's details. |

**Not available yet:** sync between devices, shared lists, reminders while Dayflag is closed, and connections to email or other calendars.
