import { Collapsible } from "@base-ui/react/collapsible";
import "../../components/ui/collapsible.css";
import { useId, useState } from "react";
import {
  CheckCircle2,
  CircleHelp,
  PencilLine,
  RotateCcw,
  XCircle,
} from "lucide-react";
import {
  canSubmitExercise,
  exerciseReferenceAnswers,
  isCorrectExerciseAnswer,
} from "../../curriculum/exerciseGrading";
import type { Exercise, ExerciseAnswer } from "../../curriculum/protocol";
import { Button } from "../../components/ui/Button";
import { exerciseTypes } from "../../lib/labels";
import { cn } from "../../lib/utils";
import { PracticeInput } from "./PracticeInput";

export interface Attempt {
  id: string;
  exerciseId: string;
  answer: ExerciseAnswer;
  result: "correct" | "partial" | "wrong";
}

const ratingLabels = {
  correct: "正确",
  partial: "部分掌握",
  wrong: "答错",
} as const;

export function PracticeCard({
  exercise,
  onAttempt,
}: {
  exercise: Exercise;
  onAttempt?: (attempt: Attempt) => void;
}) {
  const promptId = useId();
  const [answer, setAnswer] = useState<ExerciseAnswer>("");
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<Attempt["result"]>();

  const selfGrade = exercise.grading.mode === "self";
  const canSubmit = canSubmitExercise(exercise, answer);
  const reference = exerciseReferenceAnswers(exercise);

  function submit() {
    if (submitted || !canSubmit) return;
    setSubmitted(true);
    if (selfGrade) {
      setResult(undefined);
    } else {
      const grade = isCorrectExerciseAnswer(exercise, answer) ? "correct" : "wrong";
      setResult(grade);
      onAttempt?.({
        id: `${exercise.id}:${Date.now()}`,
        exerciseId: exercise.id,
        answer,
        result: grade,
      });
    }
  }

  function reset() {
    setAnswer("");
    setSubmitted(false);
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="rounded-lg bg-[var(--lf-surface-subtle)] p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lf-accent-soft)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--lf-accent)]">
          <PencilLine size={12.5} aria-hidden="true" />
          {exerciseTypes[exercise.type]}
        </span>
        {submitted && (
          <span
            role="status"
            className={cn(
              "inline-flex items-center gap-1.5 text-[12.5px] font-semibold",
              result === "correct" && "text-[var(--lf-success)]",
              result === "wrong" && "text-[var(--lf-error)]",
              result === "partial" && "text-[var(--lf-warning)]",
              !result && "text-[var(--lf-muted)]",
            )}
          >
            {result === "correct" && <CheckCircle2 size={15} />}
            {result === "wrong" && <XCircle size={15} />}
            {(!result || result === "partial") && <CircleHelp size={15} />}
            {result ? ratingLabels[result] : "请对照参考答案自评"}
          </span>
        )}
      </div>

      <p
        id={promptId}
        className="text-[15.5px] font-medium leading-relaxed text-[var(--lf-text)]"
      >
        {exercise.prompt}
      </p>

      <PracticeInput
        exercise={exercise}
        answer={answer}
        onChange={setAnswer}
        locked={submitted}
        promptId={promptId}
      />

      <div className="flex items-center justify-between gap-3 pt-1">
        {submitted ? (
          <Button type="button" variant="secondary" size="sm" onClick={reset}>
            <RotateCcw size={13.5} />
            重做此题
          </Button>
        ) : (
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={!canSubmit}
          >
            提交答案
          </Button>
        )}
      </div>

      <Collapsible.Root open={submitted}>
        <Collapsible.Panel className="lf-collapsible-panel">
        <div
          className={cn(
            "rounded-xl border p-4 space-y-3 text-[14px] leading-relaxed",
            result === "correct" &&
              "border-[var(--lf-success)]/25 bg-[var(--lf-success-bg)]",
            result === "wrong" &&
              "border-[var(--lf-error)]/25 bg-[var(--lf-error-bg)]",
            (!result || result === "partial") &&
              "border-[var(--lf-border)] bg-[var(--lf-surface-subtle)]",
          )}
        >
          {reference.length > 0 && (
            <div>
              <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--lf-muted)]">
                参考答案
              </div>
              <p className="mt-1 font-medium text-[var(--lf-text)]" lang="ja">
                {reference.join(" / ")}
              </p>
            </div>
          )}
          {exercise.explanation && (
            <div>
              <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--lf-muted)]">
                解析
              </div>
              <p className="mt-1 text-[var(--lf-secondary)]">
                {exercise.explanation}
              </p>
            </div>
          )}
          {selfGrade && !result && (
            <div className="pt-2 border-t border-[var(--lf-border)] flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] font-medium text-[var(--lf-muted)] mr-1">
                自评掌握度：
              </span>
              {(
                Object.entries(ratingLabels) as [Attempt["result"], string][]
              ).map(([value, label]) => (
                <Button
                  key={value}
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setResult(value);
                    onAttempt?.({
                      id: `${exercise.id}:${Date.now()}`,
                      exerciseId: exercise.id,
                      answer,
                      result: value,
                    });
                  }}
                >
                  {label}
                </Button>
              ))}
            </div>
          )}
        </div>
        </Collapsible.Panel>
      </Collapsible.Root>
    </form>
  );
}
