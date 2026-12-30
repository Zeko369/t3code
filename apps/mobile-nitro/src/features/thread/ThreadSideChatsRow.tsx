import { resolveThreadRequest } from "@t3tools/client-runtime/state/thread-status";
import type { EnvironmentThreadShell } from "@t3tools/client-runtime/state/models";
import { useAtomValue } from "@effect/atom-react";
import { errorDisplayMessage } from "@t3tools/client-runtime/errors";
import { sideChatCanBePromoted } from "@t3tools/client-runtime/side-thread";
import {
  isAtomCommandInterrupted,
  runAtomCommand,
  squashAtomCommandFailure,
} from "@t3tools/client-runtime/state/runtime";
import { CommandId, type EnvironmentId, type ThreadId } from "@t3tools/contracts/baseSchemas";
import { msg } from "gt-i18n";
import { type StackNavigationProp, useNavigation } from "nitro-ui-navigation";
import { ScrollView, ScrollViewContent, Text, View } from "nitro-ui-renderer";

import { useMessages } from "../../i18n/messages.ts";
import { randomUUID } from "../../platform/native.ts";
import type { DetailRoutes } from "../../routes.ts";
import { appAtomRegistry } from "../../state/registry.ts";
import { serverEnvironment } from "../../state/server.ts";
import { threadEnvironment } from "../../state/threads.ts";
import { ContextMenu } from "../../ui/ContextMenu.tsx";
import { Icon } from "../../ui/Icon.tsx";
import { Pressable } from "../../ui/Pressable.tsx";
import { useTheme } from "../../ui/theme.ts";
import { alert } from "../../ui/uikit.ts";
import { confirmDeleteThread } from "../home/threadListActions.ts";
import { useThreadInspectorPreviewOpener } from "./threadInspectorContext.ts";

/**
 * apps/mobile's ThreadSideChatsRow: the parent thread's side chats. Each opens as a normal thread
 * so its approvals and questions can be answered. A long press opens its actions.
 */
export function ThreadSideChatsRow(props: {
  readonly environmentId: EnvironmentId;
  readonly sideChats: ReadonlyArray<EnvironmentThreadShell>;
  readonly onClose: (() => void) | null;
}) {
  const theme = useTheme();
  const m = useMessages();
  const navigation = useNavigation<StackNavigationProp<DetailRoutes>>();
  const openInspectorPreview = useThreadInspectorPreviewOpener();
  const { environmentId, sideChats } = props;
  const config = useAtomValue(serverEnvironment.configValueAtom(environmentId));
  const permitted = useAtomValue(threadEnvironment.promoteSideChat.permissionAtom(environmentId));
  const showPromotion = permitted && config?.environment.capabilities.promoteSideChat === true;
  const promoteSideChat = async (threadId: ThreadId, title: string) => {
    const result = await runAtomCommand(
      appAtomRegistry,
      threadEnvironment.promoteSideChat,
      {
        environmentId,
        input: { commandId: CommandId.make(randomUUID()), threadId },
      },
      { reportFailure: false },
    );
    if (result._tag === "Success") {
      navigation.push("Thread", { environmentId, threadId, title, subtitle: "" });
    } else if (!isAtomCommandInterrupted(result)) {
      alert(
        m(msg("Could not make the side chat standalone")),
        errorDisplayMessage(squashAtomCommandFailure(result), m) ?? "",
      );
    }
  };
  if (sideChats.length === 0) return null;

  return (
    <View
      layout={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        paddingTop: 4,
        paddingBottom: 4,
        paddingLeft: 4,
      }}
    >
      <Icon name="bubble.left.and.bubble.right" size={12} color={theme.muted} />
      <Text fontSize={12} color={theme.muted}>
        {m(msg("Side chats"))}
      </Text>
      <ScrollView
        showsHorizontalScrollIndicator={false}
        contentInsetAdjustmentBehavior="never"
        layout={{ flex: 1, flexDirection: "row", height: 28 }}
      >
        <ScrollViewContent
          layout={{
            flexDirection: "row",
            alignItems: "center",
            gap: 6,
            paddingRight: 12,
          }}
        >
          {sideChats.map((sideChat) => {
            const canPromote = showPromotion && sideChatCanBePromoted(sideChat.source);
            const needs = resolveThreadRequest(sideChat);
            return (
              <ContextMenu
                key={sideChat.id}
                items={[
                  ...(showPromotion
                    ? [
                        {
                          id: "promote",
                          title: m(msg("Make standalone")),
                          systemImage: "arrow.up.right",
                          disabled: !canPromote,
                        },
                      ]
                    : []),
                  {
                    id: "delete",
                    title: m(msg("Delete side chat")),
                    systemImage: "trash",
                    destructive: true,
                  },
                ]}
                onSelect={(id) => {
                  if (id === "delete") void confirmDeleteThread(sideChat);
                  if (id === "promote" && canPromote)
                    void promoteSideChat(sideChat.id, sideChat.title);
                }}
              >
                <Pressable
                  onPress={() => {
                    props.onClose?.();
                    if (openInspectorPreview !== null) {
                      openInspectorPreview({
                        type: "thread",
                        environmentId: sideChat.environmentId,
                        threadId: sideChat.id,
                        title: sideChat.title,
                      });
                      return;
                    }
                    navigation.push("Thread", {
                      environmentId: sideChat.environmentId,
                      threadId: sideChat.id,
                      title: sideChat.title,
                      subtitle: "",
                    });
                  }}
                  layout={{
                    maxWidth: 192,
                    height: 26,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 6,
                    paddingLeft: 10,
                    paddingRight: 10,
                  }}
                  style={{ background: theme.subtle, cornerRadius: 13 }}
                >
                  {needs === null ? null : (
                    <View
                      layout={{ width: 6, height: 6 }}
                      style={{
                        background: needs === "approval" ? theme.warningForeground : theme.input,
                        cornerRadius: 3,
                      }}
                    />
                  )}
                  <Text
                    fontSize={12}
                    color={theme.foreground}
                    numberOfLines={1}
                    iosRenderer="label"
                    layout={{ flexShrink: 1 }}
                  >
                    {sideChat.title}
                  </Text>
                </Pressable>
              </ContextMenu>
            );
          })}
        </ScrollViewContent>
      </ScrollView>
      {props.onClose ? (
        <Pressable
          onPress={props.onClose}
          accessibilityTitle={m(msg("Close"))}
          layout={{ width: 32, height: 32, justifyContent: "center", alignItems: "center" }}
        >
          <Icon name="xmark" size={11} color={theme.secondary} />
        </Pressable>
      ) : null}
    </View>
  );
}
