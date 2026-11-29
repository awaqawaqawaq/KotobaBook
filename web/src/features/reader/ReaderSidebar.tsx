import { useState, type ComponentProps } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { PanelLeft } from "lucide-react";
import { buttonStyles } from "../../components/ui/buttonStyles";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { CourseSidebar } from "./CourseSidebar";
import "./reader-sidebar.css";

export function ReaderSidebar(props: ComponentProps<typeof CourseSidebar>) {
  const desktop = useMediaQuery("(min-width: 1024px)");
  return <DirectoryDisclosure key={desktop ? "sidebar" : "inline"} desktop={desktop} {...props} />;
}

function DirectoryDisclosure({ desktop, ...props }: ComponentProps<typeof CourseSidebar> & { desktop: boolean }) {
  const [open, setOpen] = useState(desktop);

  return (
    <aside className="lf-reader-directory" aria-label="课程章节">
      <Collapsible.Root open={open} onOpenChange={setOpen}>
        <Collapsible.Trigger className={buttonStyles("ghost", "sm")}>
          <PanelLeft size={16} aria-hidden="true" />课程目录
        </Collapsible.Trigger>
        <Collapsible.Panel className="lf-collapsible-panel">
          <CourseSidebar {...props} picker onSelectLesson={(lesson) => {
            if (!desktop) setOpen(false);
            props.onSelectLesson(lesson);
          }} />
        </Collapsible.Panel>
      </Collapsible.Root>
    </aside>
  );
}
