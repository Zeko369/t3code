# Edit snooze time

Change when a snoozed thread or group wakes without waking it first.

## Rebuild

- Next to every Wake action, offer **Edit snooze time** for snoozed threads, group headings and selections. Cover web, desktop, both mobile clients, the command palette and the existing snooze shortcut. Reuse the snooze presets and the custom picker.
- The custom picker opens on the saved wake time, titled Edit snooze time with a Save button. For a group or selection, prefill only when all snoozed members share one time.
- Editing a group or a mixed selection changes only its snoozed members. Awake members stay awake.
- Undo restores the previous wake time of each thread. Cancel changes nothing.
- On mobile an edited row stays in Snoozed, so skip the dismissal animation used for a first snooze.
- The server already accepts a new time for a snoozed thread. No contract change is needed.

## Acceptance checks

1. Edit one snoozed thread by preset and by custom time. Confirm it stays snoozed and shows the new time. Undo.
2. Edit a group with awake and snoozed members. Only the snoozed ones change. Cancel once and compare times.
3. Change the wake time from another device while the picker is open. A stale edit must not apply silently.

Run the thread list layout, thread actions, snooze and command palette tests in client-runtime, web and both mobile clients. Retire this patch when upstream can edit a wake time in place.
