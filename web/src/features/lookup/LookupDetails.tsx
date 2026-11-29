import { ArrowUpRight, Bookmark } from "lucide-react";
import type {
  ContentIndex,
  LessonSummary,
  Lookup,
} from "../../curriculum/protocol";
import { Button } from "../../components/ui/Button";
import { partsOfSpeech } from "../../lib/labels";

export function LookupDetails({
  item,
  content,
  sources,
  bookmarked,
  onBookmark,
  onSelectLesson,
}: {
  item: Lookup;
  content: ContentIndex;
  sources: LessonSummary[];
  bookmarked: boolean;
  onBookmark: () => void;
  onSelectLesson: (lesson: LessonSummary) => void;
}) {
  const word = item.kind === "word" ? content.words.get(item.id) : undefined;
  const grammar =
    item.kind === "grammar" ? content.grammars.get(item.id) : undefined;
  const entry = word ?? grammar;

  if (!entry) {
    return (
      <p className="text-[13.5px] text-[var(--lf-muted)]">
        未找到对应条目：
        <code className="px-1.5 py-0.5 rounded bg-[var(--lf-code-bg)] text-[var(--lf-code)] text-[12px]">
          {item.id}
        </code>
      </p>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div
            className="text-[22px] font-bold leading-snug text-[var(--lf-text)]"
            lang="ja"
          >
            {word?.surface ?? grammar?.pattern}
          </div>
          {word && (
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <span
                className="text-[14px] text-[var(--lf-secondary)]"
                lang="ja"
              >
                {word.reading}
              </span>
              <span className="inline-flex items-center rounded-md bg-[var(--lf-surface-subtle)] px-1.5 py-0.5 text-[11.5px] font-medium text-[var(--lf-muted)]">
                {partsOfSpeech[word.pos] ?? word.pos}
              </span>
            </div>
          )}
        </div>
        <Button
          variant="secondary"
          size="sm"
          aria-pressed={bookmarked}
          onClick={onBookmark}
          className="shrink-0 min-w-[5.5em] lf-confirm-action"
        >
          <Bookmark
            size={13.5}
            fill={bookmarked ? "currentColor" : "none"}
            aria-hidden="true"
          />
          {bookmarked ? "已收藏" : "收藏"}
        </Button>
      </div>

      <p className="text-[14.5px] leading-relaxed text-[var(--lf-text)] font-medium">
        {entry.meanings.join("、")}
      </p>

      {word?.collocations && word.collocations.length > 0 && (
        <div className="space-y-1.5 pt-3 border-t border-[var(--lf-border)]">
          <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--lf-muted)]">
            常见搭配
          </h4>
          <ul
            className="space-y-1 text-[13.5px] text-[var(--lf-secondary)]"
            lang="ja"
          >
            {word.collocations.map((text) => (
              <li key={text} className="flex items-baseline gap-2">
                <span className="h-1 w-1 rounded-full bg-[var(--lf-muted)] shrink-0 translate-y-[-3px]" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {grammar && (
        <>
          {grammar.connection.length > 0 && (
            <div className="space-y-1.5 pt-3 border-t border-[var(--lf-border)]">
              <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--lf-muted)]">
                接续方式
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {grammar.connection.map((text) => (
                  <span
                    key={text}
                    className="inline-block rounded-md bg-[var(--lf-surface-subtle)] px-2 py-1 text-[12.5px] font-mono text-[var(--lf-text)]"
                  >
                    {text}
                  </span>
                ))}
              </div>
            </div>
          )}
          <div className="space-y-2 pt-3 border-t border-[var(--lf-border)]">
            <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--lf-muted)]">
              用法与语感
            </h4>
            <p className="text-[13.5px] leading-relaxed text-[var(--lf-secondary)]">
              {grammar.explanation}
            </p>
            {grammar.nativeIntuition && (
              <p className="text-[13px] leading-relaxed text-[var(--lf-muted)] bg-[var(--lf-surface-subtle)] rounded-lg p-2.5">
                {grammar.nativeIntuition}
              </p>
            )}
          </div>
        </>
      )}

      {sources.length > 0 && (
        <div className="space-y-1.5 pt-3 border-t border-[var(--lf-border)]">
          <h4 className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--lf-muted)]">
            相关课程
          </h4>
          <div className="flex flex-col gap-1">
            {sources.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onSelectLesson(lesson)}
                className="flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] font-medium text-[var(--lf-accent)] hover:bg-[var(--lf-accent-soft)] transition-colors cursor-pointer"
              >
                <span className="truncate">{lesson.title}</span>
                <ArrowUpRight size={13.5} className="shrink-0" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
