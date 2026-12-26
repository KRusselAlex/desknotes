// The privacy lock through the real app: setting a PIN, what a locked note gives away
// (nothing but its label), wrong PINs, restarts, and the recovery code.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { App, newDataDir, x11Windows } from "./app";
import { Notifications } from "./notifications";
import { minuteAfter, morningZone, setReminder } from "./reminder-ui";
import { clickNamed, managerMenu, named, newNote, noteMenu, openSettings, paragraphs, search, switchIsOn, waitForRows } from "./ui";
import { waitFor, type Element } from "./webdriver";

const PIN = "482915";
const NEW_PIN = "730264";
const WRONG_PIN = "111222";
const LOCK_SWITCH = "Lock private notes with a PIN";
const TITLE = "Clinic appointment";
const SECRET = "blood test results";
const LABEL = "Thursday";
/** Anything the private note says. */
const NOTE_TEXT = /Clinic|appointment|blood|results/i;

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

/** Waits for the PIN dialog titled `title`, then types the PIN on the keyboard. */
async function pinDialog(a: App, title: string, pin: string): Promise<void> {
  await waitFor(`the dialog "${title}"`, () =>
    a.session.execute<boolean>("return document.querySelector('.dn-pin-dialog .dn-modal-title')?.textContent === arguments[0]", title),
  );
  await a.session.press(pin);
}

/** Reads the recovery code on screen, confirms it was written down and closes it with `done`. */
async function takeRecoveryCode(a: App, done: string): Promise<string> {
  const code = await waitFor("the recovery code", () =>
    a.session.execute<string | null>(
      "const g = [...document.querySelectorAll('.dn-recovery-code span')]; return g.length ? g.map(e => e.textContent).join('-') : null",
    ),
  );
  expect(code).toMatch(/^([A-HJ-NP-Z2-9]{4}-){5}[A-HJ-NP-Z2-9]{4}$/);
  const button = await named(a, ".dn-recovery button", done);
  expect(await a.session.execute<boolean>("return arguments[0].disabled", button), "the code must be confirmed first").toBe(true);
  await a.session.click(await a.session.find(".dn-recovery .dn-check"));
  await a.session.click(button);
  await waitFor("the recovery code to close", () => a.session.execute<boolean>("return !document.querySelector('.dn-recovery')"));
  return code;
}

/** Sets the first PIN in Settings, with the recovery code as the way back; returns the code. */
async function setUpLock(a: App): Promise<string> {
  await openSettings(a, "Privacy");
  await clickNamed(a, "[role=switch]", LOCK_SWITCH);
  await named(a, ".dn-pin-dialog .dn-modal-title", "Choose a PIN");
  // Offered only where the computer password can be used too; it would open a system dialog.
  await a.session.execute(
    "[...document.querySelectorAll('.dn-pin-dialog [role=radio]')].find(b => b.textContent.trim() === 'Use a recovery code')?.click()",
  );
  await pinDialog(a, "Choose a PIN", PIN);
  await pinDialog(a, "Confirm your PIN", PIN);
  const code = await takeRecoveryCode(a, "Turn on lock");
  await waitFor("the lock switched on", () => switchIsOn(a, LOCK_SWITCH));
  return code;
}

/** Makes the current note private from its menu, with a label. */
async function makePrivate(a: App, label: string): Promise<void> {
  await noteMenu(a, "Private");
  await clickNamed(a, "[role^=menuitem]", "Make private");
  // The dialog focuses the field and selects its text a frame after it opens: letters typed
  // before that would be selected, and replaced by the next one.
  const field = await waitFor("the label field to take the focus", () =>
    a.session.execute<Element | null>("const f = document.querySelector('#private-label'); return f && document.activeElement === f ? f : null"),
  );
  await a.session.type(field, label);
  await clickNamed(a, ".dn-private-dialog button[type=submit]", "Make private");
  await waitFor("the label dialog to close", () => a.session.execute<boolean>("return !document.querySelector('.dn-private-dialog')"));
}

