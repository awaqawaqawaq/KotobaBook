import * as m from "motion/react-m";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { indexContent } from "../curriculum/contentIndex";
import type { Lesson, LessonSummary } from "../curriculum/protocol";
import { Button } from "../components/ui/Button";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../components/ui/StateMessage";
import { DictionaryPage } from "../features/lexicon/DictionaryPage";
import { LookupProvider } from "../features/lookup/LookupContext";
import { LookupDetails } from "../features/lookup/LookupDetails";
import type { Attempt } from "../features/practice/PracticeCard";
import { ReaderPage } from "../features/reader/ReaderPage";
import { ReadingSettingsPopover } from "../features/reader/ReadingSettingsPopover";
import { useSyncReadingTheme } from "../hooks/useReadingTheme";
import { useRouteState, type AppView } from "../hooks/useRouteState";
import {
  fetchCourseOutline,
  fetchCourses,
  fetchLesson,
} from "../lib/api/curriculum";
import {
  loadPreferences,
  savePreferences,
  type ReadingPreferences,
} from "../lib/preferences";
import {
  loadSampleCurriculum,
  type SampleCurriculumBundle,
} from "../lib/sampleCurriculum";
import "./header.css";

const ComponentGallery = lazy(
  () => import("../features/components/ComponentGallery"),
);

const NAV_TABS: readonly { value: AppView; label: string }[] = [
  { value: "reader", label: "阅读器" },
  { value: "dictionary", label: "词典" },
  { value: "components", label: "组件" },
];

