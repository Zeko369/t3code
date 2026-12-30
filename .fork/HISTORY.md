# Earlier personal changes

These are reference implementations from the public fork. The active customizations on `fran` live in [features](features/). For a port, start on current `fran`, inspect the linked source and tests, then finish the feature with its own spec and commit. Avoid replaying an entire historical branch.

## Open in Rex

[Original implementation](https://github.com/Zeko369/t3code/commit/1ab1578dc67a28c95ab469c4deddb5dc7f577b8b) and [icon update](https://github.com/Zeko369/t3code/commit/0d5947aba0f3cfd0b7614a84f706b71bbf4d2a47) on `t3/add-open-in-rex-editor-option`.

Integrate Rex with the current macOS Open in menu and editor preferences. Support local folders and SSH workspaces. Let the user choose a new session by default or a tab in the last compatible session. For a remote folder, require one matching saved Rex host by alias or hostname. If another host is active, open a fresh session on the intended host. Keep paths and host labels as separate arguments. Respect existing desktop permissions.

Verify menu availability with Rex missing, ambiguous and unique hosts, paths with spaces, a mismatched active host, denied macOS Automation access and normal local and SSH launches. Check the current editor contracts, remote picker, IPC and translations together.

## Preserve list numbers in user messages

[Original implementation and examples](https://github.com/Zeko369/t3code/commit/4be235789e1ffe69d577d537fa0b3b33fddf3241) on `t3/preserve-composer-list-numbers`.

Keep the author's exact ordered-list markers when displaying and copying their messages. Preserve gaps, repeats, nesting, padding and punctuation. Use the current Markdown renderer and shared clipboard serializer. Keep normal assistant numbering and code examples unchanged.

Test a user list numbered `1.`, `3.`, `6.` and another using `003)`. Compare the displayed markers and pasted plain text. Include nested, quoted, task and escaped lists and Windows line endings.

## Sort threads by last activity

[Squashed change](https://github.com/Zeko369/t3code/commit/7ba28d34f8ac2483656935fc3360c47001abf0f4) on `zeko/main`. The branch `t3code/sort-sidebar-conversations-by-activity` has the same tree. Carry it only once.

Offer an optional Last activity sort for the active thread list. Preserve the current stable or manual ordering when disabled. In activity mode use the latest valid user message or turn request, start or completion time, falling back to creation time with a deterministic tie break. Keep explicit pin order and Settled behavior. Use shared ordering logic and current preference controls on web, desktop and both mobile clients.

Verify that agent completion and a new user message can move an older active thread to the top, blank or malformed timestamps keep deterministic order, and switching back restores manual order. Exercise grouping, Working, keyboard jumps and persistence.

## Settled project icons

[Personal change](https://github.com/Zeko369/t3code/commit/e1f08bb535573bedd00deb43728f46c098b17f56) on `t3/group-thread-icon-state` landed [upstream](https://github.com/pingdotgg/t3code/commit/190e501089e9747f4c0690a62a180394c4f7eaf5) with the same stable patch ID. No fork patch is needed. Settled group icons dim and lose color until hover or keyboard focus. Active rows keep their normal styling.
