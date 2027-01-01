// Settings through the real app: each change reaches the notes and outlasts a restart.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { afterEach, describe, expect, it } from "vitest";
import { App, databasePath, newDataDir } from "./app";
import { clickNamed, ENTER, flipSwitch, named, newNote, noteMenu, openSettings, openTab, rowTitles, switchIsOn } from "./ui";
import { waitFor } from "./webdriver";

const CONTRAST = "High-contrast notes";
const CHECKLIST_RULE = "Mark a checklist done when every item is ticked";
const PURGE_RULE = "Empty old trash";
const DAY_MS = 86_400_000;

let app: App | undefined;

afterEach(async () => {
  await app?.quit();
  app = undefined;
});

/** Waits until the current note has (or has not) the look `className`. */
function waitForLook(a: App, className: string, on: boolean): Promise<boolean> {
  return waitFor(`the note ${on ? "with" : "without"} ${className}`, () =>
    a.session.execute<boolean>(
      "const n = document.querySelector('.dn-note'); return !!n && n.classList.contains(arguments[0]) === arguments[1]",
      className,
      on,
    ),
  );
}

/** The chosen option of the group `label`. */
async function chosen(a: App, label: string): Promise<string> {
  const group = await named(a, "[role=radiogroup]", label);
  return a.session.execute<string>(
    "const r = arguments[0].querySelector('[aria-checked=true]'); return r ? (r.getAttribute('aria-label') || r.textContent).trim() : ''",
    group,
  );
}

describe("settings in the real app", () => {
  it("applies Appearance to open notes at once and keeps it after a restart", async () => {
    const data = newDataDir();
    app = await App.launch(data);
    const label = await newNote(app, ["Reading list"]);
    await waitForLook(app, "is-high-contrast", false);
    await waitForLook(app, "is-compact", false);

    await openSettings(app, "Appearance");
    await flipSwitch(app, CONTRAST, true);
    await clickNamed(app, "[role=radio]", "Compact");
    await app.switchToLabel(label);
    await waitForLook(app, "is-high-contrast", true);
    await waitForLook(app, "is-compact", true);

    await app.quit();
    app = await App.launch(data);
    await app.switchToLabel(label);
    await waitForLook(app, "is-high-contrast", true);
    await waitForLook(app, "is-compact", true);

    await openSettings(app, "Appearance");
    expect(await switchIsOn(app, CONTRAST)).toBe(true);
    await clickNamed(app, "button", "Reset appearance");
    await app.switchToLabel(label);
    await waitForLook(app, "is-high-contrast", false);
    await waitForLook(app, "is-compact", false);
  });

  it("gives new notes the chosen colour, and turns launch at login on and off", async () => {
    app = await App.launch(newDataDir());
    await openSettings(app, "General");
    await clickNamed(app, ".dn-mini-swatches [role=radio]", "Sky");
    await waitFor("Sky chosen", () =>
      app!.session.execute<boolean>("return document.querySelector('.dn-mini-swatches [aria-checked=true]')?.getAttribute('aria-label') === 'Sky'"),
    );
    await newNote(app, ["Flight times"]);
    await clickNamed(app, "button", "Colour");
    expect(await chosen(app, "Colour")).toBe("Sky");

    // The launcher goes to the run's scratch config folder, never the desktop's.
    const autostart = join(process.env.XDG_CONFIG_HOME!, "autostart");
    const launchers = () => (existsSync(autostart) ? readdirSync(autostart) : []);
    expect(launchers()).toEqual([]);
    await openSettings(app, "General");
    await flipSwitch(app, "Launch at login", true);
    expect(launchers()).toEqual(["DeskNotes.desktop"]);
    await flipSwitch(app, "Launch at login", false);
    expect(launchers()).toEqual([]);
  });

  it("marks a checklist done once every item is ticked, when that rule is on", async () => {
    app = await App.launch(newDataDir());
    await openSettings(app, "Automations");
    expect(await switchIsOn(app, CHECKLIST_RULE), "every rule starts off").toBe(false);
    await flipSwitch(app, CHECKLIST_RULE, true);

    const label = await newNote(app, ["Packing", ""]);
    await clickNamed(app, "button", "List type");
    await clickNamed(app, "[role^=menuitem]", "Checklist");
    await app.session.type(await app.session.find(".ProseMirror"), ["passport", "charger"].join(ENTER));
    const boxes = await waitFor("two checklist items", async () => {
      const b = await app!.session.findAll(".ProseMirror li input[type=checkbox]");
      return b.length === 2 && b;
    });

    const stripShown = () => app!.session.execute<boolean>("return !!document.querySelector('.dn-done-strip')");
    await app.session.click(boxes[0]!);
    await waitFor("the first item ticked", () => app!.session.execute<boolean>("return arguments[0].checked", boxes[0]!));
    expect(await stripShown(), "one item is still open").toBe(false);
    await app.session.click(boxes[1]!);
    await waitFor("the Marked done strip", stripShown);

    await waitFor("the done note's window to close", async () => !(await app!.noteLabels()).includes(label), 15_000);
    await app.manager();
    await openTab(app, "Completed");
    await waitFor("the note in Completed", async () => (await rowTitles(app!)).includes("Packing"));
  });

  it("empties only old trash, and only after the dialog is confirmed", async () => {
    const data = newDataDir();
    app = await App.launch(data);
    for (const title of ["Old receipt", "Recent receipt"]) {
      const label = await newNote(app, [title]);
      await noteMenu(app, "Move to trash");
      await waitFor(`the window of "${title}" to close`, async () => !(await app!.noteLabels()).includes(label));
    }
    await app.quit();
    app = undefined;
    // Time travel, with DeskNotes closed: 31 and 29 days in the trash, around the 30 of the rule.
    const db = new DatabaseSync(databasePath(data));
    const age = db.prepare("UPDATE notes SET deleted_at = ? WHERE title = ?");
    expect(age.run(Date.now() - 31 * DAY_MS, "Old receipt").changes).toBe(1);
    expect(age.run(Date.now() - 29 * DAY_MS, "Recent receipt").changes).toBe(1);
    db.close();

    const trash = async () => {
      await app!.manager();
      await openTab(app!, "Trash");
      return (await rowTitles(app!)).sort();
    };
    app = await App.launch(data);
    await waitFor("both notes in the trash while the rule is off", async () => (await trash()).length === 2);

    await openSettings(app, "Automations");
    await clickNamed(app, "[role=switch]", PURGE_RULE);
    const dialog = await waitFor("the confirmation", () => app!.session.find("[role=alertdialog]"));
    expect(await app.session.text(dialog)).toMatch(/more than 30 days[\s\S]*There is 1 such note right now/);
    await clickNamed(app, "[role=alertdialog] button", "Cancel");
    await waitFor("the dialog to close", () => app!.session.execute<boolean>("return !document.querySelector('[role=alertdialog]')"));
    expect(await switchIsOn(app, PURGE_RULE), "Cancel leaves the rule off").toBe(false);
    expect(await trash()).toEqual(["Old receipt", "Recent receipt"]);

    await openSettings(app, "Automations");
    await clickNamed(app, "[role=switch]", PURGE_RULE);
    await clickNamed(app, "[role=alertdialog] button", "Turn on");
    await waitFor("the rule on", () => switchIsOn(app!, PURGE_RULE));
    await waitFor("only the old note deleted", async () => JSON.stringify(await trash()) === '["Recent receipt"]');
  });
});
