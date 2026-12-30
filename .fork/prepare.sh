#!/usr/bin/env bash
# Only prepare a candidate. Keep the published branch and any active checkout untouched.
set -euo pipefail

die() { echo "$*" >&2; exit 1; }
usage="Usage: .fork/prepare.sh sync | rebuild | feature <local-branch>"
mode=${1:-}
case "$mode" in
  sync|rebuild) [[ $# == 1 ]] || die "$usage" ;;
  feature) [[ $# == 2 ]] || die "$usage" ;;
  *) die "$usage" ;;
esac

root=$(git rev-parse --show-toplevel)
cd "$root"
check_remote() {
  local url
  url=$(git remote get-url "$1")
  case "${url%.git}" in
    "git@github.com:$2"|"https://github.com/$2"|"ssh://git@github.com/$2") ;;
    *) die "Expected $1 to fetch $2 on GitHub. See .fork/README.md." ;;
  esac
}
check_remote origin pingdotgg/t3code
check_remote fork Zeko369/t3code

start=$(git rev-parse --verify refs/heads/fran)
git fetch --no-tags fork refs/heads/fran:refs/remotes/fork/fran
git merge-base --is-ancestor refs/remotes/fork/fran "$start" ||
  die "The published branch has changes missing locally. Reconcile fran first."
git fetch --no-tags origin refs/heads/main:refs/remotes/origin/main
upstream=$(git rev-parse refs/remotes/origin/main)
base=$(git merge-base "$start" "$upstream")
printf 'fran %s\nupstream %s\ncommon base %s\n' "$start" "$upstream" "$base"

parent=$start
if [[ $mode == feature ]]; then
  git check-ref-format "refs/heads/$2" || die "Expected a local branch name."
  source=$(git rev-parse --verify "refs/heads/$2")
  while IFS= read -r -d '' field; do
    case "$field" in
      "worktree "*) checkout=${field#worktree } ;;
      "branch refs/heads/$2")
        changes=$(git -C "$checkout" status --porcelain)
        [[ -z $changes ]] || die "Uncommitted work in $checkout. Review and commit the feature first."
        ;;
    esac
  done < <(git worktree list --porcelain -z)
  git merge-base --is-ancestor "$(git merge-base "$source" "$upstream")" "$start" ||
    die "Sync fran first. The feature includes newer upstream changes."
  if git merge-base --is-ancestor "$source" "$start"; then
    echo "The source commit is already in fran."
    exit 0
  fi
  printf 'feature %s %s\n' "$2" "$source"
  git log --oneline -20 "$start..$source"
else
  if [[ $mode == sync && $base == "$upstream" ]]; then
    echo "Already up to date."
    exit 0
  fi
  git log --oneline --first-parent -12 "$base..$upstream"
  echo "Files changed on both sides:"
  export LC_ALL=C
  comm -12 <(git diff --name-only "$base" "$upstream" | sort) \
           <(git diff --name-only "$base" "$start" | sort)
  echo "Feature commits in replay order:"
  git log --reverse --first-parent --oneline --grep='^Fork-Feature: ' "$base..$start"
  if [[ $mode == rebuild ]]; then parent=$upstream; fi
fi

id="$mode-$(date -u +%Y%m%dT%H%M%SZ)-$$"
candidate="fork/$id"
target="$(dirname "$root")/t3code-$id"
checkpoint="refs/fork/checkpoints/$id"
git update-ref "$checkpoint" "$start" ""
printf 'Checkpoint %s\nCandidate %s\nWorktree %s\n' "$checkpoint" "$candidate" "$target"
git worktree add -b "$candidate" "$target" "$parent"
cd "$target"
case "$mode" in
  sync) git merge --no-ff --no-commit "$upstream" ;;
  feature)
    git merge --squash "$source"
    if git diff --cached --quiet; then die "Empty squash. Check for an earlier integration."; fi
    ;;
  rebuild) echo "Replay the selected features here using the checkpoint's .fork/SYNC.md." ;;
esac
