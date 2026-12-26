// Reminders through the real app, on the real clock: the popover, the scheduler, the
// notifications DeskNotes sends (to the stand-in service in notifications.py), what
// their buttons do, and the reminders missed while DeskNotes was closed.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App, newDataDir } from "./app";
import { Notifications, type Shown } from "./notifications";
import { hhmm, minuteAfter, morningZone, reminderRows, setReminder, sleepUntil } from "./reminder-ui";
import { newNote, openTab } from "./ui";
import { waitFor } from "./webdriver";

/** The buttons of a reminder notification (`REMINDER_ACTIONS` in src-tauri/src/reminders.rs). */
const REMINDER_BUTTONS = [
  ["snooze10", "10 min"],
  ["snooze60", "1 h"],
  ["dismiss", "Dismiss"],
  ["tomorrow", "Tomorrow"],
  ["default", ""],
];

let app: App | undefined;
let notifications: Notifications;
const systemZone = process.env.TZ;

beforeEach(async () => {
  process.env.TZ = morningZone();
  notifications = await Notifications.start();
});

afterEach(async () => {
  try {
    await app?.quit();
  } finally {
    app = undefined;
    await notifications?.stop();
    if (systemZone === undefined) delete process.env.TZ;
    else process.env.TZ = systemZone;
  }
});

/** The notification whose summary is `summary`. */
function shownFor(summary: string): Shown {
  const found = notifications.shown.filter((n) => n.summary === summary);
  expect(found, `one notification for "${summary}"`).toHaveLength(1);
  return found[0]!;
}

describe("reminders in the real app", () => {
  it("notifies with the note's title when a reminder is due, and its buttons work", async () => {
    app = await App.launch(newDataDir());
    // Three notes, enough time to set their reminders before the minute comes.
    const due = minuteAfter(35_000);
    const water = await newNote(app, ["Water the plants", "the ferns by the window"]);
    expect(await app.session.execute<number>("return new Date().getTimezoneOffset()"), "the app's time zone").toBe(
      new Date().getTimezoneOffset(),
    );
    await setReminder(app, water, due);
    const rent = await newNote(app, ["Pay the rent", "account 0042"]);
    await setReminder(app, rent, due);
    const bins = await newNote(app, ["Take out the bins", "green lid on Tuesday"]);
    await setReminder(app, bins, due);
    // The first note is hidden (its window closes), so a click on its notification has
    // something to open.
    await app.switchToLabel(water);
    await app.session.click(await app.session.find('button[aria-label="Hide note"]'));
    await waitFor("the hidden note's window to close", async () => !(await app!.noteLabels()).includes(water));
    expect(Date.now(), "the reminders were set in time (raise the lead if this fails)").toBeLessThan(due.getTime() - 3_000);
    expect(notifications.shown).toEqual([]);

    const shown = await notifications.waitForShown(3, due.getTime() - Date.now() + 15_000);
    expect(Date.now()).toBeGreaterThanOrEqual(due.getTime());
    expect(shown.map((n) => n.summary).sort()).toEqual(["Pay the rent", "Take out the bins", "Water the plants"]);
    for (const n of shown) {
      expect(n.app).toBe("DeskNotes");
      expect(n.body, "a reminder shows the title only").toBe("");
      expect(n.actions).toEqual(REMINDER_BUTTONS);
      expect(n.hints["desktop-entry"]).toBe("DeskNotes");
    }
    // The notes' other lines are never sent (CLAUDE.md, DES-36).
    expect(JSON.stringify(shown)).not.toMatch(/ferns|0042|green lid/);

    // A click on the notification opens its note.
    notifications.invoke(shownFor("Water the plants").id, "default");
    await app.switchToLabel(water);
    await waitFor("the opened note on screen", () => app!.onScreen());

    // "10 min" moves the reminder ten minutes on from now; "Dismiss" ends a one-off.
    // The app snoozes with its own clock, between these two readings.
    const before = Date.now();
    notifications.invoke(shownFor("Pay the rent").id, "snooze10");
    notifications.invoke(shownFor("Take out the bins").id, "dismiss");
    await app.manager();
    await openTab(app, "Reminders");
    const rows = await waitFor("the snoozed and dismissed reminders in the list", async () => {
      const r = await reminderRows(app!);
      return r.length === 2 && !r.some((row) => row.title === "Take out the bins") && r;
    });
    const after = Date.now();
    const byTitle = Object.fromEntries(rows.map((r) => [r.title, r.when]));
    const tenMinutesOn = new Set([before, after].map((t) => hhmm(new Date(t + 10 * 60_000))));
    expect([...tenMinutesOn]).toContain(byTitle["Pay the rent"]);
    // The opened note's reminder has gone off and is overdue until it is dismissed.
    expect(byTitle["Water the plants"]).toBe(`Overdue · ${hhmm(due)}`);
  }, 120_000);

  it("sends five of the reminders missed while closed, and a summary of the rest", async () => {
    const data = newDataDir();
    app = await App.launch(data);
    // Seven reminders to set, and DeskNotes must have quit (up to 15 s) before they are due.
    const due = minuteAfter(60_000);
    const titles = ["Errand 1", "Errand 2", "Errand 3", "Errand 4", "Errand 5", "Errand 6", "Errand 7"];
    for (const title of titles) await setReminder(app, await newNote(app, [title, `private detail of ${title}`]), due);
    expect(Date.now(), "the reminders were set in time (raise the lead if this fails)").toBeLessThan(due.getTime() - 15_000);
    await app.quit();
    app = undefined;

    await sleepUntil(new Date(due.getTime() + 2_000));
    expect(notifications.shown).toEqual([]);
    app = await App.launch(data);
    const shown = await notifications.waitForShown(6, 20_000);
    // Nothing more comes.
    await new Promise((done) => setTimeout(done, 3_000));
    expect(notifications.shown).toHaveLength(6);

    const reminders = shown.filter((n) => n.summary.startsWith("Errand"));
    expect(reminders).toHaveLength(5);
    expect(new Set(reminders.map((n) => n.summary)).size).toBe(5);
    for (const n of reminders) expect(n.actions).toEqual(REMINDER_BUTTONS);
    const summary = shownFor("2 more reminders");
    expect(summary.actions).toEqual([["default", ""]]);
    for (const n of shown) expect(n.body, "a reminder shows the title only").toBe("");
    expect(JSON.stringify(shown)).not.toMatch(/private detail/);

    // DeskNotes starts with the manager hidden (its notes are open); the summary opens it.
    await app.switchToLabel("manager");
    expect(await app.onScreen()).toBe(false);
    notifications.invoke(summary.id, "default");
    await waitFor("the manager on screen", () => app!.onScreen());
    // All seven, the two summed up included, wait in the Reminders tab as overdue.
    await openTab(app, "Reminders");
    await waitFor("seven overdue reminders", async () => {
      const rows = await reminderRows(app!);
      return rows.length === 7 && rows.every((r) => r.when === `Overdue · ${hhmm(due)}`);
    });
  }, 180_000);
});
