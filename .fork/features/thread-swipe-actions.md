# Two-way thread swipe actions

Swipe a thread row right as well as left on both mobile clients, with the actions for each direction chosen separately.

## Rebuild

- Upstream already has a configurable left swipe with a full-swipe action and a second button. Extend the same shared preference with an optional pair for the right side. Keep the original top-level fields for the left so existing installs keep their choices.
- Defaults are Settle and Snooze on the left, Read/Unread and Pin on the right. Add a read toggle to the available actions. It shows Mark read or Mark unread by thread state.
- A partial swipe reveals both buttons and rests open. A full swipe runs the first. If the first is unavailable for a thread, a full swipe only reveals the second as a tap target and leaves the row in place.
- Settings, Thread rows shows Swipe left and Swipe right separately, each with its own reset. The second button never duplicates the first.
- A dismissed row leaves toward the edge that was swiped. Screen readers get every action by name.
- The React Native client changes the shared swipeable, which other lists use too. Keep their single-sided and three-button layouts working. Nitro changes its Swift and Kotlin swipe views and needs a Nitro spec regeneration.

## Acceptance checks

1. Half and full swipes in each direction on a read, an unread, a pinned and a never-run thread.
2. Change one direction, restart, confirm the other is unchanged. Reset each on its own.
3. Upgrade from a left-only saved preference. Check environment, archive and voice rows still swipe left only.
4. On Android, check diagonal swipes while the list scrolls.

Run the shared thread list layout tests and both mobile home suites. Native gesture behavior needs a device. Retire this patch when upstream supports configurable right swipes.
