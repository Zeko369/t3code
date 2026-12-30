import type { RexOpenMode } from "@t3tools/contracts/editor";
import type { DesktopSshEnvironmentTarget } from "@t3tools/contracts/ipc";
import { resolveRexApp, rexAppleScriptArgs } from "@t3tools/shared/editor";
import * as HostProcess from "@t3tools/shared/HostProcess";
import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as ChildProcess from "effect/process/ChildProcess";
import * as ChildProcessSpawner from "effect/process/ChildProcessSpawner";

const decodeRexHosts = Schema.decodeEffect(
  Schema.fromJsonString(
    Schema.Struct({
      hosts: Schema.Array(
        Schema.Struct({
          host: Schema.Struct({
            label: Schema.NonEmptyString,
            endpoints: Schema.Array(Schema.String),
          }),
        }),
      ),
    }),
  ),
);

const normalizeHost = (host: string) => host.trim().toLowerCase().replace(/\.$/, "");

const endpointHostname = (endpoint: string) => {
  try {
    return normalizeHost(new URL(endpoint).hostname);
  } catch {
    return "";
  }
};

const resolveHost = Effect.fn("RemoteRex.resolveHost")(
  function* (target: DesktopSshEnvironmentTarget) {
    const app = yield* resolveRexApp(yield* HostProcess.HomeDirectory);
    if (app === null) return null;
    const cli = `${app}/Contents/Helpers/Rex Server.rex/Contents/MacOS/rex`;
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
    const { hosts } = yield* spawner
      .string(
        ChildProcess.make(cli, ["--autostart=false", "hosts", "list", "--json"], {
          stdin: "ignore",
          stderr: "ignore",
        }),
      )
      .pipe(Effect.flatMap(decodeRexHosts));
    const alias = normalizeHost(target.alias.split("@").at(-1) ?? "");
    const names = new Set([alias, normalizeHost(target.hostname)]);
    names.delete("");
    const matches = hosts.filter(
      ({ host }) =>
        normalizeHost(host.label) === alias ||
        host.endpoints.some((endpoint) => names.has(endpointHostname(endpoint))),
    );
    return matches.length === 1 ? (matches[0]?.host.label ?? null) : null;
  },
  Effect.timeout("4 seconds"),
  Effect.orElseSucceed(() => null),
);

export const isRemoteRexAvailable = Effect.fn("RemoteRex.isAvailable")(function* (
  target: DesktopSshEnvironmentTarget,
) {
  return (yield* resolveHost(target)) !== null;
});

export const openRemoteRex = Effect.fn("RemoteRex.open")(
  function* ({
    target,
    folder,
    mode,
  }: {
    target: DesktopSshEnvironmentTarget;
    folder: string;
    mode: RexOpenMode;
  }) {
    if (!folder.startsWith("/") || folder.includes("\0")) return false;
    const host = yield* resolveHost(target);
    if (host === null) return false;
    const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;
    return (
      (yield* spawner.exitCode(
        ChildProcess.make("/usr/bin/osascript", rexAppleScriptArgs(folder, { label: host, mode }), {
          stdin: "ignore",
          stdout: "ignore",
          stderr: "ignore",
        }),
      )) === 0
    );
  },
  Effect.orElseSucceed(() => false),
);
