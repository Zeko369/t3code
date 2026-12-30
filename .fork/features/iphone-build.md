# iPhone build

Build the mobile app from this fork and install it beside the App Store one.

## Rebuild

- `T3CODE_IOS_TEAM_ID`, `T3CODE_IOS_BUNDLE_ID`, `T3CODE_IOS_APP_NAME` and `T3CODE_IOS_URL_SCHEME` switch [the app config](../../apps/mobile/app.config.ts) to another paid Apple team. Setting only some of them fails. With none set, the config must match upstream apart from `extra.iosTeamOverrideBuild: false`.
- These builds keep the widgets and share extension. They leave out push, associated domains, native Sign in with Apple and relay crash reports, which only work for T3's team. Live Activities stay off because only pushes update them.
- [scripts/fork-ios.sh](../../scripts/fork-ios.sh) has `build`, `install` and `run`. It builds a committed checkout, keeps the last good build when a new one fails, and turns Expo Updates off so upstream's update server cannot replace the fork's code.
- `install` exits with 75 when the phone is locked or away. The build is kept, so run `install` again later.
- Personal signing values never go in this public repository.

## Setup on a Mac

Expo needs Xcode 26.4 or later. Xcode 27 does not run on Intel Macs. The features that need the iOS 27.1 SDK are compiled out on older versions. Sign in to the Apple team in Xcode, and pair the iPhone with this Mac once over USB. Then create `~/.config/t3code-fork/ios.env`:

```sh
T3CODE_IOS_TEAM_ID=<team ID>
T3CODE_IOS_DEVICE=<identifier from xcrun devicectl list devices>
```

Run `bash scripts/fork-ios.sh run`.

## Acceptance checks

1. Without the variables, the resolved Expo config matches upstream apart from that flag.
2. With all four, the bundle ID, team, name and scheme change and associated domains are gone.
3. The installed app opens without Metro, sits beside the App Store app and pairs over Tailscale.

Retire this when upstream supports building with another paid team.
