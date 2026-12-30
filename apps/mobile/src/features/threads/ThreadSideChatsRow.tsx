import { resolveThreadRequest } from "@t3tools/client-runtime/state/thread-status";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/shell";
import { useAtomValue } from "@effect/atom-react";
import { StackActions, useNavigation } from "@react-navigation/native";
import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import { sideChatCanBePromoted } from "@t3tools/client-runtime/side-thread";
import {
  isAtomCommandInterrupted,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import { CommandId, type EnvironmentId, type ThreadId } from "@t3tools/contracts/baseSchemas";
import { T, useGT, useMessages } from "gt-react-native";
import { Pressable, ScrollView, View } from "react-native";

import { AppText as Text } from "../../components/ui/AppText";
import { SymbolView } from "../../components/ui/AppSymbol";
import { Menu } from "../../components/ui/Menu";
import * as Dialog from "../../components/ui/Dialog";
import { cn } from "../../lib/cn";
import { uuidv4 } from "../../lib/uuid";
import { useEnvironmentServerConfig } from "../../state/entities";
import { threadEnvironment } from "../../state/threads";
import { useAtomCommand } from "../../state/use-atom-command";
import { useThreadListActions } from "../home/useThreadListActions";
import { useOpenLinkedThread } from "./useOpenLinkedThread";

/**
 * The thread's side chats. Each opens as a normal thread, so its approvals and questions can be
 * answered from the phone. A long press opens its actions.
 */
export function ThreadSideChatsRow(props: {
  readonly environmentId: EnvironmentId;
  readonly sideChats: ReadonlyArray<EnvironmentThreadShell>;
  readonly onClose?: () => void;
}) {
  const { environmentId, sideChats } = props;
  const openLinkedThread = useOpenLinkedThread();
  const { confirmDeleteThread } = useThreadListActions();
  const navigation = useNavigation();
  const config = useEnvironmentServerConfig(environmentId);
  const permitted = useAtomValue(threadEnvironment.promoteSideChat.permissionAtom(environmentId));
  const showPromotion = permitted && config?.environment.capabilities.promoteSideChat === true;
  const promote = useAtomCommand(threadEnvironment.promoteSideChat, { reportFailure: false });
  const gt = useGT();
  const m = useMessages();
  const promoteLabel = gt`Make standalone`;
  const promoteSideChat = async (threadId: ThreadId) => {
    const result = await promote({
      environmentId,
      input: { commandId: CommandId.make(uuidv4()), threadId },
    });
    if (result._tag === "Success") {
      navigation.dispatch(StackActions.push("Thread", { environmentId, threadId }));
    } else if (!isAtomCommandInterrupted(result)) {
      Dialog.alert(
        gt`Could not make the side chat standalone`,
        errorDisplayMessage(squashAtomCommandFailure(result), m) ?? undefined,
      );
    }
  };
  if (sideChats.length === 0) return null;
  return (
    <View
      className={cn(
        "flex-row items-center gap-2 bg-thread-canvas",
        props.onClose ? "pl-1" : "py-2 pl-4",
      )}
    >
      {props.onClose ? (
        <Pressable
          accessibilityLabel={gt`Close`}
          accessibilityRole="button"
          className="size-10 items-center justify-center active:opacity-70"
          onPress={props.onClose}
        >
          <SymbolView name="xmark" size={12} tintColorClassName="accent-foreground-muted" />
        </Pressable>
      ) : null}
      <SymbolView
        name="bubble.left.and.bubble.right"
        size={12}
        tintColorClassName="accent-foreground-muted"
      />
      <Text className="text-xs text-foreground-muted">
        <T>Side chats</T>
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
        <View className="flex-row gap-1 pr-4">
          {sideChats.map((sideChat) => {
            const canPromote = showPromotion && sideChatCanBePromoted(sideChat.source);
            const needs = resolveThreadRequest(sideChat);
            return (
              <Menu
                key={sideChat.id}
                shouldOpenOnLongPress
                title={sideChat.title}
                actions={[
                  ...(showPromotion
                    ? [
                        {
                          id: "promote",
                          title: promoteLabel,
                          image: "arrow.up.right",
                          attributes: { disabled: !canPromote },
                        },
                      ]
                    : []),
                  {
                    id: "delete",
                    title: gt`Delete side chat`,
                    image: "trash",
                    attributes: { destructive: true },
                  },
                ]}
                onPressAction={({ nativeEvent }) => {
                  if (nativeEvent.event === "delete") confirmDeleteThread(sideChat);
                  if (nativeEvent.event === "promote" && canPromote)
                    void promoteSideChat(sideChat.id);
                }}
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    needs === null
                      ? gt`Open side chat ${{ title: sideChat.title }}`
                      : needs === "approval"
                        ? gt`Open side chat ${{ title: sideChat.title }}, needs approval`
                        : gt`Open side chat ${{ title: sideChat.title }}, needs input`
                  }
                  className="max-w-48 flex-row items-center gap-1.5 rounded-full bg-subtle px-2.5 py-1"
                  accessibilityActions={[
                    ...(canPromote ? [{ name: "promote", label: promoteLabel }] : []),
                    { name: "delete", label: gt`Delete side chat` },
                  ]}
                  onAccessibilityAction={(event) => {
                    if (event.nativeEvent.actionName === "delete") confirmDeleteThread(sideChat);
                    if (event.nativeEvent.actionName === "promote" && canPromote)
                      void promoteSideChat(sideChat.id);
                  }}
                  onPress={() => {
                    props.onClose?.();
                    openLinkedThread({
                      environmentId: sideChat.environmentId,
                      threadId: sideChat.id,
                    });
                  }}
                >
                  {needs === null ? null : (
                    <View
                      className={cn(
                        "h-1.5 w-1.5 shrink-0 rounded-full",
                        needs === "approval"
                          ? "bg-warning-foreground"
                          : "bg-adaptive-indigo-600-300",
                      )}
                    />
                  )}
                  <Text className="shrink text-xs text-foreground" numberOfLines={1}>
                    {sideChat.title}
                  </Text>
                </Pressable>
              </Menu>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}
