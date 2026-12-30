import { useGT } from "gt-react-native";

import { useProjectViewNames } from "../../state/project-view";
import { ListFilterMenu } from "../layout/workspace/ListFilterMenu";

/** Nothing to choose until a connected server has a view, so stock servers never show it. */
export function ProjectViewMenu(props: {
  readonly value: string | null;
  readonly onChange: (view: string | null) => void;
}) {
  const gt = useGT();
  const names = useProjectViewNames();
  if (names.length === 0) return null;
  const all = gt({ context: "project view with every project" })`All`;
  return (
    <ListFilterMenu
      label={props.value ?? all}
      selectionIcon="square.grid.2x2"
      accessibilityLabel={gt`Project view`}
      active={props.value !== null}
      actions={[
        { id: "all", title: all, state: props.value === null ? "on" : "off" },
        ...names.map((name) => ({
          id: JSON.stringify(name),
          title: name,
          state: name === props.value ? ("on" as const) : ("off" as const),
        })),
      ]}
      onSelect={(id) => props.onChange(names.find((name) => JSON.stringify(name) === id) ?? null)}
    />
  );
}
