import { cn } from "../../../lib/utils";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import type { ContentIndex, Grammar, Word } from "../../../curriculum/protocol";
import { Button } from "../../../components/ui/Button";
import { partsOfSpeech } from "../../../lib/labels";
import { LookupTrigger } from "../../lookup/LookupContext";

export function MissingReference({ id }: { id: string }) {
  return (
    <p className="text-[13px] text-[var(--lf-muted)]">
      教材引用缺失：
      <code className="px-1.5 py-0.5 rounded bg-[var(--lf-code-bg)] text-[var(--lf-code)]">
        {id}
      </code>
    </p>
  );
}

export function GrammarCard({ grammar }: { grammar: Grammar }) {
  return (
    <section className="rounded-2xl border border-[var(--lf-border)] bg-[var(--lf-surface)] p-5 shadow-[var(--lf-shadow-sm)] space-y-3">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <strong
          className="text-[22px] font-bold tracking-tight text-[var(--lf-grammar)]"
          lang="ja"
        >
          {grammar.pattern}
        </strong>
        <span className="text-[14.5px] font-medium text-[var(--lf-secondary)]">
          {grammar.meanings.join("；")}
        </span>
      </div>
      {grammar.connection.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {grammar.connection.map((formula) => (
            <span
              key={formula}
              className="rounded-md bg-[var(--lf-surface-subtle)] px-2.5 py-1 text-[13px] font-mono text-[var(--lf-text)]"
            >
              {formula}
            </span>
          ))}
        </div>
      )}
      <p className="text-[15px] leading-relaxed text-[var(--lf-secondary)]">
        {grammar.explanation}
      </p>
    </section>
  );
}

export function WordCard({ word }: { word: Word }) {
  return (
    <section className="rounded-2xl border border-[var(--lf-border)] bg-[var(--lf-surface)] p-5 shadow-[var(--lf-shadow-sm)] space-y-2">
      <div className="flex items-center gap-2 text-[12px] font-medium text-[var(--lf-muted)]">
        <span>词汇</span>
        <span>·</span>
        <span>{partsOfSpeech[word.pos] ?? word.pos}</span>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <LookupTrigger
          className="lf-word-trigger text-[23px] font-bold"
          lang="ja"
          item={{ kind: "word", id: word.id }}
        >
          {word.surface}
        </LookupTrigger>
        <span className="text-[14.5px] text-[var(--lf-secondary)]" lang="ja">
          {word.reading}
        </span>
      </div>
      <p className="text-[15px] text-[var(--lf-text)]">
        {word.meanings.join("、")}
      </p>
      {word.collocations && word.collocations.length > 0 && (
        <p
          className="text-[13.5px] text-[var(--lf-muted)] pt-1"
          lang="ja"
        >
          {word.collocations.join("  /  ")}
        </p>
      )}
    </section>
  );
}

export function VocabularyGroup({
  title,
  wordIds,
  words,
}: {
  title: string;
  wordIds: string[];
  words: ContentIndex["words"];
}) {
  const [hideMeanings, setHideMeanings] = useState(false);
  const [revealedIds, setRevealedIds] = useState<string[]>([]);

  return (
    <section className="rounded-2xl border border-[var(--lf-border)] bg-[var(--lf-surface)] overflow-hidden shadow-[var(--lf-shadow-sm)]">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[var(--lf-border)] bg-[var(--lf-surface-subtle)]/60">
        <h3 className="text-[14.5px] font-semibold text-[var(--lf-text)]">
          {title}
        </h3>
        <Button
          variant="secondary"
          size="sm"
          aria-pressed={hideMeanings}
          onClick={() => {
            setHideMeanings((prev) => !prev);
            setRevealedIds([]);
          }}
        >
          {hideMeanings ? <Eye size={13.5} /> : <EyeOff size={13.5} />}
          {hideMeanings ? "显示全部释义" : "遮住释义自测"}
        </Button>
      </div>
      <ul className="divide-y divide-[var(--lf-border)]">
        {wordIds.map((id) => {
          const word = words.get(id);
          if (!word) {
            return (
              <li key={id} className="px-4 py-3">
                <MissingReference id={id} />
              </li>
            );
          }

          const visible = !hideMeanings || revealedIds.includes(id);
          return (
            <li
              key={id}
              className="grid sm:grid-cols-[minmax(0,0.8fr)_minmax(0,0.9fr)_auto_minmax(0,1.4fr)] items-baseline gap-x-4 gap-y-1 px-4 py-3 text-[14.5px] transition-colors hover:bg-[var(--lf-surface-hover)]/50"
            >
              <div>
                <LookupTrigger
                  className="lf-word-trigger font-semibold"
                  lang="ja"
                  item={{ kind: "word", id }}
                >
                  {word.surface}
                </LookupTrigger>
              </div>
              <span className="text-[13.5px] text-[var(--lf-secondary)]" lang="ja">
                {word.reading}
              </span>
              <span className="text-[12px] text-[var(--lf-muted)]">
                {partsOfSpeech[word.pos] ?? word.pos}
              </span>
              <div className="min-w-0 grid items-center justify-items-start">
                  <span aria-hidden={!visible} className={cn("col-start-1 row-start-1 transition-opacity text-[var(--lf-text)]", !visible && "opacity-0 pointer-events-none select-none")}>
                    {word.meanings.join("、")}
                  </span>
                  <button
                    inert={visible} aria-hidden={visible}
                    type="button"
                    onClick={() =>
                      setRevealedIds((prev) => [...prev, id])
                    }
                    className={cn("col-start-1 row-start-1 inline-flex items-center rounded-md bg-[var(--lf-surface-subtle)] px-2.5 py-0.5 text-[12.5px] font-medium text-[var(--lf-muted)] hover:text-[var(--lf-text)] transition-opacity cursor-pointer", visible && "opacity-0 pointer-events-none")}
                  >
                    点击查看释义
                  </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
