import { useMediaQuery } from "../../hooks/useMediaQuery";
import { useMemo } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  List,
} from "lucide-react";
import type {
  ContentIndex,
  CourseOutline,
  Lesson,
  LessonSummary,
} from "../../curriculum/protocol";
import { Button } from "../../components/ui/Button";
import { Overlay } from "../../components/ui/Overlay";
import { formatLessonNumber, lessonTypes } from "../../lib/labels";
import type { Attempt } from "../practice/PracticeCard";
import { AnchoredBlock } from "./blocks/BlockRenderer";
import { extractSectionLinks } from "./readerOutline";
import { TableOfContents } from "./TableOfContents";

import { ReaderSidebar } from "./ReaderSidebar";

export interface ReaderPageProps {
  lesson: Lesson;
  outline: CourseOutline;
  content: ContentIndex;
  completedIds: readonly string[];
  onSelectLesson: (lesson: LessonSummary) => void;
  onToggleComplete: (lesson: Lesson) => void;
  onAttempt: (attempt: Attempt) => void;
  isSampleMode?: boolean;
  onReturnToPublished?: () => void;
}

export function ReaderPage({
  lesson,
  outline,
  content,
  completedIds,
  onSelectLesson,
  onToggleComplete,
  onAttempt,
  isSampleMode,
  onReturnToPublished,
}: ReaderPageProps) {
  const isDone = completedIds.includes(lesson.id);

  // Memoize links so useReadingPosition never tears down observers on scroll!
  const links = useMemo(() => extractSectionLinks(lesson), [lesson]);

  const headingMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const link of links) {
      map.set(link.id, link.label);
    }
    return map;
  }, [links]);

  const { unit, previous, next } = useMemo(() => {
    const allLessons = outline.units.flatMap((u) => u.lessons);
    const index = allLessons.findIndex((item) => item.id === lesson.id);
    const foundUnit = outline.units.find((u) => u.id === lesson.unitId);
    return {
      unit: foundUnit,
      previous: index > 0 ? allLessons[index - 1] : undefined,
      next: index >= 0 ? allLessons[index + 1] : undefined,
    };
  }, [outline.units, lesson.id, lesson.unitId]);

  const wide = useMediaQuery("(min-width: 1024px)");
  const lessonMenu = (
    <div className="xl:hidden">
      <Overlay
        title="本课目录"
        label="打开本课目录"
        variant="ghost"
        size="sm"
        trigger={
          <>
            <List size={14} />
            <span>本课目录</span>
          </>
        }
      >
        {(close) => (
          <TableOfContents
            links={links}
            onNavigate={close}
          />
        )}
      </Overlay>
    </div>
  );

  const directory = {
    units: outline.units, currentLessonId: lesson.id, completedIds, onSelectLesson,
  };

  return (
    <div className="px-5 sm:px-[var(--lf-page-gutter)] pt-4 sm:pt-6">
      <div className="lf-reader-columns items-start">
        <div className="relative mx-auto w-full max-w-[752px] lg:contents">
          <ReaderSidebar {...directory} />
          {!wide && <div className="absolute top-0 right-0">{lessonMenu}</div>}
        </div>

        <div className="lf-lesson-meta lg:col-start-2 lg:row-start-1 mx-auto w-full max-w-[752px] sm:px-2 sm:pt-3 flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="flex flex-wrap items-center gap-1.5 text-[12px] leading-5 text-[var(--lf-muted)]">
            <span>{outline.course.title}</span>
            {unit && (
              <>
                <ChevronRight size={12} className="opacity-60" />
                <span>{unit.title}</span>
              </>
            )}
            <span className="mx-1 opacity-40">·</span>
            <span className="font-mono tabular-nums">
              {formatLessonNumber(lesson.order)} /{" "}
              {formatLessonNumber(unit?.lessons.length ?? 1)}
            </span>
            <span className="ml-1">
              {lessonTypes[lesson.type]}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {isSampleMode && onReturnToPublished && (
              <Button
                variant="subtle"
                size="sm"
                onClick={onReturnToPublished}
              >
                返回实际教材
              </Button>
            )}
            {wide && lessonMenu}
          </div>
        </div>

        {/* Center Column: Editorial Article */}
        <article
          id="lesson-top"
          aria-labelledby="lesson-title"
          className="min-w-0 w-full max-w-[752px] mx-auto pb-12 sm:px-2 lg:col-start-2 lg:row-start-2 scroll-mt-[calc(var(--lf-header-h)+14px)]"
        >
          <header>
            <h1
              id="lesson-title"
              tabIndex={-1}
              className="lf-reading-title outline-none"
            >
              {lesson.title}
            </h1>

            {lesson.objectives.length > 0 && (
              <p className="lf-reading-goal">
                {lesson.objectives[0]}
              </p>
            )}
          </header>

          <div className="lf-reading-flow">
            {lesson.blocks.map((block) => {
              const showAutoHeading =
                (block.type === "exercise" || block.type === "table") &&
                headingMap.has(block.id);

              return (
                <AnchoredBlock
                  key={block.id}
                  block={block}
                  content={content}
                  onAttempt={onAttempt}
                  heading={showAutoHeading ? headingMap.get(block.id) : undefined}
                />
              );
            })}
          </div>

          <footer className="mt-14 pt-6 border-t border-[var(--lf-border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <Button
              variant={isDone ? "secondary" : "primary"}
              aria-pressed={isDone}
              className="min-w-[9em] lf-confirm-action"
              onClick={() => onToggleComplete(lesson)}
            >
              <Check size={15} />
              {isDone ? "已完成本课" : "标记本课完成"}
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              {previous && (
                <Button
                  variant="secondary"
                  onClick={() => onSelectLesson(previous)}
                >
                  <ArrowLeft size={14.5} />
                  <span className="max-w-[140px] truncate">
                    {previous.title}
                  </span>
                </Button>
              )}
              {next && (
                <Button
                  variant="secondary"
                  onClick={() => onSelectLesson(next)}
                >
                  <span className="max-w-[140px] truncate">{next.title}</span>
                  <ArrowRight size={14.5} />
                </Button>
              )}
            </div>
          </footer>
        </article>

        {/* Right Rail: Table of Contents & Reading Progress */}
        <aside
          aria-label="本课导航与进度"
          className="lf-lesson-toc hidden xl:block xl:col-start-3 xl:row-start-1 xl:row-span-2"
        >
          <TableOfContents
            links={links}
          />
        </aside>
      </div>
    </div>
  );
}
