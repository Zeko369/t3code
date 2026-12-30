import { expect } from "e2e";

import { test, WEB } from "./t3.ts";

test(
  "Overlapping project views survive a reload and removing one keeps the other",
  WEB,
  async ({ t3, app, browser, screen }) => {
    const atlas = await t3.project("Atlas");
    const garden = await t3.project("Garden");
    const thread = await t3.thread({
      project: atlas,
      title: "Plan the release",
      messages: ["first"],
    });
    await t3.thread({ project: garden, title: "Order plants", messages: ["first"] });
    await t3.open(thread);
    const button = (name: string) => screen.getByRole("button", name, { exact: true });
    const create = async (name: string, projects: string[]) => {
      await button("New view").tap();
      await screen.getByRole("textbox", "View name").fill(name);
      for (const project of projects) {
        await screen.getByRole("checkbox", project, { exact: false }).tap();
      }
      await app.screenshot("create-" + name);
      await button("Create view").tap();
      await expect(button(name)).toBeVisible();
    };
    await create("Studio", ["Atlas"]);
    await create("Favorites", ["Atlas", "Garden"]);
    await button("Studio").tap();
    const sidebar = screen.getByRole("navigation", "Threads");
    const release = sidebar.getByRole("button", "Plan the release", { exact: false });
    const plants = sidebar.getByRole("button", "Order plants", { exact: false });
    await expect(release).toBeVisible();
    await expect(plants).not.toBeAttached();
    await app.screenshot("studio");
    await browser.reload();
    await expect(release).toBeVisible();
    await expect(plants).not.toBeAttached();
    await button("Favorites").tap();
    await expect(plants).toBeVisible();
    await expect(release).toBeVisible();
    await app.screenshot("favorites");
    await button("Edit view").tap();
    await screen.getByRole("textbox", "View name").fill("Today");
    await button("Save changes").tap();
    await expect(button("Today")).toBeVisible();
    await button("Edit view").tap();
    await button("Delete view").tap();
    await button("Delete view").tap();
    await expect(button("Today")).not.toBeAttached();
    await expect(plants).toBeVisible();
    await button("Studio").tap();
    await expect(release).toBeVisible();
    await expect(plants).not.toBeAttached();
  },
);
