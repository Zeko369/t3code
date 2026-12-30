import { AuthOrchestrationOperateScope } from "@t3tools/contracts/auth";
import { T, useGT } from "gt-react";
import { EllipsisIcon, LayersIcon, PencilIcon, PlusIcon } from "lucide-react";
import { useRef, useState } from "react";

import { useProjectGroupUpdate } from "~/hooks/useProjectGroupUpdate";
import { cn } from "~/lib/utils";
import { useProjects } from "~/state/entities";
import { useEnvironmentIdentities } from "~/state/environments";
import { useProjectViewNames } from "~/state/projectView";
import { useEnvironmentsWithScope } from "~/state/session";
import { useUiStateStore } from "~/uiStateStore";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import {
  Dialog,
  DialogFooter,
  DialogHeader,
  DialogPanel,
  DialogPopup,
  DialogTitle,
} from "../ui/dialog";
import { Input } from "../ui/input";
import { Menu, MenuItem, MenuItemLabel, MenuPopup, MenuTrigger } from "../ui/menu";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";

const colors = [
  "bg-sky-500/15 text-sky-700 dark:text-sky-300",
  "bg-teal-500/15 text-teal-700 dark:text-teal-300",
  "bg-violet-500/15 text-violet-700 dark:text-violet-300",
  "bg-amber-500/15 text-amber-800 dark:text-amber-300",
  "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300",
];

const segmenter = new Intl.Segmenter();

export function ViewAvatar({ name }: { name: string }) {
  const hash = Array.from(name).reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0);
  const initial = segmenter.segment(name).containing(0)?.segment;
  return (
    <span
      aria-hidden
      className={cn(
        "inline-grid size-5 shrink-0 place-items-center rounded-full text-2xs font-semibold",
        colors[hash % colors.length],
      )}
    >
      {initial?.toUpperCase()}
    </span>
  );
}

export function SidebarProjectViews({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (view: string | null) => void;
}) {
  const gt = useGT();
  const names = useProjectViewNames();
  const [editor, setEditor] = useState<{ view: string | null } | null>(null);
  const visible = names.slice(0, 3);
  if (value !== null && !visible.includes(value)) visible[2] = value;
  const more = names.filter((name) => !visible.includes(name));
  return (
    <div
      role="group"
      aria-label={gt`Project views`}
      className="mb-1 flex min-w-0 items-center gap-0.5"
    >
      {[null, ...visible].map((name) => {
        const label = name ?? gt`All`;
        const selected = name === value;
        return (
          <SharedTooltipTrigger
            key={name ?? ""}
            label={label}
            side="bottom"
            render={
              <button
                type="button"
                aria-label={label}
                aria-pressed={selected}
                onClick={() => {
                  if (!selected) onChange(name);
                }}
                className={cn(
                  "flex h-7 cursor-pointer items-center justify-center gap-1 rounded-full text-xs font-medium text-sidebar-muted-foreground outline-none hover:bg-sidebar-row-hover focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                  selected
                    ? "min-w-7 bg-sidebar-row-selected pl-1 pr-2 text-sidebar-foreground"
                    : "shrink-0 px-0.5",
                )}
              />
            }
          >
            {name === null ? (
              <LayersIcon className="mx-0.5 size-4 shrink-0" />
            ) : (
              <ViewAvatar name={name} />
            )}
            {selected && (
              <span dir="auto" className="truncate">
                {label}
              </span>
            )}
          </SharedTooltipTrigger>
        );
      })}
      {more.length > 0 && (
        <Menu>
          <MenuTrigger
            render={<Button size="icon-xs" variant="ghost-muted" aria-label={gt`More views`} />}
          >
            <EllipsisIcon />
          </MenuTrigger>
          <MenuPopup align="start">
            {more.map((name) => (
              <MenuItem key={name} onClick={() => onChange(name)}>
                <ViewAvatar name={name} />
                <MenuItemLabel>{name}</MenuItemLabel>
              </MenuItem>
            ))}
          </MenuPopup>
        </Menu>
      )}
      <div className="ml-auto flex shrink-0">
        {value !== null && (
          <Button
            size="icon-xs"
            variant="ghost-muted"
            aria-label={gt`Edit view`}
            title={gt`Edit view`}
            onClick={() => setEditor({ view: value })}
          >
            <PencilIcon />
          </Button>
        )}
        <Button
          size="icon-xs"
          variant="ghost-muted"
          aria-label={gt`New view`}
          title={gt`New view`}
          onClick={() => setEditor({ view: null })}
        >
          <PlusIcon />
        </Button>
      </div>
      {editor && (
        <ProjectViewEditor
          original={editor.view}
          onClose={() => setEditor(null)}
          onSaved={onChange}
        />
      )}
    </div>
  );
}

