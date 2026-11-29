import { useEffect, useId, useLayoutEffect, useRef } from "react";
import * as m from "motion/react-m";
import { useReadingPosition, type SectionLink } from "../../hooks/useReadingPosition";
import { cn } from "../../lib/utils";

function revealCurrentLink(list: HTMLDivElement) {
  if (!list.clientHeight || list.scrollHeight <= list.clientHeight) return;
  const link = list.querySelector<HTMLElement>('[aria-current="location"]');
  if (!link) {
    list.scrollTo({ top: 0 });
    return;
  }

  const bounds = list.getBoundingClientRect();
  const current = link.getBoundingClientRect();
  if (current.bottom > bounds.bottom) {
    list.scrollBy({ top: current.bottom - bounds.bottom });
  } else if (current.top < bounds.top) {
    list.scrollBy({ top: current.top - bounds.top });
  } else {
    // A newly active, visible link supersedes any scroll still in progress.
    list.scrollTo({ top: list.scrollTop, behavior: "instant" });
  }
}

export function TableOfContents({
  links,
  onNavigate,
}: {
  links: readonly SectionLink[];
  onNavigate?: () => void;
}) {
  const { active: activeId, percent, progressRef } = useReadingPosition(links);
  const indicatorId = useId();
  const listRef = useRef<HTMLDivElement>(null);
  const hasLinks = links.length > 0;

  useLayoutEffect(() => {
    if (listRef.current) revealCurrentLink(listRef.current);
  }, [activeId, links]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const observer = new ResizeObserver(() => revealCurrentLink(list));
    observer.observe(list);
    return () => observer.disconnect();
  }, [hasLinks]);
  return (
    <nav aria-label="本课目录" className="flex max-h-[inherit] flex-col gap-4">
      <div className="text-[11.5px] xl:text-[12px] xl:leading-5 font-semibold uppercase tracking-wider text-[var(--lf-muted)]">
        本课目录
      </div>

      {hasLinks && (
        <div ref={listRef} className="min-h-0 overflow-y-auto motion-safe:scroll-smooth">
          <ol className="relative space-y-0.5 border-l border-[var(--lf-border)]">
            {links.map((link) => {
              const isActive = activeId === link.id;
              return (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    aria-current={isActive ? "location" : undefined}
                    onClick={onNavigate}
                    className={cn(
                      "relative block -ml-px border-l-2 border-transparent py-1.5 pl-3.5 pr-2 text-[13px] leading-snug transition-colors",
                      isActive
                        ? "text-[var(--lf-navigation-accent)] font-medium"
                        : "border-transparent text-[var(--lf-muted)] hover:text-[var(--lf-text)] hover:border-[var(--lf-border-strong)]",
                    )}
                  >
                    {isActive && <m.span layoutId={indicatorId} aria-hidden="true" className="absolute inset-y-0 -left-0.5 w-0.5 bg-[var(--lf-navigation-accent)]" />}
                    {link.label}
                  </a>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      <div className="pt-3 border-t border-[var(--lf-border)] space-y-2">
        <div className="flex items-center justify-between text-[12px] text-[var(--lf-muted)]">
          <span>阅读进度</span>
          <span className="font-mono font-semibold text-[var(--lf-text)] tabular-nums">
            {percent}%
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--lf-border)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--lf-navigation-accent)] origin-left motion-safe:transition-transform motion-safe:duration-75 motion-safe:ease-out"
            style={{ transform: "scaleX(0)" }}
            ref={progressRef}
          />
        </div>
      </div>
    </nav>
  );
}
