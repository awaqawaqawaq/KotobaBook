import { cn } from "../../lib/utils";
import "./button.css";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "subtle";
export type ButtonSize = "sm" | "md" | "icon";

export function buttonStyles(
  variant: ButtonVariant = "secondary",
  size: ButtonSize = "md",
  className?: string,
) {
  return cn(
    "lf-button",
    variant !== "secondary" && `lf-button-${variant}`,
    size !== "md" && `lf-button-${size}`,
    className,
  );
}
