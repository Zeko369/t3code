# Maintaining fran

Run from the root of a checkout with the [fork remotes](README.md). Check `git worktree list`, `git status -sb` and the fetch and push URLs first. Keep other worktrees, the running app and user data untouched. All feature content on GitHub is public.

## Prepare a candidate

Choose one command. In an upstream-only checkout, use `git show fran:.fork/prepare.sh | bash -s -- sync` or substitute the other arguments.

```sh
.fork/prepare.sh sync
.fork/prepare.sh feature feature/my-change
.fork/prepare.sh rebuild
```

The helper fetches the two heads, checks local history, prints pinned revisions and makes a sibling worktree. Each candidate gets a local checkpoint under `refs/fork/checkpoints/`. A sync with no new upstream commits exits without a worktree. A conflict leaves the candidate in place. Continue there, using the printed checkpoint and upstream SHA as `$checkpoint` and `$upstream` below.

- **Sync** stages a two-parent merge. Compare the incoming change with the old feature specs, especially if both sides changed the same files. Inspect `git status`, `git diff --cc` and `git rerere diff`. Adapt to upstream’s APIs, review reused resolutions, and regenerate generated files using the owning app. Stage exact paths and commit with `git commit -m "chore(fork): sync upstream main"`. Check that the first parent is the checkpoint and the second is the pinned upstream.
- **Feature** stages the committed branch as a squash. Review `git diff --cached --stat` for unexpected work. Write `.fork/features/<slug>.md` with the goal, supported surfaces, rebuild guidance, acceptance checks and retirement criteria. Include the spec, tests and implementation in one commit with `git commit -m "feat(scope): describe the change" -m "Fork-Feature: <slug>"`. The source branch remains available.
- **Rebuild** starts at the pinned upstream revision. Use the procedure below when the cost of porting exceeds that of replacing a feature.

In a fresh worktree, follow the setup instructions in AGENTS.md before running the commit hook or tests. A squash has no merge parent. To abandon a failed squash, inspect and discard only its disposable candidate after preserving any edits worth keeping. For a regular merge, `git merge --abort` works before committing.

## Rebuild selectively

Read `git ls-tree -r --name-only "$checkpoint" -- .fork/features` and the printed feature commits in order. Recover the maintenance files in their own commit with `git restore --source="$checkpoint" --staged --worktree -- .fork/README.md .fork/SYNC.md .fork/HISTORY.md .fork/prepare.sh .agents/skills/sync-fork .agents/skills/finish-fork-feature`. Review the paths in case upstream now supplies them.

For each feature, read its latest spec with `git show "$checkpoint:.fork/features/<slug>.md"`. Include later fixes with the same trailer and inspect prior sync resolutions. Use the old implementation as a reference. Replay a compatible commit with `git cherry-pick <sha>`, adapt a small conflict, or implement the spec afresh if the subsystem changed. Test for upstream equivalents before dropping a feature and record the reason. Keep the spec only for features still carried.

Compare the new delta with the old one and verify every retained feature. Keep the old branch intact. To connect the histories without rewriting the published branch, run the following **from the tested rebuild candidate only**. This records the checkpoint as a second parent while keeping exactly the rebuilt tree. Its first parent carries the new replay order.

```sh
rebuilt=$(git rev-parse HEAD)
git merge --no-ff -s ours "$checkpoint" -m "chore(fork): retain history before the verified rebuild"
git diff --exit-code "$rebuilt" HEAD
git merge-base --is-ancestor "$checkpoint" HEAD
```

## Verify and promote

1. Inspect `git diff --check "$checkpoint" HEAD`, the full delta from the checkpoint and `git diff "$upstream" HEAD` for a sync. Account for each retained feature even if Git merged cleanly. Check that the worktree is clean.
2. Run focused `vp test run <files>`, `vp run check <paths>`, the relevant acceptance checks and `vp run check:changed "$upstream" --concurrency 1` before publication. Report failures and untested platforms separately. A clean merge alone proves no behavior.
3. Report the exact candidate SHA, upstream SHA, features kept, adapted or retired, verification and outstanding risks. For preview requests stop here.
4. For a verified sync or feature, confirm `git rev-parse refs/heads/fran` still equals the checkpoint. In a clean checkout of `fran`, run `git merge --ff-only <candidate-sha>`. If no checkout owns it, use a temporary worktree for that step. If another task advanced it, integrate and retest against the new head.
5. For authorized publication, verify `git remote get-url --push --all fork` lists only Zeko369/t3code. Push `git push fork refs/heads/fran:refs/heads/fran` and verify the SHA with `git ls-remote fork refs/heads/fran`. Local main can fast-forward separately in its own clean checkout. Never push to upstream.
6. Remove only the clean candidate worktree created here with `git worktree remove <path>`. Delete its merged branch from the fran checkout with `git branch -d <candidate>`. Keep the checkpoint through validation.

For rollback, recover a known-good checkout with `git worktree add --detach <new-path> "$checkpoint"`. To undo a published change use a reviewed revert on a fresh branch, with `git revert -m 1 <merge-sha>` for a sync or `git revert <feature-sha>` for a feature. Reverting a merge preserves ancestry. Before retrying that sync, account for the revert explicitly or the original upstream changes will stay absent.
