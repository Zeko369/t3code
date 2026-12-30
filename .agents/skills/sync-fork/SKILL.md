---
name: sync-fork
description: Update Fran's personal T3 Code fork (Zeko369/t3code, branch fran) from pingdotgg/t3code, including a selective rebuild or a conflict preview. Use only for this fork.
---

# Sync the personal fork

Read `git show fran:.fork/SYNC.md` and inspect `git worktree list`. The current checkout can be a clean upstream checkout or an unrelated feature. Use the version of the helper on the local `fran` branch from the repository root.

```sh
git show fran:.fork/prepare.sh | bash -s -- sync
```

For a requested rebuild, substitute `rebuild`. A nonzero exit can mean a real conflict. Inspect the printed worktree and its unmerged index before retrying. Keep the original checkout untouched.

1. Report the two pinned revisions, affected features and any equivalent upstream behavior. Match overlapping files against `Fork-Feature` commits. Read each affected spec from the checkpoint even when the merge is clean.
2. Resolve in the candidate. Keep upstream improvements, review automatic resolutions, regenerate derived files and exercise the feature contracts. Prefer a small adaptation. Use the rebuild procedure for replaced subsystems. Never silently discard a customization.
3. Follow the runbook for verification, promotion, cleanup and rollback. For a preview leave the original branch unchanged. For a sync report the candidate and checks before advancing locally. Push only when requested, only to the verified personal fork. Distinguish local checks, publication and deployment.
