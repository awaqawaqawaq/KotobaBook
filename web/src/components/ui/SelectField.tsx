import "./overlay.css";
import { buttonStyles } from "./buttonStyles";
import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "../../lib/utils";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export function SelectField({
  label,
  value,
  options,
  disabled,
  className,
  onChange,
}: {
  label: string;
  value: string;
  options: SelectOption[];
  disabled?: boolean;
  className?: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select.Root
      items={options}
      value={value}
      disabled={disabled}
      onValueChange={(next) => {
        if (next !== null) onChange(next);
      }}
    >
      <Select.Trigger
        aria-label={label}
        className={cn(
          buttonStyles(),
          "group w-full justify-between",
          className,
        )}
      >
        <Select.Value className="truncate" />
        <ChevronDown
          size={14}
          className="text-[var(--lf-muted)] shrink-0 transition-transform duration-150 group-aria-expanded:rotate-180"
          aria-hidden="true"
        />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner
          sideOffset={4}
          align="start"
          alignItemWithTrigger={false}
          className="z-50"
        >
          <Select.Popup className="lf-popover-popup lf-overlay-surface min-w-[var(--anchor-width)] max-h-[280px] overflow-y-auto p-1">
            {options.map((option) => (
              <Select.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className={cn(
                  "flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13.5px] text-[var(--lf-text)] cursor-pointer outline-none select-none",
                  "data-[highlighted]:bg-[var(--lf-surface-hover)] data-[selected]:text-[var(--lf-accent)] data-[selected]:font-medium",
                  "data-[disabled]:opacity-40 data-[disabled]:pointer-events-none",
                )}
              >
                <Select.ItemText>{option.label}</Select.ItemText>
                <Select.ItemIndicator>
                  <Check size={14} />
                </Select.ItemIndicator>
              </Select.Item>
            ))}
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  );
}
