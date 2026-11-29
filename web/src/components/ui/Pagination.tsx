import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./Button";

export function Pagination({
  page,
  hasPrevious,
  hasNext,
  loading,
  label = "分页导航",
  onPrevious,
  onNext,
}: {
  page: number;
  hasPrevious: boolean;
  hasNext: boolean;
  loading?: boolean;
  label?: string;
  onPrevious: () => void;
  onNext: () => void;
}) {
  if (!hasPrevious && !hasNext) return null;

  return (
    <nav
      aria-label={label}
      className="flex items-center justify-between gap-3 pt-4 mt-4 border-t border-[var(--lf-border)]"
    >
      <Button
        variant="secondary"
        size="sm"
        disabled={!hasPrevious || loading}
        onClick={onPrevious}
      >
        <ChevronLeft size={14} />
        上一页
      </Button>
      <span className="text-[12.5px] text-[var(--lf-muted)] tabular-nums">
        第 {page} 页{loading ? " …" : ""}
      </span>
      <Button
        variant="secondary"
        size="sm"
        disabled={!hasNext || loading}
        onClick={onNext}
      >
        下一页
        <ChevronRight size={14} />
      </Button>
    </nav>
  );
}
