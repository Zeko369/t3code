import { create } from "zustand";

export type SnoozeChoice = { readonly snoozedUntil: string };
type Request = {
  readonly snoozedUntil: string | null;
  readonly resolve: (choice: SnoozeChoice | null) => void;
};

export const useCustomSnoozeRequest = create<{ request: Request | null }>(() => ({
  request: null,
}));

export function requestCustomSnooze(
  snoozedUntil: string | null = null,
): Promise<SnoozeChoice | null> {
  useCustomSnoozeRequest.getState().request?.resolve(null);
  return new Promise((resolve) =>
    useCustomSnoozeRequest.setState({ request: { snoozedUntil, resolve } }),
  );
}

export function finishCustomSnooze(choice: SnoozeChoice | null) {
  const request = useCustomSnoozeRequest.getState().request;
  useCustomSnoozeRequest.setState({ request: null });
  request?.resolve(choice);
}
