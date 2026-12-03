"use client";

import { createContext, useContext, useState, useCallback, useEffect, useRef } from "react";
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from "lucide-react";
import { cn, generateId } from "../../utils";
import { Toast, ToastType } from "../../types";

interface ToastContextValue {
  showToast: (
    type: ToastType,
    title: string,
    message?: string,
    duration?: number,
  ) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToastContext() {
  const ctx = useContext(ToastContext);
  if (!ctx)
    throw new Error("useToastContext must be used within ToastProvider");
  return ctx;
}

const toastIcons: Record<ToastType, React.ElementType> = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const toastStyles: Record<ToastType, string> = {
  success: "border-l-emerald-500 bg-surface",
  error: "border-l-red-500 bg-surface",
  warning: "border-l-yellow-500 bg-surface",
  info: "border-l-blue-500 bg-surface",
};

const iconStyles: Record<ToastType, string> = {
  success: "text-emerald-500",
  error: "text-red-500",
  warning: "text-yellow-500",
  info: "text-blue-500",
};

function ToastItem({
  toast,
  onRemove,
}: {
  toast: Toast;
  onRemove: () => void;
}) {
  const Icon = toastIcons[toast.type];

  return (
    <div
      className={cn(
        "flex items-start gap-3 p-4 rounded-xl border border-slate-100 border-l-4 shadow-card min-w-[280px] max-w-sm toast-enter",
        toastStyles[toast.type],
      )}>
      <Icon
        className={cn("w-5 h-5 shrink-0 mt-0.5", iconStyles[toast.type])}
      />
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-sm text-slate-900">{toast.title}</p>
        {toast.message && (
          <p className="text-xs text-slate-500 mt-0.5">{toast.message}</p>
        )}
      </div>
      <button
        onClick={onRemove}
        className="shrink-0 text-slate-400 hover:text-slate-600 transition-colors">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const layerRef = useRef<HTMLDivElement>(null);

  // <dialog> modal tampil di lapisan paling atas browser, jadi toast ikut ke lapisan itu
  // (popover manual) supaya tidak tertutup dialog. Dibuka ulang tiap ada perubahan agar
  // selalu berada di atas dialog yang baru dibuka.
  useEffect(() => {
    const el = layerRef.current;
    if (!el || typeof el.showPopover !== "function") return;
    try {
      const isOpen = el.matches(":popover-open");
      if (toasts.length === 0) {
        if (isOpen) el.hidePopover();
        return;
      }
      if (isOpen) el.hidePopover();
      el.showPopover();
    } catch {
      // Browser lama: toast tetap tampil sebagai elemen fixed biasa.
    }
  }, [toasts]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (type: ToastType, title: string, message?: string, duration = 4000) => {
      const id = generateId();
      setToasts((prev) => [...prev, { id, type, title, message, duration }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast],
  );

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      {/* Toast Container */}
      <div
        ref={layerRef}
        popover="manual"
        aria-live="polite"
        className="pointer-events-none fixed inset-auto bottom-4 right-4 z-50 m-0 flex h-auto w-auto max-w-[calc(100vw-2rem)] flex-col gap-2 overflow-visible border-0 bg-transparent p-0">
        {toasts.map((toast) => (
          <div key={toast.id} className="pointer-events-auto">
            <ToastItem toast={toast} onRemove={() => removeToast(toast.id)} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
