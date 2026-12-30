import { ProjectId } from "@t3tools/contracts/baseSchemas";
import { useUiStateStore } from "~/uiStateStore";
import type * as Context from "effect/Context";
import { expect, it, vi } from "vite-plus/test";
import { cdp, page, userEvent } from "vite-plus/test/browser";

import "~/index.css";

import * as primaryAuth from "~/environments/primary/auth";
import { useSearchQueryHistoryStore } from "~/searchQueryHistoryStore";
import {
  ENVIRONMENT_ID,
  installFakeEnvironment,
  threadWithHistory,
  type FakeDriver,
} from "../../test/fakeEnvironment";
import { openApp } from "../../test/openApp";

vi.mock("~/environments/primary/auth", { spy: true });
vi.mock("~/components/ThreadRouteView", () => ({ ThreadRouteView: () => null }));

vi.mock("../../../../packages/client-runtime/src/connection/driver.ts", async (importOriginal) => {
  const [actual, { fakeDriver }, Layer] = await Promise.all([
    importOriginal<{ readonly ConnectionDriver: Context.Key<unknown, FakeDriver> }>(),
    import("../../test/fakeEnvironment"),
    import("effect/Layer"),
  ]);
  return { ...actual, layer: Layer.succeed(actual.ConnectionDriver, fakeDriver) };
});

const first = threadWithHistory("search-first", 1);
const second = threadWithHistory("search-second", 1);
const storageKey = "t3code:thread-search-history:v1";

// Mounts the whole app on the second thread with `history` as the saved recent searches.
// Each test mounts its own app: one long flow overran the per-test timeout on slow CI runners.
async function openSearchApp(
  history: ReadonlyArray<string> = [],
  options?: Parameters<typeof installFakeEnvironment>[1],
) {
  await using stack = new AsyncDisposableStack();
  const searchHistory = useSearchQueryHistoryStore.getState();
  searchHistory.clear();
  for (const query of history) searchHistory.remember(query);
  stack.use(installFakeEnvironment([first, second], options));
  stack.use(
    vi
      .spyOn(primaryAuth, "resolveInitialServerAuthGateState")
      .mockResolvedValue({ status: "authenticated" }),
  );
  await page.viewport(1400, 900);
  const screen = stack.use(await openApp(`/${ENVIRONMENT_ID}/${second.id}`));
  await vi.waitFor(() => {
    expect(screen.router.state.location.pathname).toBe(`/${ENVIRONMENT_ID}/${second.id}`);
  });
  return {
    app: stack.move(),
    router: screen.router,
    search: screen.getByRole("combobox", { name: "Search threads" }),
    results: screen.getByRole("listbox", { name: "Thread search results" }),
    recent: screen.getByRole("listbox", { name: "Recent searches" }),
    clearHistory: screen.getByRole("button", { name: "Clear search history" }),
    clearSearch: screen.getByRole("button", { name: "Clear thread search" }),
  };
}

it("keeps the search query and results after opening a result", async () => {
  const { app, router, search, results } = await openSearchApp();
  await using _app = app;
  await userEvent.fill(search, "search-");
  await expect.element(results.getByRole("option")).toHaveLength(2);

  await results.getByRole("option", { name: new RegExp(first.title) }).click();
  await vi.waitFor(() => {
    expect(router.state.location.pathname).toBe(`/${ENVIRONMENT_ID}/${first.id}`);
  });
  await expect.element(search).toHaveValue("search-");
  await expect.element(results.getByRole("option")).toHaveLength(2);

  // The mounted second row moves up, and a click on it must use its new place and query.
  await userEvent.fill(search, "search-second");
  await expect.element(results.getByRole("option")).toHaveLength(1);
  await results.getByRole("option", { name: new RegExp(second.title) }).click();
  await vi.waitFor(() => {
    expect(router.state.location.pathname).toBe(`/${ENVIRONMENT_ID}/${second.id}`);
  });
  expect(useSearchQueryHistoryStore.getState().queries[0]).toBe("search-second");
});

