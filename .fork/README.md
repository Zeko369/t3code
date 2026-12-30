# Fran’s personal fork

An unofficial set of changes to [T3 Code](https://github.com/pingdotgg/t3code), maintained independently of T3 Tools, Inc.

Run the customized version from `fran`. Keep local `main` tracking upstream `origin/main`. The personal GitHub remote is `fork`. Its `fran` branch is the publication target. Fetch upstream directly, even when the personal repository's default branch is behind.

## Everyday use

- Start new customizations from `fran` in a separate worktree. In T3 Code, explicitly choose `fran` as the starting branch. A worktree based on `origin/main` starts with vanilla upstream.
- Ask Codex to “use $finish-fork-feature for feature/my-change” when ready. Each integration is one squash commit with a short spec and a `Fork-Feature` trailer.
- Ask Codex to “use $sync-fork to bring in upstream” for routine merges. Add “and push to my fork” when publication is wanted.
- Use [the runbook](SYNC.md) for a manual sync, conflict recovery, rollback or rebuild.

The [feature directory](features/) is the live inventory. [Earlier changes](HISTORY.md) have separate recovery notes. One file per feature keeps the spec and its implementation together. Find all commits for a feature, including follow-up fixes, with `git log --first-parent fran --grep='^Fork-Feature: project-filter-shortcut$'`. Use `git show` or `git format-patch -1 <commit>` when a patch is needed.

## New machine

In a fresh checkout with GitHub SSH access, run the following. Substitute HTTPS if needed.

```sh
git clone --origin fork --single-branch --branch fran git@github.com:Zeko369/t3code.git
cd t3code
git remote add -t main origin git@github.com:pingdotgg/t3code.git
git fetch --no-tags origin
git branch --track main origin/main
git config remote.pushDefault fork
git config rerere.enabled true
git config merge.conflictStyle zdiff3
vp i
vp run dev --home-dir .t3
```

Use the [development guide](../docs/operations/00_development.md) for prerequisites. The dev state is isolated. Switching the installed app or deploying a build is separate.

The two project skills live in [the skills directory](../.agents/skills/). To make them available in upstream-only worktrees too, copy just their directories into `~/.codex/skills/` after checking for local versions. Refresh those copies if the skill text changes.
