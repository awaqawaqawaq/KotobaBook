import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { Check, Monitor } from "lucide-react";
import { cn } from "../../lib/utils";
import { READING_THEMES, type ThemePreference } from "../../styles/themes";

export function ReadingThemePicker({
  value,
  onChange,
}: {
  value: ThemePreference;
  onChange: (theme: ThemePreference) => void;
}) {
  return (
    <RadioGroup
      aria-label="阅读配色"
      value={value}
      onValueChange={(theme) =>
        onChange(theme as ThemePreference)
      }
      className="space-y-2"
    >
      <Radio.Root
        value="system"
        className={cn(
          "group flex w-full items-center gap-2.5 rounded-md border border-[var(--lf-border)] bg-[var(--lf-surface)] px-3 py-2 text-[13px] font-medium text-[var(--lf-text)] cursor-pointer transition-colors",
          "hover:bg-[var(--lf-surface-hover)] data-[checked]:border-[var(--lf-accent)] data-[checked]:bg-[var(--lf-accent-soft)]",
        )}
      >
        <Monitor size={14.5} className="text-[var(--lf-muted)]" />
        <span className="flex-1 text-left">跟随系统外观</span>
        <Check
          size={14}
          className="text-[var(--lf-accent)] opacity-0 group-data-[checked]:opacity-100 transition-opacity"
        />
      </Radio.Root>

      <div className="grid grid-cols-2 gap-2">
        {READING_THEMES.map((theme) => (
          <Radio.Root
            key={theme.id}
            value={theme.id}
            aria-label={`${theme.name}（${theme.scheme === "dark" ? "暗色" : "亮色"}）`}
            className={cn(
              "group flex flex-col gap-1.5 rounded-md border border-[var(--lf-border)] bg-[var(--lf-surface)] p-2 text-left cursor-pointer transition-all",
              "hover:border-[var(--lf-border-strong)] data-[checked]:border-[var(--lf-accent)] data-[checked]:bg-[var(--lf-accent-soft)]",
            )}
          >
            <div className="flex items-center justify-between gap-1 px-0.5">
              <span className="text-[12.5px] font-semibold text-[var(--lf-text)]">
                {theme.name}
              </span>
              <span className="text-[11px] text-[var(--lf-muted)]">
                {theme.scheme === "dark" ? "暗" : "亮"}
              </span>
            </div>
            <div
              data-theme-preview={theme.id}
              aria-hidden="true"
              className="rounded-[4px] border border-[var(--lf-border)] bg-[var(--lf-canvas)] px-2.5 py-2 text-[12px] leading-relaxed"
            >
              <div className="text-[var(--lf-text)] font-medium" lang="ja">
                <span className="lf-word-trigger">
                  <ruby>
                    疲<rt>つか</rt>
                  </ruby>
                  れた
                </span>
                <span className="lf-grammar-mark ml-0.5">から</span>
              </div>
              <div className="text-[10.5px] text-[var(--lf-secondary)] mt-0.5">
                累了，所以…
              </div>
            </div>
          </Radio.Root>
        ))}
      </div>
    </RadioGroup>
  );
}
