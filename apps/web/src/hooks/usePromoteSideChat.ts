import { useAtomValue } from "@effect/atom-react";
import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import { CommandId } from "@t3tools/contracts/baseSchemas";
import type { ScopedThreadRef } from "@t3tools/contracts/environment";
import { useGT, useMessages } from "gt-react";
import { useState } from "react";

import { toastManager } from "../components/ui/toast";
import { randomUUID } from "../lib/utils";
import { serverEnvironment } from "../state/server";
import { threadEnvironment } from "../state/threads";
import { useAtomCommand } from "../state/use-atom-command";

export function usePromoteSideChat({ environmentId, threadId }: ScopedThreadRef) {
  const gt = useGT();
  const m = useMessages();
  const config = useAtomValue(serverEnvironment.configValueAtom(environmentId));
  const permitted = useAtomValue(threadEnvironment.promoteSideChat.permissionAtom(environmentId));
  const run = useAtomCommand(threadEnvironment.promoteSideChat, { reportFailure: false });
  const [pending, setPending] = useState(false);
  const available = permitted && config?.environment.capabilities.promoteSideChat === true;

  const promote = async () => {
    if (!available || pending) return false;
    setPending(true);
    const result = await run({
      environmentId,
      input: { commandId: CommandId.make(randomUUID()), threadId },
    });
    setPending(false);
    if (result._tag === "Success") return true;
    if (!isAtomCommandInterrupted(result)) {
      const description = errorDisplayMessage(squashAtomCommandFailure(result), m);
      toastManager.add({
        type: "error",
        title: gt`Could not make the side chat standalone`,
        ...(description === null ? {} : { description }),
      });
    }
    return false;
  };

  return { available, pending, promote };
}