export function ProjectViewEditor({
  original,
  initialProjectKey,
  onClose,
  onSaved,
}: {
  original: string | null;
  initialProjectKey?: string;
  onClose: () => void;
  onSaved?: (view: string | null) => void;
}) {
  const gt = useGT();
  const names = useProjectViewNames();
  const projects = useProjects();
  const environments = useEnvironmentIdentities();
  const editable = useEnvironmentsWithScope(environments, AuthOrchestrationOperateScope);
  const labels = new Map(environments.map((e) => [e.environmentId, e.label]));
  const choices = projects
    .flatMap((project) =>
      project.isScratch || project.projectViews === undefined
        ? []
        : [
            {
              id: project.id,
              environmentId: project.environmentId,
              environmentLabel: labels.get(project.environmentId) ?? null,
              key: `${project.environmentId}:${project.id}`,
              title: project.title,
              path: project.workspaceRoot,
              views: project.projectViews,
              member: original !== null && project.projectViews.includes(original),
            },
          ],
    )
    .sort((a, b) => a.title.localeCompare(b.title));
  const { updateProjectGroup } = useProjectGroupUpdate();
  const [name, setName] = useState(original ?? "");
  const [query, setQuery] = useState("");
  const [changes, setChanges] = useState(
    () => new Map<string, boolean>(initialProjectKey ? [[initialProjectKey, true]] : []),
  );
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const nameInput = useRef<HTMLInputElement>(null);
  const cleaned = name.trim().normalize("NFC");
  const duplicate = ["All", gt`All`, ...names.filter((n) => n !== original)].some(
    (n) => n.toLowerCase() === cleaned.toLowerCase(),
  );
  const valid = cleaned.length > 0 && cleaned.length <= 48 && !duplicate;
  const filter = query.trim().toLowerCase();
  const matching = choices.filter((p) =>
    [p.title, p.path, p.environmentLabel].some((v) => v?.toLowerCase().includes(filter)),
  );
  const save = async () => {
    if (saving || (!deleting && !valid)) return;
    const next = deleting ? null : cleaned;
    const selected = (p: (typeof choices)[number]) =>
      next !== null && (changes.get(p.key) ?? p.member);
    const changed = choices.filter(
      (p) => selected(p) !== p.member || (p.member && next !== original),
    );
    setSaving(true);
    const result = await updateProjectGroup(
      changed,
      (p) => {
        const remaining = p.views.filter((view) => view !== original && view !== next);
        return { projectViews: next !== null && selected(p) ? [...remaining, next] : remaining };
      },
      gt`Could not update view`,
    );
    setSaving(false);
    if (result._tag === "Failure") return;
    useUiStateStore.setState((state) => {
      const empty = state.emptyProjectViews.filter((view) => view !== original && view !== next);
      if (next !== null && !choices.some(selected)) empty.push(next);
      return { emptyProjectViews: empty };
    });
    onSaved?.(next);
    onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogPopup initialFocus={nameInput} showCloseButton={!saving}>
        <DialogHeader>
          <DialogTitle>
            {deleting ? gt`Delete view` : original === null ? gt`New view` : gt`Edit view`}
          </DialogTitle>
        </DialogHeader>
        <DialogPanel>
          {deleting ? (
            <p className="text-sm text-muted-foreground">{gt`Remove “${{ view: original }}” from all projects? Your projects and threads will stay in All.`}</p>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-sm font-medium" htmlFor="project-view-name">
                  <T>View name</T>
                </label>
                <div className="flex items-center gap-2">
                  {cleaned && <ViewAvatar name={cleaned} />}
                  <Input
                    id="project-view-name"
                    ref={nameInput}
                    maxLength={48}
                    value={name}
                    disabled={saving}
                    onChange={(event) => setName(event.currentTarget.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" && !event.nativeEvent.isComposing) void save();
                    }}
                    aria-invalid={duplicate}
                  />
                </div>
                {duplicate && (
                  <p role="alert" className="text-xs text-destructive-foreground">
                    <T>That view name is already in use.</T>
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="project-view-filter">
                  <T>Projects</T>
                </label>
                <Input
                  id="project-view-filter"
                  type="search"
                  placeholder={gt`Filter projects…`}
                  value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)}
                />
                <div className="max-h-[36dvh] overflow-y-auto overscroll-contain">
                  {matching.map((project) => (
                    <label
                      key={project.key}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-accent"
                    >
                      <Checkbox
                        checked={changes.get(project.key) ?? project.member}
                        disabled={saving || !editable.has(project.environmentId)}
                        onCheckedChange={(checked) =>
                          setChanges(new Map(changes).set(project.key, checked))
                        }
                      />
                      <div className="min-w-0">
                        <div dir="auto" className="truncate text-sm">
                          {project.title}
                        </div>
                        <div dir="ltr" className="truncate text-xs text-muted-foreground">
                          {environments.length > 1 && (
                            <>
                              <bdi>{project.environmentLabel ?? project.environmentId}</bdi> ·{" "}
                            </>
                          )}
                          {project.path}
                        </div>
                      </div>
                    </label>
                  ))}
                  {matching.length === 0 && (
                    <p className="py-3 text-center text-sm text-muted-foreground">
                      <T>No projects found</T>
                    </p>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  <T>Projects can belong to several views. Empty views stay on this device.</T>
                </p>
              </div>
            </>
          )}
        </DialogPanel>
        <DialogFooter>
          {original !== null && !deleting && (
            <Button
              variant="ghost-destructive"
              className="sm:mr-auto"
              disabled={saving}
              onClick={() => setDeleting(true)}
            >
              <T>Delete view</T>
            </Button>
          )}
          <Button
            variant="outline"
            disabled={saving}
            onClick={() => (deleting ? setDeleting(false) : onClose())}
          >
            <T>Cancel</T>
          </Button>
          <Button
            variant={deleting ? "destructive" : "default"}
            disabled={saving || (!deleting && !valid)}
            onClick={() => void save()}
          >
            {deleting ? gt`Delete view` : original === null ? gt`Create view` : gt`Save changes`}
          </Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
