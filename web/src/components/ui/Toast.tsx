"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

export type ToastVariant = "success" | "error" | "warning" | "info";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  action?: ToastAction;
  durationMs?: number;
}

interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
  action?: ToastAction;
}

interface ToastContextValue {
  success: (message: string, opts?: ToastOptions) => void;
  error: (message: string, opts?: ToastOptions) => void;
  warning: (message: string, opts?: ToastOptions) => void;
  info: (message: string, opts?: ToastOptions) => void;
  dismiss: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (variant: ToastVariant, message: string, opts?: ToastOptions) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, variant, message, action: opts?.action }]);
      const duration = opts?.durationMs ?? 5000;
      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
      }
    },
    []
  );

  const value: ToastContextValue = {
    success: (m, o) => push("success", m, o),
    error: (m, o) => push("error", m, o),
    warning: (m, o) => push("warning", m, o),
    info: (m, o) => push("info", m, o),
    dismiss,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Toaster toasts={toasts} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function Toaster({
  toasts = [],
  onDismiss,
}: {
  toasts?: ToastItem[];
  onDismiss?: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none"
    >
      {toasts.map((t) => {
        const Icon =
          t.variant === "success"
            ? CheckCircle2
            : t.variant === "error"
              ? AlertCircle
              : t.variant === "warning"
                ? AlertTriangle
                : Info;
        const palette =
          t.variant === "success"
            ? "bg-emerald-50 border-emerald-200 text-emerald-900"
            : t.variant === "error"
              ? "bg-rose-50 border-rose-200 text-rose-900"
              : t.variant === "warning"
                ? "bg-amber-50 border-amber-200 text-amber-900"
                : "bg-white border-zinc-200 text-zinc-900";

        return (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto rounded-2xl border px-4 py-3 shadow-lg flex items-start gap-2.5 text-xs ${palette}`}
          >
            <Icon className="w-4 h-4 shrink-0 mt-0.5" />
            <div className="flex-1 space-y-1">
              <p className="font-medium leading-snug">{t.message}</p>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    t.action?.onClick();
                    onDismiss?.(t.id);
                  }}
                  className="font-semibold underline underline-offset-2 cursor-pointer"
                >
                  {t.action.label}
                </button>
              )}
            </div>
            {onDismiss && (
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => onDismiss(t.id)}
                className="opacity-60 hover:opacity-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      success: () => {},
      error: () => {},
      warning: () => {},
      info: () => {},
      dismiss: () => {},
    };
  }
  return ctx;
}
