import { useEffect, useRef, useState } from "react";

export interface SectionLink {
  id: string;
  label: string;
}

export interface ReadingPosition {
  active: string;
  percent: number;
}

export function useReadingPosition(links: readonly SectionLink[]) {
  const progressRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<ReadingPosition>({
    active: "lesson-top",
    percent: 0,
  });

  useEffect(() => {
    const article = document.getElementById("lesson-top");
    if (!article) return;

    const validAnchors = links
      .map(({ id }) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    const header = document.querySelector<HTMLElement>("[data-app-header]");

    let rafId: number | null = null;

    const compute = () => {
      const scrollY = window.scrollY || document.documentElement.scrollTop;
      const top = header?.getBoundingClientRect().bottom ?? 56;
      const { top: articleTop, bottom, height } = article.getBoundingClientRect();

      if (scrollY <= 6) {
        progressRef.current?.style.setProperty("transform", "scaleX(0)");
        setPosition((prev) =>
          prev.active === "lesson-top" && prev.percent === 0
            ? prev
            : { active: "lesson-top", percent: 0 },
        );
        return;
      }

      const isAtBottom =
        bottom <= window.innerHeight + 32 ||
        window.innerHeight + scrollY >= document.documentElement.scrollHeight - 24;

      const travel = height - (window.innerHeight - top);
      const fraction = isAtBottom
        ? 1
        : Math.min(1, Math.max(0, (top - articleTop) / Math.max(1, travel)));
      progressRef.current?.style.setProperty("transform", `scaleX(${fraction})`);
      const percent = Math.round(fraction * 100);

      let active = "lesson-top";
      if (isAtBottom && validAnchors.length > 0) {
        active = validAnchors[validAnchors.length - 1].id;
      } else {
        const readingLine = top + window.innerHeight * 0.28;
        const current = validAnchors.findLast(
          (el) => el.getBoundingClientRect().top <= readingLine,
        );
        active = current?.id ?? "lesson-top";
      }

      setPosition((prev) =>
        prev.active === active && prev.percent === percent
          ? prev
          : { active, percent },
      );
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        compute();
      });
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(article);

    compute();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });

    return () => {
      observer.disconnect();
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [links]);

  return { ...position, progressRef };
}
