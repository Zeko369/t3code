# Collapsible thread sections

Keep a busy thread list short while preserving the open conversation and signals that need attention. This is a per-device display preference on web, desktop and both mobile clients.

## Rebuild

Use the current thread list's existing section controls and activity indicators. In the regular list, show independent Pinned and Active headings for nonempty sections, expanded by default. Remember their state locally. Keep a running pinned thread in Pinned. Leave project folders, search, drafts, tasks and existing section controls usable. Share row layout decisions across clients where the current architecture allows it.

## Acceptance checks

- Open an active thread and collapse Active. Only its row remains under the heading. The count still includes the hidden rows. Expand again and check ordering.
- Collapse Pinned as well. Show the most urgent activity among hidden rows only. A selected row must not generate a second signal in the heading.
- Reopen the app and check both settings independently. Switch to project folders and back. A closed section must not hide a folder's contents.
- Check keyboard navigation, pinning and drag targets with sections open, closed and empty. Search for a hidden thread and open it.

Run the shared thread list layout tests and both mobile preference or list suites. Recheck web sidebar interaction tests when upstream changes drag geometry or grouping. Retire this patch once upstream meets the same checks.
