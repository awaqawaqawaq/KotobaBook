import "../../components/ui/collapsible.css";
import { useMemo, useState } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { Check, ChevronDown, Search } from "lucide-react";
import type { CourseOutline, LessonSummary } from "../../curriculum/protocol";
import { TextInput } from "../../components/ui/Input";
import { formatLessonNumber } from "../../lib/labels";
import { cn } from "../../lib/utils";

export function CourseSidebar({
  picker = false,
  units,
  currentLessonId,
  completedIds,
  onSelectLesson,
}: {
  picker?: boolean;
  units: CourseOutline["units"];
  currentLessonId?: string;
  completedIds: readonly string[];
  onSelectLesson: (lesson: LessonSummary) => void;
}) {
  const [filter, setFilter] = useState("");
  const currentUnitId = useMemo(
    () =>
      units.find((u) => u.lessons.some((l) => l.id === currentLessonId))?.id ??
      units[0]?.id,
    [units, currentLessonId],
  );

  const [toggledUnits, setToggledUnits] = useState<Record<string, boolean>>({});

  const term = filter.trim().toLowerCase();

  const filteredUnits = useMemo(() => {
    if (!term) return units;
    return units
      .map((unit) => {
        if (unit.title.toLowerCase().includes(term)) return unit;
        return {
          ...unit,
          lessons: unit.lessons.filter((lesson) =>
            lesson.title.toLowerCase().includes(term),
          ),
        };
      })
      .filter((unit) => unit.lessons.length > 0);
  }, [units, term]);

  const totalLessons = useMemo(
    () => units.reduce((sum, u) => sum + u.lessons.length, 0),
    [units],
  );
  const completedCount = useMemo(
    () =>
      units.reduce(
        (sum, u) =>
          sum + u.lessons.filter((l) => completedIds.includes(l.id)).length,
        0,
      ),
    [units, completedIds],
  );
  const progressPercent =
    totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  function toggleUnit(unitId: string, open: boolean) {
    setToggledUnits((prev) => ({ ...prev, [unitId]: open }));
  }

  return (
    <nav aria-label="课程目录" className="flex flex-col gap-3">
      {!picker && <div className="flex items-center justify-between px-1">
        <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--lf-muted)]">
          课程目录
        </span>
        <span className="font-mono text-[11.5px] text-[var(--lf-muted)] tabular-nums">
          {completedCount}/{totalLessons}
        </span>
      </div>}

      <TextInput
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        onClear={() => setFilter("")}
        leadingIcon={<Search size={14} />}
        placeholder="筛选章节…"
        aria-label="筛选章节"
        className="rounded-md bg-transparent shadow-none border-[var(--lf-border)] sm:min-h-[34px]"
        inputClassName="sm:min-h-8 text-[13px]"
      />

      <div className={cn("lf-course-list space-y-1", picker && "max-h-[min(50dvh,320px,var(--available-height,50dvh)-130px)] overflow-y-auto overscroll-contain")}>
        {filteredUnits.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-[var(--lf-muted)]">
            没有匹配的章节
          </p>
        ) : (
          filteredUnits.map((unit) => {
            const isOpen =
              Boolean(term) ||
              (toggledUnits[unit.id] ?? unit.id === currentUnitId);
            return (
              <Collapsible.Root
                key={unit.id}
                open={isOpen}
                onOpenChange={(open) => toggleUnit(unit.id, open)}
              >
                <Collapsible.Trigger className="group flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-[13px] font-semibold text-[var(--lf-text)] hover:bg-[var(--lf-surface-hover)] transition-colors cursor-pointer">
                  {!picker && <span className="font-mono text-[11.5px] font-semibold text-[var(--lf-navigation-accent)] shrink-0">
                    {formatLessonNumber(unit.order)}
                  </span>}
                  <span className="lf-unit-title flex-1 truncate">{unit.title}</span>
                  <ChevronDown
                    size={14}
                    className="text-[var(--lf-muted)] shrink-0 transition-transform duration-150 -rotate-90 group-data-[panel-open]:rotate-0"
                  />
                </Collapsible.Trigger>
                <Collapsible.Panel className="lf-collapsible-panel">
                  <ol className="mt-0.5 mb-2 space-y-0.5 pl-2">
                    {unit.lessons.map((lesson) => {
                      const isCurrent = lesson.id === currentLessonId;
                      const numberedTitle = picker && /^第\s*([0-9０-９]+)\s*单元[\s　：:]*(.+)$/u.exec(lesson.title);
                      const isDone = completedIds.includes(lesson.id);
                      return (
                        <li key={lesson.id}>
                          <button
                            type="button"
                            aria-current={isCurrent ? "page" : undefined}
                            onClick={() => onSelectLesson(lesson)}
                            className={cn(
                              "flex w-full items-start gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] leading-snug transition-colors cursor-pointer",
                              isCurrent
                                ? "bg-[var(--lf-nav-selected-bg)] text-[var(--lf-navigation-accent)] font-medium"
                                : "text-[var(--lf-secondary)] hover:bg-[var(--lf-surface-hover)] hover:text-[var(--lf-text)]",
                            )}
                          >
                            <span className="font-mono text-[11px] opacity-70 pt-0.5 shrink-0">
                              {numberedTitle ? numberedTitle[1] : formatLessonNumber(lesson.order)}
                            </span>
                            <span className="flex-1 break-words">
                              {numberedTitle ? numberedTitle[2] : lesson.title}
                            </span>
                            {isDone && (
                              <Check
                                size={13.5}
                                className="mt-0.5 shrink-0 text-[var(--lf-success)]"
                                aria-label="已完成"
                              />
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                </Collapsible.Panel>
              </Collapsible.Root>
            );
          })
        )}
      </div>

      {!picker && <div className="mt-2 pt-3 border-t border-[var(--lf-border)] px-1 space-y-2">
        <div className="flex items-center justify-between text-[12px] text-[var(--lf-muted)]">
          <span>课程完成度</span>
          <span className="font-mono font-semibold text-[var(--lf-secondary)] tabular-nums">
            {progressPercent}%
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--lf-border)] overflow-hidden">
          <div
            className="h-full rounded-full bg-[var(--lf-navigation-accent)] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>}
    </nav>
  );
}
