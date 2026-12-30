import type { ScopedProjectRef } from "@t3tools/contracts/environment";

import type { EnvironmentProject } from "./models.ts";

/** A null view is All: every project, including those in no view. */
export function projectsInView(projects: readonly EnvironmentProject[], view: string | null) {
  return view === null
    ? projects
    : projects.filter((project) => project.projectViews?.includes(view));
}

export function projectKeysInView(projects: readonly EnvironmentProject[], view: string | null) {
  return view === null
    ? null
    : new Set(
        projectsInView(projects, view).map((project) => `${project.environmentId}:${project.id}`),
      );
}

/** The projects a thread list or search is limited to; null while All shows everything. */
export function projectRefsInView(
  projects: readonly EnvironmentProject[],
  view: string | null,
): readonly ScopedProjectRef[] | null {
  return view === null
    ? null
    : projectsInView(projects, view).map((project) => ({
        environmentId: project.environmentId,
        projectId: project.id,
      }));
}

/** Every view name across environments, plus names a client knows that no project carries. */
export function projectViewNames(
  projects: readonly EnvironmentProject[],
  others: readonly (string | null)[] = [],
) {
  const names = new Set(projects.flatMap((project) => project.projectViews ?? []));
  for (const name of others) if (name !== null) names.add(name);
  return [...names].sort((a, b) => a.localeCompare(b));
}

/**
 * The view a client's remembered name selects. A view no project is in any more reads as All, but
 * only once every environment has reported its projects.
 */
export function resolveProjectView(input: {
  readonly view: string | null;
  readonly projects: readonly EnvironmentProject[];
  readonly projectsLoaded: () => boolean;
}) {
  const { view, projects } = input;
  if (view === null || projects.some((project) => project.projectViews?.includes(view))) {
    return view;
  }
  return input.projectsLoaded() ? null : view;
}

export function newProjectViews(view: string | null) {
  return view === null ? {} : { projectViews: [view] };
}

/** The update that shows an existing project in `view` when the user adds its folder again. */
export function addedProjectUpdate(project: EnvironmentProject, view: string | null) {
  const views = project.projectViews;
  const add = view !== null && views !== undefined && !views.includes(view);
  if (!add && project.archivedAt == null) return null;
  return {
    projectId: project.id,
    ...(project.archivedAt == null ? {} : { archived: false }),
    ...(add ? { projectViews: [...views, view] } : {}),
  };
}
