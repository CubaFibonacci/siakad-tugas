export const TOAST_EVENT = "siakad:toast";

export type ToastVariant = "success" | "error" | "info";

export type ToastPayload = {
  message: string;
  variant?: ToastVariant;
};

export function pushToast(payload: ToastPayload): void {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<ToastPayload>(TOAST_EVENT, {
      detail: {
        message: payload.message,
        variant: payload.variant ?? "success",
      },
    }),
  );
}