export default function App() {
  const { route, navigate } = useRouteState();
  const [preferences, setPreferences] =
    useState<ReadingPreferences>(loadPreferences);
  useSyncReadingTheme(preferences);

  const [headerVisible, setHeaderVisible] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 1024px)");
    let lastY = Math.max(0, window.scrollY);
    let touchY = 0;
    function scroll() {
      const y = Math.max(0, window.scrollY);
      if (Math.abs(y - lastY) < 6 && y !== 0) return;
      if (y !== lastY) setHeaderVisible(y < lastY);
      lastY = y;
    }
    // Short pages can receive a scroll gesture without changing scrollY.
    function wheel(event: WheelEvent) {
      if (window.scrollY <= 0 && Math.abs(event.deltaY) >= 6) {
        setHeaderVisible(event.deltaY < 0);
      }
    }
    function touchStart(event: TouchEvent) {
      touchY = event.touches[0].clientY;
    }
    function touchMove(event: TouchEvent) {
      const distance = event.touches[0].clientY - touchY;
      if (window.scrollY <= 0 && Math.abs(distance) > 16) setHeaderVisible(distance > 0);
    }
    function unsubscribe() {
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("wheel", wheel);
      window.removeEventListener("touchstart", touchStart);
      window.removeEventListener("touchmove", touchMove);
    }
    function sync() {
      unsubscribe();
      setHeaderVisible(false);
      lastY = Math.max(0, window.scrollY);
      if (!media.matches) return;
      const passive = { passive: true };
      window.addEventListener("scroll", scroll, passive);
      window.addEventListener("wheel", wheel, passive);
      window.addEventListener("touchstart", touchStart, passive);
      window.addEventListener("touchmove", touchMove, passive);
    }
    sync();
    media.addEventListener("change", sync);
    return () => {
      unsubscribe();
      media.removeEventListener("change", sync);
    };
  }, [route.view]);

  const [completedIds, setCompletedIds] = useState<string[]>([]);
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [, setAttempts] = useState<Attempt[]>([]);

  // Optional lazy-loaded sample curriculum fallback when backend is unavailable
  const [sampleBundle, setSampleBundle] =
    useState<SampleCurriculumBundle | null>(null);
  const [sampleLessonId, setSampleLessonId] = useState<string | null>(null);
  const isSampleMode = sampleBundle !== null;

  const updatePreferences = useCallback((next: ReadingPreferences) => {
    setPreferences(next);
    savePreferences(next);
  }, []);

  const coursesQuery = useQuery({
    queryKey: ["curriculum", "courses"],
    queryFn: ({ signal }) => fetchCourses(signal),
    enabled: !isSampleMode && !route.courseId,
    retry: false,
  });

  const activeCourseId = route.courseId || coursesQuery.data?.[0]?.id;

  const outlineQuery = useQuery({
    queryKey: ["curriculum", "course", activeCourseId],
    queryFn: ({ signal }) => fetchCourseOutline(activeCourseId!, signal),
    enabled: !isSampleMode && Boolean(activeCourseId),
    retry: false,
  });

  const publishedLessons = useMemo(
    () => outlineQuery.data?.units.flatMap((u) => u.lessons) ?? [],
    [outlineQuery.data],
  );

  const activeLessonId = useMemo(
    () =>
      (
        publishedLessons.find((l) => l.id === route.lessonId) ??
        publishedLessons[0]
      )?.id,
    [publishedLessons, route.lessonId],
  );

  const lessonQuery = useQuery({
    queryKey: ["curriculum", "lesson", activeLessonId],
    queryFn: ({ signal }) => fetchLesson(activeLessonId!, signal),
    enabled:
      route.view === "reader" && !isSampleMode && Boolean(activeLessonId),
    placeholderData: keepPreviousData,
    retry: false,
  });

  const publishedContent = useMemo(
    () => (lessonQuery.data ? indexContent(lessonQuery.data) : undefined),
    [lessonQuery.data],
  );

  const activeSampleLesson = useMemo(() => {
    if (!sampleBundle) return undefined;
    return (
      sampleBundle.lessons.find((l) => l.id === sampleLessonId) ??
      sampleBundle.lessons[0]
    );
  }, [sampleBundle, sampleLessonId]);

  const lesson = isSampleMode ? activeSampleLesson : lessonQuery.data?.lesson;
  const outline = isSampleMode ? sampleBundle.outline : outlineQuery.data;
  const content = isSampleMode ? sampleBundle.content : publishedContent;

  const errorQuery = [coursesQuery, outlineQuery, lessonQuery].find(
    (q) => q.isError && !q.data,
  );
  const isEmptyCourse =
    (coursesQuery.isSuccess && !activeCourseId) ||
    (outlineQuery.isSuccess && !activeLessonId);

  useEffect(() => {
    if (route.view === "reader" && lesson?.title) {
      document.title = `${lesson.title} · KotobaBook`;
    } else if (route.view === "dictionary") {
      document.title = "日语词典 · KotobaBook";
    } else if (route.view === "components") {
      document.title = "组件预览 · KotobaBook";
    } else {
      document.title = "KotobaBook · 日语表达与语法";
    }
  }, [route.view, lesson?.title]);

  const handleSelectLesson = useCallback(
    (selected: LessonSummary) => {
      if (isSampleMode) {
        setSampleLessonId(selected.id);
        navigate({ view: "reader" });
      } else {
        navigate({ view: "reader", lessonId: selected.id });
      }
    },
    [isSampleMode, navigate],
  );

  const handleEnterSampleMode = useCallback(
    async (initialLessonId?: string) => {
      const bundle = await loadSampleCurriculum();
      setSampleBundle(bundle);
      setSampleLessonId(initialLessonId ?? bundle.lessons[0]?.id ?? null);
      navigate({ view: "reader" });
    },
    [navigate],
  );

  const handleExitSampleMode = useCallback(() => {
    setSampleBundle(null);
    setSampleLessonId(null);
    navigate({ view: "reader" });
  }, [navigate]);

  const handleToggleComplete = useCallback((current: Lesson) => {
    setCompletedIds((prev) =>
      prev.includes(current.id)
        ? prev.filter((id) => id !== current.id)
        : [...prev, current.id],
    );
  }, []);

  const handleToggleBookmark = useCallback((id: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  const handleRecordAttempt = useCallback((attempt: Attempt) => {
    setAttempts((prev) => [attempt, ...prev]);
  }, []);

  return (
    <LookupProvider
      locationKey={`${route.view}:${lesson?.id ?? ""}`}
      hoverEnabled={preferences.hoverLookup}
      renderDetails={(item, close) =>
        content ? (
          <LookupDetails
            item={item}
            content={content}
            sources={
              isSampleMode && sampleBundle
                ? sampleBundle.lessons.filter((l) =>
                    l.knowledgeRefs.some(
                      (ref) => ref.id === item.id && ref.kind === item.kind,
                    ),
                  )
                : lesson
                  ? [lesson]
                  : []
            }
            bookmarked={bookmarkedIds.includes(item.id)}
            onBookmark={() => handleToggleBookmark(item.id)}
            onSelectLesson={(selected) => {
              close();
              handleSelectLesson(selected);
            }}
          />
        ) : null
      }
    >
      <div className="min-h-dvh flex flex-col bg-[var(--lf-canvas)] text-[var(--lf-text)]">
        <header data-app-header data-visible={headerVisible} className="lf-app-header">
          <div className="lf-app-toolbar">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => navigate({ view: "reader" })}
                className="cursor-pointer text-[16px] md:text-[21px] font-bold leading-none tracking-[-0.065em]"
              >
                KotobaBook
              </button>
            </div>

            <nav aria-label="主导航" className="lf-app-nav">
              {NAV_TABS.map(({ value, label }) => {
                const active = route.view === value;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-current={active ? "page" : undefined}
                    onClick={() => navigate({ view: value })}
                  >
                    {label}
                    {active && (
                      <m.span
                        layoutId="app-nav-indicator"
                        aria-hidden="true"
                        className="lf-nav-indicator"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="lf-toolbar-actions flex items-center justify-end gap-0.5 md:gap-2">
              <ReadingSettingsPopover
                preferences={preferences}
                onChange={updatePreferences}
              />
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <div className="flex-1">
          {route.view === "reader" && (
            <main aria-busy={!isSampleMode && lessonQuery.isFetching}>
              {lesson && outline && content ? (
                <ReaderPage
                  lesson={lesson}
                  outline={outline}
                  content={content}
                  completedIds={completedIds}
                  onSelectLesson={handleSelectLesson}
                  onToggleComplete={handleToggleComplete}
                  onAttempt={handleRecordAttempt}
                  isSampleMode={isSampleMode}
                  onReturnToPublished={
                    isSampleMode ? handleExitSampleMode : undefined
                  }
                />
              ) : (
                <div className="mx-auto max-w-[680px] px-4 py-16">
                  {errorQuery ? (
                    <ErrorState
                      message="无法连接到教材服务，请确认后端 API 正在运行，或先载入内置示例教材体验。"
                      onRetry={() => void errorQuery.refetch()}
                      action={
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => void handleEnterSampleMode()}
                        >
                          载入示例教材
                        </Button>
                      }
                    />
                  ) : isEmptyCourse ? (
                    <EmptyState
                      message="当前尚未导入正式教材。"
                      action={
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => void handleEnterSampleMode()}
                        >
                          浏览内置示例教材
                        </Button>
                      }
                    />
                  ) : (
                    <LoadingState message="正在读取教材…" />
                  )}
                </div>
              )}
            </main>
          )}

          {route.view === "dictionary" && <DictionaryPage />}
          {route.view === "components" && (
            <Suspense fallback={<LoadingState message="正在载入组件预览…" />}>
              <ComponentGallery
                outline={outline}
                currentLessonId={
                  isSampleMode ? activeSampleLesson?.id : activeLessonId
                }
                onSelectLesson={handleSelectLesson}
                preferences={preferences}
                onChangePreferences={updatePreferences}
                onSelectSampleLesson={(selected) =>
                  void handleEnterSampleMode(selected.id)
                }
              />
            </Suspense>
          )}
        </div>
      </div>
    </LookupProvider>
  );
}
