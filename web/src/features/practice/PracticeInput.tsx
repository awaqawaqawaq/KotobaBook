import * as m from "motion/react-m";
import { Checkbox } from "@base-ui/react/checkbox";
import { CheckboxGroup } from "@base-ui/react/checkbox-group";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Check, X } from "lucide-react";
import type {
  Exercise,
  ExerciseAnswer,
  ExerciseOption,
} from "../../curriculum/protocol";
import { Button } from "../../components/ui/Button";
import { TextArea, TextInput } from "../../components/ui/Input";
import { SelectField } from "../../components/ui/SelectField";
import { cn } from "../../lib/utils";

function getOptionStatus(
  exercise: Exercise,
  optionId: string,
  isSelected: boolean,
  submitted: boolean,
): "correct" | "wrong" | "neutral" {
  if (!submitted || exercise.grading.mode === "self") return "neutral";
  switch (exercise.type) {
    case "multiple_select": {
      const accepted = exercise.grading.acceptedAnswers[0] ?? [];
      const shouldSelect = accepted.includes(optionId);
      if (shouldSelect) return "correct";
      if (isSelected && !shouldSelect) return "wrong";
      return "neutral";
    }
    case "matching":
    case "reordering":
      return "neutral";
    default: {
      const isAccepted =
        exercise.grading.acceptedAnswers?.includes(optionId) ?? false;
      if (isAccepted) return "correct";
      if (isSelected && !isAccepted) return "wrong";
      return "neutral";
    }
  }
}

function optionCardClass(status: "correct" | "wrong" | "neutral") {
  return cn(
    "group flex items-center gap-3 w-full rounded-[10px] border px-3.5 py-2.5 text-left text-[14.5px] transition-all duration-150 cursor-pointer select-none",
    "data-[disabled]:cursor-default",
    status === "neutral" && [
      "border-[var(--lf-border)] bg-[var(--lf-surface)] text-[var(--lf-text)]",
      "hover:border-[var(--lf-border-strong)] hover:bg-[var(--lf-surface-hover)]",
      "data-[checked]:border-[var(--lf-accent)] data-[checked]:bg-[var(--lf-accent-soft)]",
    ],
    status === "correct" &&
      "border-[var(--lf-success)]/50 bg-[var(--lf-success-bg)] text-[var(--lf-success)]",
    status === "wrong" &&
      "border-[var(--lf-error)]/50 bg-[var(--lf-error-bg)] text-[var(--lf-error)]",
  );
}

function OptionContent({
  index,
  text,
  status,
}: {
  index: number;
  text: string;
  status: "correct" | "wrong" | "neutral";
}) {
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          "flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[12px] font-semibold transition-colors",
          status === "neutral" &&
            "bg-[var(--lf-surface-subtle)] text-[var(--lf-muted)] group-data-[checked]:bg-[var(--lf-accent)] group-data-[checked]:text-[var(--lf-accent-text)]",
          status === "correct" && "bg-[var(--lf-success)] text-white",
          status === "wrong" && "bg-[var(--lf-error)] text-white",
        )}
      >
        {String.fromCharCode(65 + index)}
      </span>
      <span className="flex-1 leading-snug" lang="ja">
        {text}
      </span>
      <span className="shrink-0 opacity-0 transition-opacity group-data-[checked]:opacity-100">
        {status === "wrong" ? <X size={15} /> : <Check size={15} />}
      </span>
    </>
  );
}

interface ChoiceInputProps {
  options: ExerciseOption[];
  selected: string[];
  onChange: (selected: string[]) => void;
  locked: boolean;
  promptId: string;
}

function MatchingInput({
  prompts,
  options,
  selected,
  onChange,
  locked,
  promptId,
}: ChoiceInputProps & { prompts: ExerciseOption[] }) {
  return (
    <div className="space-y-2.5" role="group" aria-labelledby={promptId}>
      {prompts.map(({ id, text }, index) => {
        const value = selected[index] ?? "";
        return (
          <div
            key={id}
            className="grid sm:grid-cols-[minmax(0,1fr)_220px] items-center gap-2.5 rounded-[10px] border border-[var(--lf-border)] bg-[var(--lf-surface)] p-3"
          >
            <span
              className="text-[15px] font-medium text-[var(--lf-text)]"
              lang="ja"
            >
              {text}
            </span>
            <SelectField
              label={text}
              value={value}
              disabled={locked}
              options={[
                { value: "", label: "选择对应项" },
                ...options.map((option) => ({
                  value: option.id,
                  label: option.text,
                  disabled: option.id !== value && selected.includes(option.id),
                })),
              ]}
              onChange={(choice) =>
                onChange(
                  prompts.map((_, slot) =>
                    slot === index ? choice : (selected[slot] ?? ""),
                  ),
                )
              }
            />
          </div>
        );
      })}
    </div>
  );
}