/** Waits until the current note window shows the PIN pad under `label`. */
function waitForPinPad(a: App, label: string): Promise<boolean> {
  return waitFor(`the PIN pad under "${label}"`, () =>
    a.session.execute<boolean>(
      "return !!document.querySelector('.dn-pinpad.is-note') && document.querySelector('.dn-locked-label')?.textContent === arguments[0]",
      label,
    ),
  );
}

/** Presses the PIN on the note's own keypad. */
async function tapPin(a: App, pin: string): Promise<void> {
  for (const digit of pin) await a.session.click(await named(a, ".dn-pin-key", digit));
}

/** The pad's message ("Wrong PIN. Try again."), once one shows. */
function pinMessage(a: App): Promise<string> {
  return waitFor("the PIN pad's message", () =>
    a.session.execute<string | null>("return document.querySelector('.dn-pin-message')?.textContent || null"),
  );
}

/** Everything the current window holds: its page, and what its title says to other programs. */
async function pageSource(a: App): Promise<string> {
  return (await a.session.title()) + (await a.session.execute<string>("return document.documentElement.outerHTML"));
}

/** What the native side answers when any window asks for this note or its list row. */
function nativeAnswers(a: App, noteId: string): Promise<string> {
  return a.session.executeAsync<string>(
    `const done = arguments[arguments.length - 1], { invoke } = window.__TAURI_INTERNALS__;
     Promise.all([
       invoke('get_note', { id: arguments[0] }),
       invoke('list_notes', { filter: 'active', query: '' }),
       invoke('list_reminders', { query: '' }),
     ]).then(r => done(JSON.stringify(r)), e => done('refused ' + JSON.stringify(e)));`,
    noteId,
  );
}

