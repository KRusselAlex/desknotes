# DeskNotes user guide

DeskNotes puts sticky notes on your desktop. Everything stays on your computer: there is
no account, and the app never goes online by itself.

![A DeskNotes manager window beside four notes, one of them locked](images/overview.png)

> **Which version do you have?** Settings › About shows it. Sections marked **(0.3.0)**
> need version 0.3.0 or one of its betas. Everything else also works in 0.2.0, though some
> menus look a little different there. The pictures show 0.3.0.

**Contents:** [Start](#start) · [Write a note](#write-a-note) ·
[Arrange notes](#arrange-notes-on-your-desktop) · [Change the look](#change-how-a-note-looks) ·
[Find notes](#find-and-organise-notes) · [Reminders](#reminders-030) ·
[Finish a note](#finish-archive-or-delete-a-note) · [Private notes](#private-notes-030) ·
[Automations](#automations-030) · [Backup](#back-up-and-restore) ·
[Shortcuts](#keyboard-shortcuts) · [Problems](#if-something-goes-wrong)

## Start

1. Install the `.deb` package: see [Installing](../README.md#installing-for-users).
2. Open **DeskNotes** from the applications menu.
3. Press **New note**, or **Ctrl+N**, and type.

There is no Save button. A note saves itself about half a second after you stop typing, and
it comes back in the same place after a restart.

To have your notes on screen whenever you log in, turn on Settings › General › **Launch at
login**.

DeskNotes also has an icon in the top bar, with New note, Hide all notes, Show hidden notes,
Open manager, Settings and Quit.

## Write a note

Click in a note and the formatting bar appears at the bottom.

<img src="images/note-editing.png" width="300" alt="A note being edited, with the formatting bar at the bottom">

From left to right: heading, list type (checklist, bulleted or numbered), bold, italic,
underline, strikethrough, link, insert image (0.3.0) and text style (0.3.0). In a narrow note,
some of these move behind the arrow at the end of the bar.

- **Links:** select text and press **Ctrl+K**. **Ctrl+click** opens a link in your browser.
- **Images (0.3.0):** paste a screenshot, drop an image file on the note, or use the image
  button. PNG, JPEG, GIF and WebP work. Click an image and drag a corner to resize it.
  Location and other hidden details are removed from photos.
- **Text style (0.3.0):** select text and press **Aa** for font, size, weight, colour,
  highlight, alignment and upper or lower case.

<img src="images/note-text-style.png" width="300" alt="The text style panel: font, size, weight, text colour, highlight and alignment">

## Arrange notes on your desktop

- **Move** a note by dragging its top bar. **Resize** it from its edges.
- **Keep it above other windows** with the pin in the top bar.
- **Collapse** it to its top bar with the arrow on the left. Press the arrow again to expand it.
- **Hide** it with **✕** or **Ctrl+W**. Hiding never deletes: the note stays in the manager.
- **Hide or show every note at once** from the top bar icon, or with a keyboard shortcut that
  you choose in Settings › General (GNOME desktops).

The other actions are in the note's **⋯** menu.

<img src="images/note-menu.png" width="300" alt="The note menu: New, Duplicate, On top, Lock, Set reminder, Mark as done, Note settings, Private, Open manager, Archive, Move to trash">

**Lock** in this menu makes a note read-only, so that you cannot change it by accident. It
does not hide the text. For that, see [Private notes](#private-notes-030).

## Change how a note looks

The palette in the top bar has eight colours.

<img src="images/note-colours.png" width="300" alt="The colour panel with eight note colours">

**⋯ › Note settings… (0.3.0)** changes one note: font, text size, text colour, line spacing,
text direction, background colour, transparency and exact size.

<img src="images/note-settings.png" width="400" alt="The Note settings window">

**Settings › Appearance (0.3.0)** changes all notes: high contrast, a compact layout, and a
default font and size. A note's own settings win over these.

## Find and organise notes

The manager lists every note. Open it from the top bar icon, from **⋯ › Open manager** in a
note, or by starting DeskNotes again.

<img src="images/manager.png" width="560" alt="The manager with seven active notes">

Click a note to show it on the desktop. The eye shows or hides it. Point at a row for the
Archive and Trash buttons.

Press **Ctrl+F** and type to search inside your notes. The search covers the open tab, so look
in Archived as well if you do not find something.

<img src="images/manager-search.png" width="560" alt="Searching for “oil” finds the shopping list">

## Reminders (0.3.0)

1. Open the note's **⋯** menu and choose **Set reminder…**.
2. Pick a date and type a time, such as `9:30`, `0930`, `14h` or `9pm`.
3. Choose a repeat if you want one: daily, weekdays, weekly or monthly.
4. Press **Save**. A bell in the note shows when the reminder is due; click it to change or
   remove the reminder.

<img src="images/note-reminder.png" width="300" alt="The reminder panel with date, time and repeat">

When it is due, a notification shows the note's title. Click it to open the note, or use its
buttons to be reminded again later or to dismiss it.

**DeskNotes must be running** to remind you. Reminders missed while it was closed appear the
next time it starts. The manager's **Reminders** tab lists what is coming.

<img src="images/manager-reminders.png" width="560" alt="The Reminders tab, grouped into Tomorrow and Later">

## Finish, archive or delete a note

| You want to… | Do this | Where it goes |
|---|---|---|
| Finish a note (0.3.0) | **⋯ › Mark as done**, or **Ctrl+D** | **Completed**. Press Undo within 5 seconds, or **Reopen** later. |
| Keep it out of the way | **⋯ › Archive** | **Archived**. **Unarchive** brings it back. |
| Delete it | **⋯ › Move to trash** | **Trash**. **Restore** brings it back. |
| Delete it for good | In **Trash**, **Delete permanently** | Gone. This cannot be undone. |

Notes stay in the trash until you delete them, unless you turn on the
[automation](#automations-030) that empties it.

## Private notes (0.3.0)

Private notes are hidden behind a 6-digit PIN.

1. Open Settings › **Privacy** and turn on **Lock private notes with a PIN**.
2. Choose the PIN, and how to get back in if you forget it: your computer password or a
   recovery code. **The code is shown only once. Write it down.**
3. In a note, choose **⋯ › Private › Make private**. You can give it a label, which is what
   shows while the note is locked.

<img src="images/note-locked.png" width="300" alt="A locked private note showing only its label and the PIN pad">

Private notes lock when DeskNotes starts, when the computer sleeps or its screen locks, after
some minutes without use (5 unless you change it), and when you press **Lock now**. The PIN
unlocks all of them together. Wrong PINs make you wait before trying again.

<img src="images/settings-privacy.png" width="560" alt="Settings, Privacy">

> **The lock hides notes from people looking at your screen. It does not encrypt the notes
> file.** Someone who can read your files could still read your notes, so do not use DeskNotes
> to store passwords.

**Forgot your PIN?** Press **Forgot your PIN?** under the PIN pad. If that does not work,
quit DeskNotes and run this in a terminal:

```bash
desknotes --reset-pin
```

## Automations (0.3.0)

Settings › **Automations** has four rules. All are off until you turn them on.

<img src="images/settings-automations.png" width="560" alt="Settings, Automations: four rules, all switched off">

Only **Empty old trash** deletes anything. It first tells you how many notes would go.

## Back up and restore

Your notes exist only on this computer, so export a backup from time to time.

- **Back up:** Settings › **Backup** › **Export backup…**. Keep the file somewhere else, such
  as a USB stick.
- **Restore:** **Restore from backup…**, check the preview, then **Replace notes**.

<img src="images/settings-backup.png" width="560" alt="Settings, Backup: Export backup and Restore from backup">

> Restoring **replaces every note** with the ones in the file. DeskNotes saves a safety copy
> of your current notes first, in the `backups` folder beside your notes.

> A backup file is **not encrypted**, and it includes the text of your private notes. Keep it
> somewhere safe.

## Keyboard shortcuts

| Keys | In | What they do |
|---|---|---|
| Ctrl+N | Note, manager | New note |
| Ctrl+W | Note | Hide the note |
| Ctrl+F | Manager | Search |
| Ctrl+B / Ctrl+I / Ctrl+U | Note | Bold / italic / underline |
| Ctrl+Shift+S | Note | Strikethrough |
| Ctrl+Alt+1, 2 or 3 | Note | Heading |
| Ctrl+Shift+7 / 8 / 9 | Note | Numbered list / bulleted list / checklist |
| Ctrl+K | Note | Add or change a link |
| Ctrl+Shift+H | Note | Yellow highlight (0.3.0) |
| Ctrl+Z / Ctrl+Shift+Z | Note | Undo / redo |
| Ctrl+D | Note | Mark as done (0.3.0) |

## If something goes wrong

- **A note disappeared.** Look in the manager: Active (it may be hidden), Completed, Archived,
  then Trash.
- **A note says "Not saved".** Leave it open. Point at the message to see why, then press
  **Retry**. DeskNotes will not quit while a note is unsaved.
- **A reminder did not come.** Check that DeskNotes was running, that the note is not done or in
  the trash, and that your desktop is not in Do Not Disturb.
- **You want an older version back.** Follow [Upgrading and rolling back](upgrading.md).
- **Something else.** [Open an issue](https://github.com/KRusselAlex/desknotes/issues) with the
  version from Settings › About. Do not paste private note text.