function ReorderingInput({
  options,
  selected,
  onChange,
  locked,
  promptId,
}: ChoiceInputProps) {
  return (
    <div className="space-y-3" role="group" aria-labelledby={promptId}>
      <ol
        aria-label="已排顺序"
        aria-live="polite"
        className="flex flex-wrap gap-2 min-h-[46px] rounded-[10px] border border-dashed border-[var(--lf-border-strong)] bg-[var(--lf-surface)] p-2.5"
      >
        {options.map((option, index) => {
          const choice = options.find(({ id }) => id === selected[index]);
          return (
            <m.li layout="position" initial={choice ? { opacity: 0 } : false} animate={{ opacity: 1 }}
              key={choice ? "choice-" + choice.id : "slot-" + option.id}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[14px]",
                choice
                  ? "bg-[var(--lf-accent-soft)] text-[var(--lf-accent)] font-medium"
                  : "bg-[var(--lf-surface-subtle)] text-[var(--lf-muted)]",
              )}
            >
              <span
                className="font-mono text-[11px] opacity-70"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <span lang={choice ? "ja" : undefined}>
                {choice ? choice.text : "空位"}
              </span>
            </m.li>
          );
        })}
      </ol>
      <div className="flex flex-wrap gap-2" role="group" aria-label="句子片段">
        {options.map(({ id, text }) => {
          const picked = selected.includes(id);
          return (
            <Button
              key={id}
              type="button"
              variant="secondary"
              size="sm"
              disabled={locked}
              aria-pressed={picked}
              onClick={() =>
                onChange(
                  picked
                    ? selected.filter((item) => item !== id)
                    : [...selected, id],
                )
              }
            >
              <span lang="ja">{text}</span>
              <X size={12.5} aria-hidden="true" className={cn("transition-opacity", !picked && "opacity-0")} />
            </Button>
          );
        })}
      </div>
    </div>
  );
}

export function PracticeInput({
  exercise,
  answer,
  onChange,
  locked,
  promptId,
}: {
  exercise: Exercise;
  answer: ExerciseAnswer;
  onChange: (answer: ExerciseAnswer) => void;
  locked: boolean;
  promptId: string;
}) {
  const selected = Array.isArray(answer) ? answer : [];
  const text = typeof answer === "string" ? answer : "";

  switch (exercise.type) {
    case "multiple_select":
      return (
        <CheckboxGroup
          aria-labelledby={promptId}
          className="grid gap-2"
          value={selected}
          disabled={locked}
          onValueChange={onChange}
        >
          {exercise.options.map((option, index) => {
            const status = getOptionStatus(
              exercise,
              option.id,
              selected.includes(option.id),
              locked,
            );
            return (
              <Checkbox.Root
                key={option.id}
                value={option.id}
                className={optionCardClass(status)}
              >
                <OptionContent
                  index={index}
                  text={option.text}
                  status={status}
                />
              </Checkbox.Root>
            );
          })}
        </CheckboxGroup>
      );
    case "matching":
      return (
        <MatchingInput
          prompts={exercise.prompts}
          options={exercise.options}
          selected={selected}
          onChange={onChange}
          locked={locked}
          promptId={promptId}
        />
      );
    case "reordering":
      return (
        <ReorderingInput
          options={exercise.options}
          selected={selected}
          onChange={onChange}
          locked={locked}
          promptId={promptId}
        />
      );
  }

  if (exercise.options) {
    return (
      <RadioGroup
        aria-labelledby={promptId}
        className="grid gap-2"
        value={text}
        disabled={locked}
        onValueChange={onChange}
      >
        {exercise.options.map((option, index) => {
          const status = getOptionStatus(
            exercise,
            option.id,
            text === option.id,
            locked,
          );
          return (
            <Radio.Root
              key={option.id}
              value={option.id}
              className={optionCardClass(status)}
            >
              <OptionContent index={index} text={option.text} status={status} />
            </Radio.Root>
          );
        })}
      </RadioGroup>
    );
  }

  if (exercise.grading.mode === "self") {
    return (
      <TextArea
        aria-labelledby={promptId}
        placeholder="写下你的日语表达…"
        lang="ja"
        value={text}
        readOnly={locked}
        rows={3}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }

  return (
    <TextInput
      aria-labelledby={promptId}
      placeholder="输入日语答案…"
      lang="ja"
      value={text}
      readOnly={locked}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
