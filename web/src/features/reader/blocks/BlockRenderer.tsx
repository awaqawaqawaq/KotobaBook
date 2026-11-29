import "../reader.css";
import type { ContentBlock, ContentIndex } from "../../../curriculum/protocol";
import { PracticeCard, type Attempt } from "../../practice/PracticeCard";
import { ExampleCard } from "./ExampleCard";
import {
  GrammarCard,
  MissingReference,
  VocabularyGroup,
  WordCard,
} from "./KnowledgeCards";
import {
  AccordionBlock,
  CalloutBlock,
  ComparisonBlock,
  PassageBlock,
  SummaryBlock,
} from "./LayoutBlocks";
import { RichText } from "./RichText";
import { TeachingTable } from "./TeachingTable";

export interface BlockRendererProps {
  block: ContentBlock;
  content: ContentIndex;
  onAttempt?: (attempt: Attempt) => void;
}

function ExerciseReference({
  id,
  content,
  onAttempt,
}: Pick<BlockRendererProps, "content" | "onAttempt"> & { id: string }) {
  const exercise = content.exercises.get(id);
  return exercise ? (
    <PracticeCard exercise={exercise} onAttempt={onAttempt} />
  ) : (
    <MissingReference id={id} />
  );
}

export function AnchoredBlock({
  heading,
  ...props
}: BlockRendererProps & { heading?: string }) {
  const { block } = props;
  const isSectionStart =
    Boolean(heading) ||
    block.type === "heading" ||
    block.type === "comparison" ||
    block.type === "passage" ||
    block.type === "exercise_group" ||
    block.type === "vocabulary_group" ||
    block.type === "summary";

  return (
    <div
      id={block.id}
      tabIndex={-1}
      className="lf-reading-block outline-none"
      data-section-start={isSectionStart || undefined}
    >
      {heading && (
        <h2 className="lf-section-heading">
          {heading}
        </h2>
      )}
      <BlockRenderer {...props} />
    </div>
  );
}

export function BlockRenderer({
  block,
  content,
  onAttempt,
}: BlockRendererProps) {
  switch (block.type) {
    case "heading": {
      const level = block.level ?? 2;
      if (level >= 3) {
        return (
          <h3 className="lf-section-subheading">
            {block.text}
          </h3>
        );
      }
      return (
        <h2 className="lf-section-heading">
          {block.text}
        </h2>
      );
    }

    case "prose":
      return <RichText markdown={block.markdown} content={content} />;

    case "grammar_card": {
      const grammar = content.grammars.get(block.grammarId);
      return grammar ? (
        <GrammarCard grammar={grammar} />
      ) : (
        <MissingReference id={block.grammarId} />
      );
    }

    case "word_card": {
      const word = content.words.get(block.wordId);
      return word ? (
        <WordCard word={word} />
      ) : (
        <MissingReference id={block.wordId} />
      );
    }

    case "vocabulary_group":
      return (
        <VocabularyGroup
          title={block.title}
          wordIds={block.wordIds}
          words={content.words}
        />
      );

    case "example": {
      const example = content.examples.get(block.exampleId);
      return example ? (
        <ExampleCard example={example} content={content} />
      ) : (
        <MissingReference id={block.exampleId} />
      );
    }

    case "comparison":
      return <ComparisonBlock title={block.title} items={block.items} />;

    case "table":
      return <TeachingTable headers={block.headers} rows={block.rows} />;

    case "callout":
      return (
        <CalloutBlock
          title={block.title}
          variant={block.variant}
          markdown={block.markdown}
          content={content}
        />
      );

    case "passage":
      return (
        <PassageBlock
          title={block.title}
          exampleIds={block.exampleIds}
          content={content}
        />
      );

    case "columns":
      return (
        <div className="grid sm:grid-cols-2 gap-4">
          {block.children.map((child) => (
            <BlockRenderer
              key={child.id}
              block={child}
              content={content}
              onAttempt={onAttempt}
            />
          ))}
        </div>
      );

    case "accordion":
      return (
        <AccordionBlock title={block.title}>
          {block.children.map((child) => (
            <BlockRenderer
              key={child.id}
              block={child}
              content={content}
              onAttempt={onAttempt}
            />
          ))}
        </AccordionBlock>
      );

    case "exercise":
      return (
        <ExerciseReference
          key={block.exerciseId}
          id={block.exerciseId}
          content={content}
          onAttempt={onAttempt}
        />
      );

    case "exercise_group":
      return (
        <section
          aria-label={block.title}
          className="rounded-2xl border border-[var(--lf-border)] bg-[var(--lf-surface-subtle)]/50 p-5 space-y-4"
        >
          <div className="space-y-2">
            <h3 className="text-[16px] font-semibold text-[var(--lf-text)]">
              {block.title}
            </h3>
            <RichText markdown={block.markdown} content={content} />
          </div>
          <div className="space-y-4">
            {block.exerciseIds.map((id) => (
              <ExerciseReference
                key={id}
                id={id}
                content={content}
                onAttempt={onAttempt}
              />
            ))}
          </div>
        </section>
      );

    case "summary":
      return <SummaryBlock points={block.points} />;
  }
}
