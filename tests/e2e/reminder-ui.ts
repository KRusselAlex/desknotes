// Reminders as a person sets them, and the clock they run on: shared by the suites.
import { expect } from "vitest";
import type { App } from "./app";
import { noteMenu } from "./ui";
import { waitFor, type Element } from "./webdriver";

/** WebDriver's End and Backspace keys. */
const END = "\uE010";
const BACKSPACE = "\uE003";
/**
 * A fixed time zone where it is now about 10:00. DeskNotes and these tests both use it
 * (tauri-driver passes the environment on), so a reminder a minute or two away is due
 * today at any hour of the real day, and its popover starts on the right date.
 */
export function morningZone(): string {
  let offset = (10 - new Date().getUTCHours() + 24) % 24;
  if (offset > 12) offset -= 24;
  // POSIX signs are inverted: Etc/GMT-3 is three hours ahead of UTC.
  return offset === 0 ? "Etc/GMT" : `Etc/GMT${offset > 0 ? "-" : "+"}${Math.abs(offset)}`;
}

const pad = (n: number) => String(n).padStart(2, "0");
/** `HH:MM` of a local time, as DeskNotes shows it. */
export const hhmm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
/** `YYYY-MM-DD` of a local date, the date field's value. */
export const isoDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** The first whole minute at least `leadMs` from now. */
export function minuteAfter(leadMs: number): Date {
  const at = new Date(Date.now() + leadMs);
  if (at.getSeconds() !== 0 || at.getMilliseconds() !== 0) at.setSeconds(60, 0);
  return at;
}

export function sleepUntil(at: Date): Promise<void> {
  return new Promise((done) => setTimeout(done, Math.max(0, at.getTime() - Date.now())));
}

/**
 * Sets the note's reminder from its popover, as a person does: the time field emptied
 * with Backspace and the time typed without a colon ("0930", which it reads as 09:30),
 * then Save. (Ctrl+A does not select through WebKitWebDriver: the digits after it are
 * lost.) The date is left as it
 * starts: WebDriver cannot type into WebKitGTK's date field (it fills it part by part,
 * in the locale's order).
 */
export async function setReminder(a: App, label: string, at: Date): Promise<void> {
  await a.switchToLabel(label);
  await noteMenu(a, "Set reminder");
  // The date starts as today (it is morning: see `morningZone`), the reminder's day.
  const date = await waitFor("the reminder's date field", () => a.session.find('.dn-reminder input[aria-label="Date"]'));
  expect(await a.session.execute<string>("return arguments[0].value", date)).toBe(isoDate(at));
  const time = await a.session.find('.dn-reminder input[aria-label="Time"]');
  await a.session.click(time);
  await a.session.type(time, END + BACKSPACE.repeat(8) + hhmm(at).replace(":", ""));
  const save = await a.session.execute<Element>(
    "return [...document.querySelectorAll('.dn-reminder button')].find(b => b.textContent.trim() === 'Save')",
  );
  await a.session.click(save);
  // The chip shows the time saved (today's reminders show the time alone).
  await waitFor(`the reminder chip for ${hhmm(at)}`, () =>
    a.session.execute<boolean>(
      `return !document.querySelector('.dn-reminder') &&
         [...document.querySelectorAll('button')].some(b => b.getAttribute('aria-label') === 'Reminder ' + arguments[0])`,
      hhmm(at),
    ),
  );
}

/** The Reminders tab's rows: each note's title and when it is due, as shown. */
export function reminderRows(a: App): Promise<{ title: string; when: string }[]> {
  return a.session.execute(
    `return [...document.querySelectorAll('.dn-rem-row')].map(r => ({
       title: r.querySelector('.dn-row-title').textContent,
       when: r.querySelector('.dn-rem-chip').textContent.trim(),
     }))`,
  );
}
