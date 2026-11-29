import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Popover } from "@base-ui/react/popover";
import type { Lookup } from "../../curriculum/protocol";
import { ModalSurface, PopoverSurface } from "../../components/ui/Overlay";
import { useIsModalOverlay } from "../../hooks/useMediaQuery";

type LookupBinding =
  | { modal: true; hoverEnabled: boolean; handle: Dialog.Handle<Lookup> }
  | { modal: false; hoverEnabled: boolean; handle: Popover.Handle<Lookup> };

const LookupContext = createContext<LookupBinding | null>(null);

export function LookupProvider({
  locationKey,
  hoverEnabled,
  children,
  renderDetails,
}: {
  locationKey: string;
  hoverEnabled: boolean;
  children: ReactNode;
  renderDetails: (item: Lookup, close: () => void) => ReactNode;
}) {
  const [popover] = useState(() => Popover.createHandle<Lookup>());
  const [dialog] = useState(() => Dialog.createHandle<Lookup>());
  const modal = useIsModalOverlay();

  const binding = useMemo<LookupBinding>(
    () =>
      modal
        ? { modal: true, hoverEnabled, handle: dialog }
        : { modal: false, hoverEnabled, handle: popover },
    [modal, hoverEnabled, dialog, popover],
  );

  useEffect(() => {
    if (modal) dialog.close();
    else popover.close();
  }, [locationKey, modal, popover, dialog]);

  const title = (item: Lookup) =>
    item.kind === "word" ? "词条详情" : "语法详情";

  return (
    <LookupContext.Provider value={binding}>
      {children}
      {modal ? (
        <Dialog.Root handle={dialog}>
          {({ payload }) =>
            payload && (
              <ModalSurface title={title(payload)}>
                {renderDetails(payload, () => dialog.close())}
              </ModalSurface>
            )
          }
        </Dialog.Root>
      ) : (
        <Popover.Root handle={popover}>
          {({ payload }) =>
            payload && (
              <PopoverSurface
                title={title(payload)}
                align="start"
                widthClass="w-[360px]"
              >
                {renderDetails(payload, () => popover.close())}
              </PopoverSurface>
            )
          }
        </Popover.Root>
      )}
    </LookupContext.Provider>
  );
}

export function LookupTrigger({
  item,
  className,
  label,
  lang,
  children,
}: {
  item: Lookup;
  className?: string;
  label?: string;
  lang?: string;
  children: ReactNode;
}) {
  const binding = useContext(LookupContext);
  if (!binding) {
    return (
      <span className={className} lang={lang}>
        {children}
      </span>
    );
  }

  const sharedProps = {
    type: "button" as const,
    className,
    payload: item,
    "aria-label": label,
    lang,
    "data-kind": item.kind,
  };

  if (binding.modal) {
    return (
      <Dialog.Trigger {...sharedProps} handle={binding.handle}>
        {children}
      </Dialog.Trigger>
    );
  }

  return (
    <Popover.Trigger
      {...sharedProps}
      handle={binding.handle}
      openOnHover={binding.hoverEnabled}
      delay={350}
      closeDelay={140}
    >
      {children}
    </Popover.Trigger>
  );
}
