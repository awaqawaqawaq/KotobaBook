import "../../../components/ui/collapsible.css";
import type { ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import {
  AlertTriangle,
  ChevronDown,
  Lightbulb,
  ListChecks,
} from "lucide-react";
import type { ContentIndex } from "../../../curriculum/protocol";
import { cn } from "../../../lib/utils";
import { JapaneseLine } from "./JapaneseLine";
import { MissingReference } from "./KnowledgeCards";
import { RichText } from "./RichText";

export function ComparisonBlock({
  title,
  items,
}: {
  title: string;
  items: { title: string; text: string; meaning?: string }[];
}) {
  return (
    <section className="rounded-2xl border border-[var(--lf-border)] bg-[var(--lf-surface)] overflow-hidden shadow-[var(--lf-shadow-sm)]">
      <div className="px-4 py-3 border-b border-[var(--lf-border)] bg-[var(--lf-surface-subtle)]/60">
        <h3 className="text-[14.5px] font-semibold text-[var(--lf-text)]">
          {title}
        </h3>
      </div>
      <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[var(--lf-border)]">
        {items.map((item) => (
          <div key={item.title} className="p-4 space-y-2">
            <span
              className="lf-grammar-mark inline-block text-[14px]"
              lang="ja"
            >
              {item.title}
            </span>
            <p
              className="text-[16.5px] leading-relaxed text-[var(--lf-text)]"
              lang="ja"
            >
              {item.text}
            </p>
            {item.meaning && (
              <p className="lf-translation text-[13.5px] leading-relaxed text-[var(--lf-secondary)]">
                {item.meaning}
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export function CalloutBlock({
  title,
  variant,
  markdown,
  content,
}: {
  title?: string;
  variant?: string;
  markdown: string;
  content: ContentIndex;
}) {
  const isWarning = variant === "tip" || variant === "warning";

  return (
    <aside
      className={cn(
        "flex gap-3 rounded-xl border p-4 text-[14.5px] leading-relaxed",
        isWarning
          ? "border-[var(--lf-warning)]/25 bg-[var(--lf-warning-bg)] text-[var(--lf-warning)]"
          : "border-[var(--lf-accent)]/20 bg-[var(--lf-accent-soft)] text-[var(--lf-text)]",
      )}
    >
      <span className="mt-0.5 shrink-0" aria-hidden="true">
        {isWarning ? (
          <AlertTriangle size={17} />
        ) : (
          <Lightbulb size={17} className="text-[var(--lf-accent)]" />
        )}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        {title && <div className="font-semibold text-[14px]">{title}</div>}
        <div className="[&_.lf-prose]:text-[14.5px] [&_.lf-prose]:leading-relaxed">
          <RichText markdown={markdown} content={content} />
        </div>
      </div>
    </aside>
  );
}

export function PassageBlock({
  title,
  exampleIds,
  content,
}: {
  title: string;
  exampleIds: string[];
  content: ContentIndex;
}) {
  return (
    <section className="rounded-2xl border border-[var(--lf-border)] bg-[var(--lf-surface)] p-5 shadow-[var(--lf-shadow-sm)] space-y-4">
      <h3 className="text-[15px] font-semibold text-[var(--lf-text)] pb-2 border-b border-[var(--lf-border)]">
        {title}
      </h3>
      <div className="space-y-4">
        {exampleIds.map((id) => {
          const example = content.examples.get(id);
          if (!example) return <MissingReference key={id} id={id} />;
          return (
            <div key={id} className="space-y-1">
              <JapaneseLine example={example} words={content.words} />
              {example.translation && (
                <p className="lf-translation text-[14px] leading-relaxed text-[var(--lf-secondary)]">
                  {example.translation}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function AccordionBlock({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <Collapsible.Root className="rounded-xl border border-[var(--lf-border)] bg-[var(--lf-surface)] overflow-hidden">
      <Collapsible.Trigger className="group flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-[14.5px] font-semibold text-[var(--lf-text)] hover:bg-[var(--lf-surface-hover)] transition-colors cursor-pointer">
        <span>{title}</span>
        <ChevronDown
          size={16}
          className="text-[var(--lf-muted)] shrink-0 transition-transform duration-200 group-data-[panel-open]:rotate-180"
        />
      </Collapsible.Trigger>
      <Collapsible.Panel className="lf-collapsible-panel">
        <div className="px-4 pb-4 pt-2 border-t border-[var(--lf-border)] space-y-4">
          {children}
        </div>
      </Collapsible.Panel>
    </Collapsible.Root>
  );
}

export function SummaryBlock({ points }: { points: string[] }) {
  return (
    <section className="rounded-2xl border border-[var(--lf-border)] bg-[var(--lf-surface-subtle)]/70 p-5 space-y-3">
      <h3 className="flex items-center gap-2 text-[15px] font-semibold text-[var(--lf-text)]">
        <ListChecks size={17} className="text-[var(--lf-accent)]" />
        <span>本课小结</span>
      </h3>
      <ul className="space-y-2 text-[14.5px] leading-relaxed text-[var(--lf-secondary)]">
        {points.map((point) => (
          <li key={point} className="flex items-start gap-2.5">
            <span className="mt-2 h-1.5 w-1.5 rounded-full bg-[var(--lf-accent)] shrink-0" />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
