import type { ReactNode } from "react";
import { AlertCircle, LoaderCircle, RefreshCw } from "lucide-react";
import { Button } from "./Button";

export function LoadingState({ message = "正在加载…" }: { message?: string }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2.5 py-12 text-[14px] text-[var(--lf-muted)]"
    >
      <LoaderCircle size={16} className="animate-spin" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}

export function ErrorState({
  message,
  onRetry,
  action,
}: {
  message: string;
  onRetry?: () => void;
  action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-3 py-12 px-4 text-center rounded-xl border border-[var(--lf-border)] bg-[var(--lf-surface)]"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--lf-error-bg)] text-[var(--lf-error)]">
        <AlertCircle size={18} />
      </div>
      <p className="text-[14px] text-[var(--lf-secondary)] max-w-sm">
        {message}
      </p>
      <div className="flex items-center gap-2">
        {onRetry && (
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <RefreshCw size={13} />
            重试
          </Button>
        )}
        {action}
      </div>
    </div>
  );
}

export function EmptyState({
  message,
  action,
}: {
  message: string;
  action?: ReactNode;
}) {
  return (
    <div
      role="status"
      className="flex flex-col items-center justify-center gap-3 py-12 px-4 text-center text-[14px] text-[var(--lf-muted)]"
    >
      <p>{message}</p>
      {action}
    </div>
  );
}
