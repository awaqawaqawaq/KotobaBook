import "./input.css";
import type { ComponentPropsWithoutRef, KeyboardEvent, ReactNode } from "react";
import { Input as BaseInput } from "@base-ui/react/input";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";

function isImeComposing(event: KeyboardEvent): boolean {
  return event.nativeEvent.isComposing || event.keyCode === 229;
}

export interface TextInputProps extends Omit<
  ComponentPropsWithoutRef<typeof BaseInput>,
  "className"
> {
  leadingIcon?: ReactNode;
  onClear?: () => void;
  className?: string;
  inputClassName?: string;
}

export function TextInput({
  leadingIcon,
  onClear,
  value,
  onKeyDown,
  className,
  inputClassName,
  ...props
}: TextInputProps) {
  const showClear = Boolean(
    onClear && typeof value === "string" && value.length > 0,
  );

  return (
    <div
      className={cn("lf-field relative flex items-center w-full", className)}
    >
      {leadingIcon && (
        <span className="pl-3 text-[var(--lf-muted)] flex items-center pointer-events-none shrink-0">
          {leadingIcon}
        </span>
      )}
      <BaseInput
        value={value}
        onKeyDown={(event) => {
          if (event.key === "Enter" && isImeComposing(event)) {
            event.preventDefault();
            return;
          }
          onKeyDown?.(event);
        }}
        className={cn(
          "w-full min-h-[inherit] bg-transparent text-[15px] text-[var(--lf-text)] placeholder:text-[var(--lf-muted)] outline-none",
          leadingIcon ? "pl-2" : "pl-3",
          onClear ? "pr-8" : "pr-3",
          inputClassName,
        )}
        {...props}
      />
      {onClear && (
        <button
          type="button"
          inert={!showClear}
          aria-hidden={!showClear}
          onClick={onClear}
          aria-label="清空输入"
          className={cn(
            "absolute right-2 p-1 rounded-md text-[var(--lf-muted)] hover:text-[var(--lf-text)] hover:bg-[var(--lf-surface-hover)] transition-[opacity,color,background-color] cursor-pointer",
            !showClear && "opacity-0 pointer-events-none",
          )}
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export interface TextAreaProps extends ComponentPropsWithoutRef<"textarea"> {}

export function TextArea({ className, onKeyDown, ...props }: TextAreaProps) {
  return (
    <textarea
      onKeyDown={(event) => {
        if (event.key === "Enter" && isImeComposing(event)) {
          event.preventDefault();
          return;
        }
        onKeyDown?.(event);
      }}
      className={cn(
        "lf-field w-full px-2.5 py-2 text-[15px] leading-relaxed placeholder:text-[var(--lf-muted)] resize-y",
        "read-only:bg-[var(--lf-surface-subtle)] read-only:text-[var(--lf-secondary)]",
        className,
      )}
      {...props}
    />
  );
}