it("finds threads by the project group's name their rows show", async () => {
  const repositoryIdentity = {
    canonicalKey: "github.com/acme/render",
    locator: {
      source: "git-remote" as const,
      remoteName: "origin",
      remoteUrl: "https://github.com/acme/render.git",
    },
    name: "render",
    displayName: "acme/render",
  };
  // A group takes the repository's name only once it holds a second copy.
  const { app, search, results } = await openSearchApp([], {
    repositoryIdentity,
    extraProjects: [
      { id: ProjectId.make("project-render-copy"), title: "render-copy", repositoryIdentity },
    ],
  });
  await using _app = app;
  await userEvent.fill(search, "acme");
  await expect.element(results.getByRole("option")).toHaveLength(2);
});

it("reopens and clears recent searches", async () => {
  const { app, search, results, recent, clearSearch, clearHistory } = await openSearchApp([
    "search-",
  ]);
  await using _app = app;
  await expect.element(recent).not.toBeInTheDocument();
  await search.click();
  const saved = recent.getByRole("option", { name: "search-", exact: true });
  await expect.element(saved).toBeVisible();
  await userEvent.fill(search, "no matching thread");
  await userEvent.keyboard("{Escape}");
  await expect.element(search).toHaveValue("");
  await expect.element(recent.getByRole("option", { name: "no matching thread" })).toBeVisible();
  await saved.click();
  await expect.element(search).toHaveValue("search-");
  await expect.element(search).toHaveFocus();
  await expect.element(results.getByRole("option")).toHaveLength(2);
  await clearSearch.click();
  await expect.element(saved).toHaveLength(1);
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await expect.element(search).toHaveValue("search-");
  await userEvent.keyboard("{Escape}{Escape}");
  await expect.element(recent).not.toBeInTheDocument();
  await search.click();
  await clearHistory.click();
  await expect.element(search).toHaveFocus();
  await expect.element(search).toHaveValue("");
  await expect.element(recent).not.toBeInTheDocument();
});

it("shares recent searches across tabs and keeps them for the session when storage is full", async () => {
  const { app, router, search, results, recent, clearHistory } = await openSearchApp();
  await using _app = app;
  localStorage.setItem(
    storageKey,
    JSON.stringify({ state: { queries: ["other tab"] }, version: 0 }),
  );
  await userEvent.fill(search, "current tab");
  await userEvent.keyboard("{Escape}");
  await expect.element(recent.getByRole("option", { name: "other tab" })).toBeVisible();
  localStorage.removeItem(storageKey);
  window.dispatchEvent(new StorageEvent("storage", { key: storageKey, storageArea: localStorage }));
  await expect.element(recent).not.toBeInTheDocument();

  const setItem = Storage.prototype.setItem;
  using _quota = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
    this: Storage,
    key,
    value,
  ) {
    if (key === storageKey) throw new DOMException("Storage is full", "QuotaExceededError");
    setItem.call(this, key, value);
  });
  await userEvent.fill(search, "search-");
  await results.getByRole("option", { name: new RegExp(first.title) }).click();
  await vi.waitFor(() => {
    expect(router.state.location.pathname).toBe(`/${ENVIRONMENT_ID}/${first.id}`);
  });
  await userEvent.fill(search, "session only");
  await userEvent.keyboard("{Escape}");
  await expect.element(search).toHaveValue("");
  await expect.element(recent.getByRole("option", { name: "search-" })).toBeVisible();
  await expect.element(recent.getByRole("option", { name: "session only" })).toBeVisible();
  await clearHistory.click();
  await expect.element(recent).not.toBeInTheDocument();
});

it("widens the header icon buttons' touch targets without covering each other", async () => {
  const touch = async (enabled: boolean) => {
    await cdp().send("Emulation.setTouchEmulationEnabled", { enabled, maxTouchPoints: 1 });
  };
  await touch(true);
  await using _touch = { [Symbol.asyncDispose]: () => touch(false) };
  const { app } = await openSearchApp();
  await using _app = app;
  const projectsLocator = page.getByRole("combobox", { name: "Projects" });
  await expect.element(projectsLocator).toBeVisible();
  const projects = projectsLocator.element();
  const newThread = page.getByRole("button", { name: "New thread" }).element();
  const hit = (x: number, y: number) => document.elementFromPoint(x, y)?.closest("button");
  const box = newThread.getBoundingClientRect();
  expect(hit(box.left + box.width / 2, box.bottom + 8)).toBe(newThread);
  const edge = projects.getBoundingClientRect();
  expect(hit(edge.right - 2, edge.top + edge.height / 2)).toBe(projects);
});

