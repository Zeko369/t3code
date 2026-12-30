# Make a side chat standalone

Turn a side chat into a normal thread when a quick question grows into its own work. It is the same conversation, not a copy.

## Rebuild

- Server: an internal `thread.side-chat.promote` command behind its own operate-scoped RPC and a `promoteSideChat` capability. It clears the side-chat flag and the fork source but keeps the parent id, so Lineage still links both ways. Hold the parent's lock so a promotion and a parent deletion never interleave.
- Refuse while the side chat is unused, running, queued, awaiting its fork transfer, archived, deleted or moved to another machine. Repeating a promotion is a no-op.
- Later turns must not import the parent's history again. The side-chat handoff check no longer depends on the live flag.
- A thread deletion reports which threads it deleted. Web uses that list so a chat promoted during the confirmation keeps its draft and worktree.
- Entry points: a button in the side chat pane and the Lineage menu on web and desktop, and the long-press menu of the parent's side-chat row on both mobile clients. Screen readers get the same action.

## Acceptance checks

1. Ask in a side chat, make it standalone, send another message. History, folder and model stay.
2. Archive, then delete the parent. The promoted thread stays. Other side chats go with the parent.
3. The parent's Lineage lists the promoted thread, and the promoted thread links back.
4. Against a server without the capability, no client shows the action.

Run `apps/server/stories/ThreadFork.story.ts`, the web thread action tests, the RPC authorization tests and the client-runtime thread command tests. Retire this patch when upstream can detach a side chat.