describe("the privacy lock in the real app", () => {
  it("hides a private note's text everywhere until the PIN is given, also after a restart", async () => {
    const data = newDataDir();
    app = await App.launch(data);
    const label = await newNote(app, [TITLE, SECRET]);
    const noteId = label.slice("note-".length);
    await app.manager();
    await search(app, "blood", [TITLE]);
    // The checks below can fail: before the lock, the native side does give the text.
    expect(await nativeAnswers(app, noteId)).toMatch(NOTE_TEXT);

    await setUpLock(app);
    await app.switchToLabel(label);
    await makePrivate(app, LABEL);
    await managerMenu(app, "Lock now");

    await app.switchToLabel(label);
    await waitForPinPad(app, LABEL);
    expect(await pageSource(app)).not.toMatch(NOTE_TEXT);
    expect(x11Windows().filter((w) => NOTE_TEXT.test(w.name))).toEqual([]);
    const answers = await nativeAnswers(app, noteId);
    expect(answers).toContain(LABEL);
    expect(answers).not.toMatch(NOTE_TEXT);

    // The search still holds "blood": the locked note must not match on its text.
    await app.switchToLabel("manager");
    await waitForRows(app, []);
    expect(await pageSource(app)).not.toMatch(/Clinic|appointment|results/i);

    // A wrong PIN says so and opens nothing.
    await app.switchToLabel(label);
    await tapPin(app, WRONG_PIN);
    expect(await pinMessage(app)).toBe("Wrong PIN. Try again.");
    expect(await pageSource(app)).not.toMatch(NOTE_TEXT);

    // Private notes are locked at every start.
    await app.quit();
    app = await App.launch(data);
    await app.switchToLabel(label);
    await waitForPinPad(app, LABEL);
    expect(await pageSource(app)).not.toMatch(NOTE_TEXT);

    await tapPin(app, PIN);
    expect(await paragraphs(app)).toEqual([TITLE, SECRET]);
  });

  it("makes wrong PINs wait, and the wait outlasts a restart", async () => {
    const data = newDataDir();
    app = await App.launch(data);
    const label = await newNote(app, [TITLE, SECRET]);
    await setUpLock(app);
    await app.switchToLabel(label);
    await makePrivate(app, LABEL);
    await managerMenu(app, "Lock now");
    await app.switchToLabel(label);
    await waitForPinPad(app, LABEL);

    for (let attempt = 1; attempt <= 4; attempt++) {
      await tapPin(app, WRONG_PIN);
      expect(await pinMessage(app), `attempt ${attempt}`).toBe("Wrong PIN. Try again.");
    }
    await tapPin(app, WRONG_PIN);
    const fifthAt = Date.now();
    expect(await pinMessage(app)).toMatch(/^Wrong PIN\. Try again in (30|2\d) s$/);
    expect(
      await app.session.execute<boolean>("return [...document.querySelectorAll('.dn-pin-key')].every(k => k.disabled)"),
      "the keypad is off during the wait",
    ).toBe(true);

    await app.quit();
    app = await App.launch(data);
    await app.switchToLabel(label);
    await waitForPinPad(app, LABEL);
    // Even the right PIN is refused while the wait runs, and does not say it was wrong.
    await tapPin(app, PIN);
    expect(await pinMessage(app)).toMatch(/^Try again in \d+ s$/);
    expect(Date.now() - fifthAt, "asked again within the 30 s wait").toBeLessThan(30_000);
    expect(await pageSource(app)).not.toMatch(NOTE_TEXT);

    await waitFor("the wait to end", () => app!.session.execute<boolean>("return !document.querySelector('.dn-pin-key').disabled"), 35_000);
    expect(Date.now() - fifthAt, "the wait lasted").toBeGreaterThan(28_000);
    await tapPin(app, PIN);
    expect(await paragraphs(app)).toEqual([TITLE, SECRET]);
  }, 120_000);

  it("lets the recovery code choose a new PIN, which replaces the old one", async () => {
    app = await App.launch(newDataDir());
    const label = await newNote(app, [TITLE, SECRET]);
    const code = await setUpLock(app);
    await app.switchToLabel(label);
    await makePrivate(app, LABEL);
    await managerMenu(app, "Lock now");

    await app.switchToLabel(label);
    await waitForPinPad(app, LABEL);
    await clickNamed(app, "button", "Forgot your PIN?");
    const field = await waitFor("the recovery code field", () => app!.session.find('input[aria-label="Recovery code"]'));
    // Typed the way people do: lower case, no dashes.
    await app.session.type(field, code.replaceAll("-", "").toLowerCase());
    await clickNamed(app, ".dn-code-dialog button[type=submit]", "Continue");

    // Settings opens at "choose a new PIN", and gives a new code for it.
    await app.switchToLabel("settings");
    await pinDialog(app, "Choose a new PIN", NEW_PIN);
    await pinDialog(app, "Confirm your new PIN", NEW_PIN);
    expect(await takeRecoveryCode(app, "Done")).not.toBe(code);

    await managerMenu(app, "Lock now");
    await app.switchToLabel(label);
    await waitForPinPad(app, LABEL);
    await tapPin(app, PIN);
    expect(await pinMessage(app)).toBe("Wrong PIN. Try again.");
    await tapPin(app, NEW_PIN);
    expect(await paragraphs(app)).toEqual([TITLE, SECRET]);
  });

  it("announces a locked note's reminder as \"Private note\"", async () => {
    app = await App.launch(newDataDir());
    const due = minuteAfter(35_000);
    const label = await newNote(app, [TITLE, SECRET]);
    await setReminder(app, label, due);
    await setUpLock(app);
    await app.switchToLabel(label);
    await makePrivate(app, LABEL);
    await managerMenu(app, "Lock now");
    await app.switchToLabel(label);
    await waitForPinPad(app, LABEL);
    expect(Date.now(), "locked in time (raise the lead if this fails)").toBeLessThan(due.getTime() - 3_000);
    expect(notifications.shown).toEqual([]);

    const [shown] = await notifications.waitForShown(1, due.getTime() - Date.now() + 15_000);
    expect(shown!.summary).toBe("Private note");
    expect(JSON.stringify(notifications.shown)).not.toMatch(NOTE_TEXT);
  }, 150_000);
});