it("filters the sidebar by project from the keyboard without switching threads", async () => {
  const { app, router } = await openSearchApp([], {
    extraProjects: [{ id: ProjectId.make("backend"), title: "Backend" }],
  });
  await using _app = app;
  await expect.element(page.getByRole("combobox", { name: "Projects" })).toBeVisible();
  const modifier = navigator.platform.startsWith("Mac") ? "Meta" : "Control";
  await userEvent.keyboard(`{${modifier}>}{Alt>}p{/Alt}{/${modifier}}`);
  const picker = page.getByPlaceholder("Search projects...");
  await expect.element(picker).toHaveFocus();
  await userEvent.keyboard("Back");
  await expect.element(page.getByRole("option", { name: /Backend/ })).toBeVisible();
  await userEvent.keyboard("{Enter}");
  await expect.element(picker).not.toBeInTheDocument();
  await expect.element(page.getByRole("combobox", { name: /Projects: Backend/ })).toBeVisible();
  expect(router.state.location.pathname).toBe(`/${ENVIRONMENT_ID}/${second.id}`);
});

it("filters the sidebar picker and thread search without changing the open thread", async () => {
  const homeProjectId = ProjectId.make("home-project");
  const workProjectId = ProjectId.make("work-project");
  const home = { ...threadWithHistory("view-home", 1), projectId: homeProjectId };
  const work = { ...threadWithHistory("view-work", 1), projectId: workProjectId };
  const unassigned = threadWithHistory("view-unassigned", 1);
  using _environment = installFakeEnvironment([home, work, unassigned], {
    extraProjects: [
      { id: homeProjectId, title: "Home test project", projectViews: ["Home", "Studio"] },
      { id: workProjectId, title: "Work test project", projectViews: ["Work", "Studio"] },
    ],
  });
  const { activeProjectView, sidebarProjectScopeKeys } = useUiStateStore.getState();
  using stack = new DisposableStack();
  stack.defer(() => useUiStateStore.setState({ activeProjectView, sidebarProjectScopeKeys }));
  useUiStateStore.setState({ activeProjectView: null, sidebarProjectScopeKeys: [] });
  using _auth = vi
    .spyOn(primaryAuth, "resolveInitialServerAuthGateState")
    .mockResolvedValue({ status: "authenticated" });
  await page.viewport(1400, 900);
  const path = `/${ENVIRONMENT_ID}/${work.id}`;
  await using screen = await openApp(path);
  const { router } = screen;
  const view = screen.getByRole("group", { name: "Project views" });
  const search = screen.getByRole("combobox", { name: "Search threads" });
  const results = screen.getByRole("listbox", { name: "Thread search results" });

  await userEvent.fill(search, "view-");
  await expect.element(results.getByRole("option")).toHaveLength(3);

  await view.getByRole("button", { name: "Home" }).click();
  await expect.element(results.getByRole("option")).toHaveLength(1);
  await expect.element(results.getByRole("option", { name: new RegExp(home.title) })).toBeVisible();
  expect(router.state.location.pathname).toBe(path);
  await screen.getByRole("combobox", { name: "Projects", exact: true }).click();
  const projectPicker = page.getByRole("dialog");
  await expect
    .element(projectPicker.getByRole("option", { name: "All projects in Home" }))
    .toBeVisible();
  await expect
    .element(projectPicker.getByRole("option", { name: /Home test project/ }))
    .toBeVisible();
  await expect
    .element(projectPicker.getByRole("option", { name: /Work test project/ }))
    .not.toBeInTheDocument();
  await userEvent.keyboard("{Escape}");

  await view.getByRole("button", { name: "Studio" }).click();
  await expect.element(results.getByRole("option")).toHaveLength(2);
  await view.getByRole("button", { name: "Work" }).click();
  await expect.element(results.getByRole("option")).toHaveLength(1);
  await expect.element(results.getByRole("option", { name: new RegExp(work.title) })).toBeVisible();
  await view.getByRole("button", { name: "All" }).click();
  await expect.element(results.getByRole("option")).toHaveLength(3);
});
