import { useCallback, useEffect, useState } from "react";

export type AppView = "reader" | "dictionary" | "components";

export interface RouteState {
  view: AppView;
  courseId: string | null;
  lessonId: string | null;
}

function readRouteFromUrl(): RouteState {
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash;
  let view: AppView = "reader";
  if (hash === "#dictionary") view = "dictionary";
  else if (hash === "#components" || /^#(?:component|longform)-/.test(hash))
    view = "components";

  return {
    view,
    courseId: params.get("course"),
    lessonId: params.get("lesson"),
  };
}

export function useRouteState() {
  const [route, setRoute] = useState<RouteState>(readRouteFromUrl);

  useEffect(() => {
    const sync = () => setRoute(readRouteFromUrl());
    window.addEventListener("popstate", sync);
    window.addEventListener("hashchange", sync);
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("hashchange", sync);
    };
  }, []);

  const navigate = useCallback(
    (patch: Partial<RouteState>, options?: { replace?: boolean; scrollTop?: boolean }) => {
      const previous = readRouteFromUrl();
      const next: RouteState = {
        view: patch.view ?? previous.view,
        courseId: patch.courseId !== undefined ? patch.courseId : previous.courseId,
        lessonId: patch.lessonId !== undefined ? patch.lessonId : previous.lessonId,
      };

      const url = new URL(window.location.href);
      if (next.view === "components") url.pathname = "/design";
      url.hash = next.view === "reader" ? "" : next.view;
      if (next.courseId) url.searchParams.set("course", next.courseId);
      else url.searchParams.delete("course");
      if (next.lessonId) url.searchParams.set("lesson", next.lessonId);
      else url.searchParams.delete("lesson");

      if (url.href !== window.location.href) {
        if (options?.replace) {
          window.history.replaceState(null, "", url);
        } else {
          window.history.pushState(null, "", url);
        }
      }

      setRoute(next);
      if (options?.scrollTop !== false) {
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    },
    [],
  );

  return { route, navigate };
}
