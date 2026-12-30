# Project views

Split projects into named views such as Home and Work, and show only one view's projects and threads at a time. All is always available. A project can be in several views.

## Rebuild

- Server: each project carries an ordered list of view names, set through project create, clone and update and through the matching MCP project tools. Views exist only as long as a project uses them. Store them in the fork-owned table `fork_project_views` with its own ledger `fork_schema_migrations`, and never add an upstream migration number for this feature. Run fork migrations after upstream's, and keep the import from the early preview column.
- Shared logic for names, membership and the active view belongs in client-runtime so all clients agree. The active view is a per-device choice.
- Web and desktop: a row of view buttons above the thread list, an editor to create, rename, fill and delete a view, and a Project views menu in project settings. The active view narrows the sidebar, project filter, thread search, command palette and new thread picker. It never changes the open thread.
- React Native mobile: a view picker in the list filters and the new task project picker, plus the iPad sidebar. Hide it when no connected server has views.
- A project added while a view is active joins it. Project-less chats belong to no view, so offer them only in All. If a view disappears, fall back to All once projects have loaded.
- The project filter shortcut lists only projects in the active view. Changing the view clears a project filter.

## Known gaps

`apps/mobile-nitro` has no view picker and always shows All. The nightly and iPhone build scripts from the original work are not part of this feature.

## Acceptance checks

1. Create two overlapping views, switch between them, reload, rename one and delete it. The other view and all projects stay.
2. With a view active, check search, the project filter shortcut, the palette and a new thread. Add a project and confirm it joined.
3. Connect to a stock server. No picker appears and nothing fails.
4. Upgrade a database without the fork table, one from the early preview and an empty one.

The project tools gain a field, so update `agentContextBudget.json` to the measured size after a sync. Run `apps/server/src/persistence/ForkMigrations.test.ts`, the project store and service tests, the client-runtime project view tests, the sidebar search and command palette browser suites, and the scenarios `project-views` and `project-views-settings`. Retire this patch if upstream gains saved project groups that filter every surface.
