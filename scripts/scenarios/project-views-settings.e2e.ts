import { expect } from "e2e";

import { test, WEB } from "./t3.ts";

test(
  "Select a view from the overflow menu and add a project to it from Settings",
  WEB,
  async ({ t3, app, browser, screen }) => {
    const atlas = await t3.project("Atlas");
    const thread = await t3.thread({
      project: atlas,
      title: "Plan the release",
      messages: ["first"],
    });
    await t3.open(thread);

    const button = (name: string) => screen.getByRole("button", name, { exact: true });
    for (const name of ["Alpha", "Bravo", "Charlie", "Delta"]) {
      await button("New view").tap();
      await screen.getByRole("textbox", "View name").fill(name);
      if (name === "Alpha") await screen.getByRole("checkbox", /Atlas/).tap();
      await button("Create view").tap();
      await expect(button(name)).toBeVisible();
    }
    await button("More views").tap();
    await app.screenshot("more-views");
    await screen.getByRole("menuitem", "Charlie").tap();
    await expect(button("Charlie")).toBeVisible();
    await browser.reload();
    await expect(button("Charlie")).toBeVisible();

    await t3.open("/settings/projects");
    await button("Project scope: All projects").tap();
    await screen.getByRole("menuitemradio", /^Atlas/).tap();
    await button("Project views").tap();
    await screen.getByRole("menuitemcheckbox", "Charlie").tap();
    await browser.keyboard.press("Escape");
    await expect(screen.getByText("Alpha, Charlie", { exact: true })).toBeVisible();
    await app.screenshot("project-views-settings");

    await t3.open(thread);
    const sidebar = screen.getByRole("navigation", "Threads");
    const release = sidebar.getByRole("button", "Plan the release", { exact: false });
    await expect(release).toBeVisible();
    await button("Bravo").tap();
    await expect(release).not.toBeAttached();
    await button("Alpha").tap();
    await expect(release).toBeVisible();
  },
);
