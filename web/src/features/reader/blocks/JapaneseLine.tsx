import type { ContentIndex, Example } from "../../../curriculum/protocol";
import { LookupTrigger } from "../../lookup/LookupContext";

export function JapaneseLine({
  example,
  words,
}: {
  example: Example;
  words: ContentIndex["words"];
}) {
  const phrases: { wordId?: string; segments: Example["segments"] }[] = [];
  for (const segment of example.segments) {
    const previous = phrases.at(-1);
    if (segment.wordId && segment.wordId === previous?.wordId) {
      previous.segments.push(segment);
    } else {
      phrases.push({ wordId: segment.wordId, segments: [segment] });
    }
  }

  return (
    <p
      className="text-[length:var(--lf-ja-size)] leading-[var(--lf-ja-line)] font-medium text-[var(--lf-text)] break-words"
      lang="ja"
    >
      {phrases.map(({ wordId, segments }, index) => {
        const content = segments.map(
          ({ text, ruby, grammarIds }, segmentIndex) => (
            <span
              key={segmentIndex}
              className={grammarIds?.length ? "lf-grammar-mark" : undefined}
            >
              {ruby ? (
                <ruby>
                  {text}
                  <rt>{ruby}</rt>
                </ruby>
              ) : (
                text
              )}
            </span>
          ),
        );

        const word = wordId ? words.get(wordId) : undefined;
        if (word) {
          return (
            <LookupTrigger
              key={index}
              className="lf-word-trigger"
              label={`查词：${word.surface}`}
              item={{ kind: "word", id: word.id }}
            >
              {content}
            </LookupTrigger>
          );
        }
        return <span key={index}>{content}</span>;
      })}
    </p>
  );
}
