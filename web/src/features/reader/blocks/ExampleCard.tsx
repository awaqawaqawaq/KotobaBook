import type { ContentIndex, Example } from "../../../curriculum/protocol";
import { LookupTrigger } from "../../lookup/LookupContext";
import { JapaneseLine } from "./JapaneseLine";

export function ExampleCard({
  example,
  content,
}: {
  example: Example;
  content: ContentIndex;
}) {
  const relatedGrammar = (example.grammarIds ?? []).flatMap((id) => {
    const grammar = content.grammars.get(id);
    return grammar ? [grammar] : [];
  });

  return (
    <figure
      aria-label="例句"
      className="rounded-lg border border-[var(--lf-border)] bg-[var(--lf-surface-subtle)] px-3 py-[11px] sm:px-4 sm:py-[13px]"
    >
      <JapaneseLine example={example} words={content.words} />
      {(example.translation ||
        example.explanation ||
        relatedGrammar.length > 0) && (
        <figcaption className="mt-1 space-y-1">
          {example.translation && (
            <p className="lf-translation text-[14.5px] leading-relaxed text-[var(--lf-secondary)]">
              {example.translation}
            </p>
          )}
          {example.explanation && (
            <p className="text-[13.5px] leading-relaxed text-[var(--lf-muted)]">
              {example.explanation}
            </p>
          )}
          {relatedGrammar.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {relatedGrammar.map(({ id, pattern }) => (
                <LookupTrigger
                  key={id}
                  className="inline-flex items-center rounded-md bg-[var(--lf-grammar-bg)] px-2 py-0.5 text-[12.5px] font-semibold text-[var(--lf-grammar)] hover:brightness-95 transition cursor-pointer"
                  lang="ja"
                  item={{ kind: "grammar", id }}
                >
                  {pattern}
                </LookupTrigger>
              ))}
            </div>
          )}
        </figcaption>
      )}
    </figure>
  );
}
