import { projectsInView, projectViewNames } from "@t3tools/client-runtime/state/project-views";

import { useUiStateStore } from "../uiStateStore";
import { readProjects, useProjects } from "./entities";

export {
  addedProjectUpdate,
  newProjectViews,
  projectKeysInView,
} from "@t3tools/client-runtime/state/project-views";

export function useProjectsInView() {
  const projects = useProjects();
  const view = useUiStateStore((state) => state.activeProjectView);
  return projectsInView(projects, view);
}

export function readProjectsInView() {
  return projectsInView(readProjects(), useUiStateStore.getState().activeProjectView);
}

export function useProjectViewNames() {
  const projects = useProjects();
  const empty = useUiStateStore((state) => state.emptyProjectViews);
  const active = useUiStateStore((state) => state.activeProjectView);
  return projectViewNames(projects, [...empty, active]);
}
