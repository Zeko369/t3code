# Open in Rex

Open a thread's workspace folder in the Rex terminal from the same places other editors are offered. macOS only. Rex opens folders, never files.

## Rebuild

- Register Rex in the shared editor list with a folder launch style. Offer it only when `Rex.app` with its scripting definition is installed in `~/Applications` or `/Applications`. Use the app's own icon.
- A per-device setting under General, Terminal chooses a new session (default) or a new tab in the last session.
- Everything that opens a file must skip Rex and fall back to a file editor without replacing a saved Rex preference. The server rejects a target that is not a folder.
- For SSH workspaces the desktop app asks the local Rex CLI for its saved hosts, without autostarting it. Offer Rex only when exactly one host matches the SSH alias or hostname. If the last session is on another host, open a new session on the intended one.
- Pass folders and host labels as separate `osascript` arguments. Never build script text from them.
- Mobile clients have no Open in menu for host editors, so this feature is web and desktop only.

## Acceptance checks

- Local: open a folder whose path has spaces in both modes. Rex is absent from the menu when it is not installed and from every file menu.
- SSH: test a unique, an ambiguous and a missing host. Deny macOS Automation access and confirm an error appears.
- The favorite editor shortcut follows the same rules as the picker.

Run `apps/desktop/src/ipc/methods/window.test.ts`, `apps/web/src/editorPreferences.test.ts`, `apps/web/src/remoteOpen.test.ts` and the server external launcher tests. Launching Rex itself needs a Mac. Retire this patch if upstream gains custom Open in entries that cover SSH host matching.
