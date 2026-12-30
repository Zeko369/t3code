import { useAtomValue } from "@effect/atom-react";
import {
  projectsInView,
  projectViewNames,
  resolveProjectView,
} from "@t3tools/client-runtime/state/project-views";
import * as Arr from "effect/Array";
import * as Equivalence from "effect/Equivalence";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";

import { appAtomRegistry } from "./atom-registry";
import { mobilePreferencesAtom } from "./preferences";
import { environmentProjects } from "./projects";
import { shellCachesReadAtom } from "./shell";

const savedProjectViewAtom = Atom.make((get) => {
  const preferences = get(mobilePreferencesAtom);
  return AsyncResult.isSuccess(preferences) ? (preferences.value.activeProjectView ?? null) : null;
}).pipe(Atom.withLabel("mobile-saved-project-view"));

const activeProjectViewAtom = Atom.make((get) =>
  resolveProjectView({
    view: get(savedProjectViewAtom),
    projects: get(environmentProjects.projectsAtom),
    projectsLoaded: () => get(shellCachesReadAtom),
  }),
).pipe(Atom.withLabel("mobile-active-project-view"));

const projectsInViewAtom = Atom.make((get) =>
  projectsInView(get(environmentProjects.projectsAtom), get(activeProjectViewAtom)),
).pipe(Atom.withLabel("mobile-projects-in-view"));

const projectViewNamesAtom = Atom.make((get) =>
  projectViewNames(get(environmentProjects.projectsAtom), [get(activeProjectViewAtom)]),
).pipe(
  Atom.withEquality(Arr.makeEquivalence(Equivalence.String)),
  Atom.withLabel("mobile-project-view-names"),
);

/** The view this device shows, or null for All. */
export const useActiveProjectView = () => useAtomValue(activeProjectViewAtom);

export const readActiveProjectView = () => appAtomRegistry.get(activeProjectViewAtom);

export const useProjectsInView = () => useAtomValue(projectsInViewAtom);

export const readProjectsInView = () => appAtomRegistry.get(projectsInViewAtom);

export const useProjectViewNames = () => useAtomValue(projectViewNamesAtom);
