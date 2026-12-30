#!/usr/bin/env bash
# Builds the personal fork's iPhone app and installs it beside the App Store one.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"
root="$PWD"
export PATH="$root/node_modules/.bin:$PATH"

# Personal signing values stay out of this public repository. See .fork/features/iphone-build.md.
config="${T3CODE_FORK_IOS_CONFIG:-$HOME/.config/t3code-fork/ios.env}"
if [[ -f "$config" ]]; then
  # shellcheck source=/dev/null
  . "$config"
fi
if [[ -z "${T3CODE_IOS_TEAM_ID:-}" || -z "${T3CODE_IOS_DEVICE:-}" ]]; then
  echo "Set T3CODE_IOS_TEAM_ID and T3CODE_IOS_DEVICE in $config. See .fork/features/iphone-build.md." >&2
  exit 2
fi
export T3CODE_IOS_TEAM_ID
export T3CODE_IOS_BUNDLE_ID="${T3CODE_IOS_BUNDLE_ID:-dev.fran.t3code}"
export T3CODE_IOS_APP_NAME="${T3CODE_IOS_APP_NAME:-T3 Code Fork}"
export T3CODE_IOS_URL_SCHEME="${T3CODE_IOS_URL_SCHEME:-t3code-fork}"
device="$T3CODE_IOS_DEVICE"
# Outside the checkout, so a build from any worktree replaces the same last good one.
builds="${T3CODE_IOS_BUILDS_DIR:-$HOME/Library/Application Support/T3 Code Fork/ios}"
latest="$builds/latest"

usage() {
  echo "Usage: bash scripts/fork-ios.sh build | install | run" >&2
  exit 2
}

setting() { plutil -extract "$2" raw -o - "$1"; }

build() {
  if [[ -n "$(git status --porcelain)" ]]; then
    echo "Commit your changes first, so the build matches a commit." >&2
    exit 1
  fi
  local commit version stage app
  commit="$(git rev-parse HEAD)"
  # iOS shows this as the build number, and it only grows as the fork moves.
  version="$(git show -s --format=%ct HEAD)"
  stage="$(mktemp -d "${TMPDIR:-/tmp}/t3-fork-ios.XXXXXXXX")"
  # shellcheck disable=SC2064
  trap "rm -rf '$stage'" EXIT

  # The nightly icon and name tell this app apart from the App Store one. Expo Updates must stay
  # off, or upstream's update server could replace the fork's code on launch.
  set -a
  # shellcheck source=/dev/null
  . ./.env.example
  set +a
  export APP_VARIANT=preview T3CODE_MOBILE_UPDATES_ENABLED=0
  export EXPO_NO_GIT_STATUS=1 CI=1 LANG=en_US.UTF-8

  (cd apps/mobile && vp exec expo prebuild --clean --platform ios --no-install)
  plutil -replace CFBundleVersion -string "$version" apps/mobile/ios/{T3Code*,ExpoWidgetsTarget}/Info.plist
  (cd apps/mobile/ios && pod install)
  local workspace
  workspace="$(echo apps/mobile/ios/*.xcworkspace)"
  if ! xcodebuild -workspace "$workspace" -scheme "$(basename "$workspace" .xcworkspace)" \
    -configuration Release -destination generic/platform=iOS -derivedDataPath "$stage/derived" \
    -allowProvisioningUpdates CURRENT_PROJECT_VERSION="$version" \
    COMPILER_INDEX_STORE_ENABLE=NO build > "$stage/xcodebuild.log" 2>&1; then
    mkdir -p "$builds"
    mv "$stage/xcodebuild.log" "$builds/failed-build.log"
    grep -E "error:|BUILD FAILED" "$builds/failed-build.log" | head -20 >&2 || true
    echo "Build failed. The last good build is unchanged. Log: $builds/failed-build.log" >&2
    exit 1
  fi

  app="$(echo "$stage"/derived/Build/Products/Release-iphoneos/*.app)"
  verify "$app"
  mkdir -p "$stage/build"
  ditto "$app" "$stage/build/$(basename "$app")"
  printf 'FORK_COMMIT=%s\nBUILD_NUMBER=%s\n' "$commit" "$version" > "$stage/build/BUILD_INFO"

  mkdir -p "$builds"
  rm -rf "$builds/next"
  mv "$stage/build" "$builds/next"
  if [[ -d "$latest" ]]; then
    rm -rf "$builds/previous"
    mv "$latest" "$builds/previous"
  fi
  mv "$builds/next" "$latest"
  echo "Built $(basename "$app") from ${commit:0:12}: $latest"
}

verify() {
  local app="$1" plist="$1/Info.plist"
  codesign --verify --deep --strict "$app"
  [[ "$(setting "$plist" CFBundleIdentifier)" == "$T3CODE_IOS_BUNDLE_ID" ]] || {
    echo "The app has the wrong bundle identifier." >&2
    exit 1
  }
  [[ -s "$app/main.jsbundle" ]] || {
    echo "The app has no JavaScript bundle, so it would need Metro." >&2
    exit 1
  }
  [[ "$(setting "$app/Expo.plist" EXUpdatesEnabled)" == false ]] || {
    echo "Expo Updates is on, so upstream code could replace the fork's." >&2
    exit 1
  }
}

install_app() {
  local app log
  app="$(echo "$latest"/*.app)"
  [[ -d "$app" ]] || {
    echo "No build to install. Run: bash scripts/fork-ios.sh build" >&2
    exit 1
  }
  verify "$app"
  log="$(mktemp "${TMPDIR:-/tmp}/t3-fork-ios-install.XXXXXXXX")"
  if ! xcrun devicectl device install app --timeout 300 --device "$device" "$app" > "$log" 2>&1; then
    cat "$log" >&2
    if grep -qE "12040|locked" "$log"; then
      echo "The iPhone is locked. Unlock it and run: bash scripts/fork-ios.sh install" >&2
      exit 75
    fi
    if grep -qE "not (connected|available|found)|unavailable|timed out" "$log"; then
      echo "The iPhone is not reachable. Try again when it is on this network." >&2
      exit 75
    fi
    exit 1
  fi
  rm -f "$log"
  cp "$latest/BUILD_INFO" "$builds/INSTALLED"
  echo "Installed $(basename "$app") from $(sed -n 's/^FORK_COMMIT=//p' "$latest/BUILD_INFO" | cut -c1-12)."
}

case "${1:-}" in
  build) build ;;
  install) install_app ;;
  run)
    build
    install_app
    ;;
  *) usage ;;
esac
