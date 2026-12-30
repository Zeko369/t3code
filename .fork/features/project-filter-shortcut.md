# Project filter shortcut

Narrow the thread list to a project without leaving the keyboard or opening a different conversation. Keep the existing filter state and environment rules.

## Rebuild

- On web and desktop expose the existing Projects picker as the remappable `sidebar.projectFilter` command, default `mod+alt+p` outside terminal focus. Include the command palette, keybinding settings and desktop forwarding. Reveal a hidden sidebar, focus search, and return focus to the opener on keyboard dismissal. Respect blocking dialogs.
- On both mobile clients support Cmd+Option+P on iPad and Ctrl+Alt+P on Android. Offer a project-only mode in the palette using the same project choices as the home screen. Picking a project updates the list and shows it. Include All projects to clear the filter.
- Use current upstream command registration and picker components. Preserve adjacent bindings, including Arrange threads on the same modifiers plus O. Avoid adding a separate copy of the filter state.

## Acceptance checks

1. With two projects available, open from a hidden sidebar or the command palette. Type part of a name, press Enter, and confirm the filter changes while the open web thread stays put.
2. On web, check Shift+Enter for multi-selection, Escape, repeated invocation, focus restoration, remapping and terminal focus. Verify All projects clears the filter.
3. On both mobile clients switch from normal palette search to project filtering. Verify search resets, selection returns to the list and the normal palette still opens. Test the O shortcut separately.

Run the sidebar search browser suite, keybinding tests and both mobile palette suites. Retire this patch once upstream covers these interactions.
