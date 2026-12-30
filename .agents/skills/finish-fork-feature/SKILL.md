---
name: finish-fork-feature
description: Finish a personal T3 Code feature as one documented squash commit on Zeko369/t3code's fran branch. Use when integrating a fork customization, not for an upstream contribution.
---

# Finish one fork feature

Read `git show fran:.fork/SYNC.md`. Identify the intended source worktree and branch with `git worktree list`. Inspect its staged, unstaged, untracked and committed changes. If work is uncommitted, first commit the intended paths on the feature branch when authorized. Preserve unrelated work. If needed, use a separate clean branch for just the feature.

From the repository root, replace the example branch with the local source branch.

```sh
git show fran:.fork/prepare.sh | bash -s -- feature feature/my-change
```

1. In the printed worktree inspect the **entire** squash against the checkpoint, including any inherited changes. Stop on an empty diff. Resolve conflicts there and exclude unrelated changes. If the feature depends on newer upstream code, sync the fork first.
2. Add or update `.fork/features/<slug>.md` using an existing spec as a guide. Include intent, per-client behavior, exit paths, acceptance checks, relevant test commands and when upstream can replace it. Keep the text usable as a standalone rebuild prompt. Exclude private context.
3. Exercise the integrated change and run the checks in the runbook. Stage the implementation, tests and spec together. Use a conventional title and a separate `Fork-Feature: <slug>` trailer. Keep later fixes traceable with the same trailer.
4. Verify the commit against the checkpoint, then follow the runbook for promotion. Preserve the source branch. Push only when requested, only to the verified personal fork. Report the commit, spec, tests and any unverified surfaces.
