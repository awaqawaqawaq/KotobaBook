import "./overlay.css";
import { useState, type ReactNode } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Popover } from "@base-ui/react/popover";
import {
  buttonStyles,
  type ButtonSize,
  type ButtonVariant,
} from "./buttonStyles";
import { X } from "lucide-react";
import { useIsModalOverlay } from "../../hooks/useMediaQuery";
import { cn } from "../../lib/utils";

interface SurfaceProps {
  title: string;
  children: ReactNode;
  align?: "start" | "center" | "end";
  widthClass?: string;
}

export function ModalSurface({ title, children }: SurfaceProps) {
  return (
    <Dialog.Portal>
      <Dialog.Backdrop className="lf-modal-backdrop fixed inset-0 z-40 bg-[var(--lf-overlay)]" />
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
        <Dialog.Popup className="lf-modal-popup lf-overlay-surface pointer-events-auto flex flex-col w-full max-w-[420px] max-h-[min(480px,78dvh)]">
          <div className="lf-overlay-heading">
            <Dialog.Title>{title}</Dialog.Title>
            <Dialog.Close
              aria-label={`关闭${title}`}
              className={buttonStyles("ghost", "icon")}
            >
              <X size={16} />
            </Dialog.Close>
          </div>
          <div className="lf-overlay-body">{children}</div>
        </Dialog.Popup>
      </div>
    </Dialog.Portal>
  );
}

export function PopoverSurface({
  title,
  children,
  align = "end",
  widthClass = "w-[340px]",
}: SurfaceProps) {
  return (
    <Popover.Portal>
      <Popover.Positioner
        align={align}
        sideOffset={7}
        collisionPadding={12}
        className="z-40"
      >
        <Popover.Popup
          className={cn(
            "lf-popover-popup lf-overlay-surface lf-popover-surface flex flex-col",
            widthClass,
          )}
        >
          <div className="lf-overlay-heading">
            <Popover.Title>{title}</Popover.Title>
            <Popover.Close
              aria-label={`关闭${title}`}
              className={buttonStyles("ghost", "icon")}
            >
              <X size={16} />
            </Popover.Close>
          </div>
          <div className="lf-overlay-body">{children}</div>
        </Popover.Popup>
      </Popover.Positioner>
    </Popover.Portal>
  );
}

export function Overlay({
  title,
  label,
  trigger,
  variant,
  size,
  className,
  disabled,
  align = "end",
  widthClass,
  children,
}: {
  title: string;
  label?: string;
  trigger: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  disabled?: boolean;
  align?: "start" | "center" | "end";
  widthClass?: string;
  children: (close: () => void) => ReactNode;
}) {
  const modal = useIsModalOverlay();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const triggerProps = {
    type: "button" as const,
    className: buttonStyles(variant, size, className),
    disabled,
    "aria-label": label,
  };

  if (modal) {
    return (
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger {...triggerProps}>{trigger}</Dialog.Trigger>
        <ModalSurface title={title}>{children(close)}</ModalSurface>
      </Dialog.Root>
    );
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger {...triggerProps}>{trigger}</Popover.Trigger>
      <PopoverSurface title={title} align={align} widthClass={widthClass}>
        {children(close)}
      </PopoverSurface>
    </Popover.Root>
  );
}
