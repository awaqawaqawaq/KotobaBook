import { Switch as BaseSwitch } from "@base-ui/react/switch";
import { cn } from "../../lib/utils";

export function SwitchRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
}: {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block text-[13.5px] font-medium text-[var(--lf-text)] cursor-pointer select-none"
        >
          {label}
        </label>
        {description && (
          <p className="text-[12px] text-[var(--lf-muted)] mt-0.5 leading-snug">
            {description}
          </p>
        )}
      </div>
      <BaseSwitch.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        className={cn(
          "relative inline-flex h-[22px] w-[38px] shrink-0 items-center rounded-full p-0.5 cursor-pointer",
          "border border-transparent transition-colors duration-150 ease-out",
          "bg-[var(--lf-border-strong)] data-[checked]:bg-[var(--lf-accent)]",
        )}
      >
        <BaseSwitch.Thumb
          className={cn(
            "block h-[16px] w-[16px] rounded-full bg-white shadow-sm",
            "transition-transform duration-150 ease-out data-[checked]:translate-x-[16px]",
          )}
        />
      </BaseSwitch.Root>
    </div>
  );
}
