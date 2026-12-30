import { EnvironmentId, ProjectId } from "@t3tools/contracts/baseSchemas";
import { describe, expect, it } from "vite-plus/test";

import type { EnvironmentProject } from "./models.ts";
import { addedProjectUpdate, projectRefsInView, resolveProjectView } from "./projectViews.ts";

const project = (
  environment: string,
  id: string,
  projectViews?: readonly string[],
): EnvironmentProject => ({
  environmentId: EnvironmentId.make(environment),
  id: ProjectId.make(id),
  title: id,
  workspaceRoot: `/code/${id}`,
  defaultModelSelection: null,
  scripts: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...(projectViews === undefined ? {} : { projectViews }),
});

const mac = project("mac", "racy", ["Home", "Work"]);
const server = project("server", "racy", ["Home"]);
const stock = project("stock", "t3code");

describe("project views", () => {
  it("limits a list to the view's projects on every environment", () => {
    const projects = [mac, server, stock];
    expect(projectRefsInView(projects, null)).toBeNull();
    expect(projectRefsInView(projects, "Home")).toEqual([
      { environmentId: "mac", projectId: "racy" },
      { environmentId: "server", projectId: "racy" },
    ]);
  });

  it.each([
    ["keeps a view some project is in", "Work", [mac, stock], true, "Work"],
    ["reads a view nothing is in as All", "Gone", [mac, stock], true, null],
    ["keeps a missing view until every environment reported", "Home", [stock], false, "Home"],
    ["reads All as All", null, [mac], true, null],
  ])("%s", (_name, view, projects, loaded, expected) => {
    expect(resolveProjectView({ view, projects, projectsLoaded: () => loaded })).toBe(expected);
  });

  it("adds a re-added project to the view, except on a server without views", () => {
    expect(addedProjectUpdate(server, "Work")).toEqual({
      projectId: "racy",
      projectViews: ["Home", "Work"],
    });
    expect(addedProjectUpdate(stock, "Work")).toBeNull();
  });
});
