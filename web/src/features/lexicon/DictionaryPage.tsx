import { type KeyboardEvent, useEffect, useId, useRef, useState } from "react";
import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { BookOpen, Search } from "lucide-react";
import { TextInput } from "../../components/ui/Input";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "../../components/ui/StateMessage";
import { useDebouncedValue } from "../../hooks/useDebouncedValue";
import {
  fetchDictionaryEntry,
  searchDictionary,
} from "../../lib/api/dictionary";
import { cn } from "../../lib/utils";

import { partOfSpeech } from "./dictionaryLabels";

const PAGE_SIZE = 8;
const ZH_LANG = "zh-CN";

function DictionaryEntryDetail({ id }: { id: number }) {
  const detail = useQuery({
    queryKey: ["dictionary", "entry", id],
    queryFn: ({ signal }) => fetchDictionaryEntry(id, signal),
    retry: false,
    placeholderData: keepPreviousData,
  });

  if (detail.isPending && !detail.data) {
    return <LoadingState message="正在读取词条…" />;
  }
  if (detail.isError) {
    return (
      <ErrorState
        message="读取词条失败。"
        onRetry={() => void detail.refetch()}
      />
    );
  }

  const { entry, labels, source, chineseExportedAt } = detail.data;
  const readings = entry.readings.map(({ text }) => text).join("、");
  const surfaces = entry.surfaces?.map(({ text }) => text).join("、");

  return (
    <div
      className="space-y-5 transition-opacity"
      style={{ opacity: detail.isPlaceholderData ? 0.6 : 1 }}
    >
      <div className="pb-4 border-b border-[var(--lf-border)]">
        <h2
          className="text-[26px] font-bold tracking-tight text-[var(--lf-text)]"
          lang="ja"
        >
          {surfaces || readings}
        </h2>
        {entry.readings.map(reading => (
          <p key={reading.text} className="mt-1 text-[15px] text-[var(--lf-secondary)]">
            {surfaces && <span lang="ja">{reading.text} </span>}
            {reading.noKanji && "仅用假名 "}
            {reading.surfaces?.length && <>对应写法「{reading.surfaces.join("、")}」 </>}
            {reading.info?.map(code => labels[code] ?? code).join(" · ")}
            {reading.priority?.length && <small> 辞典优先级 {reading.priority.join("、")}</small>}
          </p>
        ))}
        {entry.surfaces?.filter(form => form.info?.length || form.priority?.length).map(form => (
          <p key={form.text} className="text-sm text-[var(--lf-muted)]">
            {form.text}　{form.info?.map(code => labels[code] ?? code).join(" · ")}
            {form.priority?.length && <> 辞典优先级 {form.priority.join("、")}</>}
          </p>
        ))}
      </div>

      <ol aria-label="义项" className="space-y-4">
        {entry.senses.map((sense, index) => {
          const codes = [

            ...(sense.fields ?? []),
            ...(sense.misc ?? []),
            ...(sense.dialects ?? []),
          ];
          const tags = codes.map((code) => labels[code] ?? code);
          const restrictions = [
            ...(sense.surfaces ?? []),
            ...(sense.readings ?? []),
          ];
          const chinese =
            sense.glosses?.filter(({ language }) => language === ZH_LANG) ?? [];
          const english =
            sense.glosses?.filter(({ language }) => language === "eng") ?? [];

          return (
            <li key={index} className="flex gap-3">
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[var(--lf-surface-subtle)] font-mono text-[11.5px] font-semibold text-[var(--lf-muted)]">
                {index + 1}
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                {Boolean(sense.pos?.length) && (
                  <p className="text-sm font-semibold text-[var(--lf-navigation-accent)]">
                    {sense.pos?.map(code => partOfSpeech(code, labels)).join(" · ")}
                  </p>
                )}
                {restrictions.length > 0 && (
                  <p className="text-[12.5px] text-[var(--lf-muted)]" lang="ja">
                    限 {restrictions.join("、")}
                  </p>
                )}
                {chinese.length > 0 ? (
                  <div className="space-y-0.5 text-[15px] leading-relaxed text-[var(--lf-text)]">
                    {chinese.map(({ text }, i) => (
                      <p key={i} lang={ZH_LANG}>
                        {text}
                      </p>
                    ))}
                  </div>
                ) : (
                  <p className="text-[13.5px] text-[var(--lf-muted)]">
                    暂无中文释义
                  </p>
                )}

                {english.length > 0 && (
                  <p lang="en" className="text-sm leading-relaxed text-[var(--lf-secondary)]">
                    {english.map(gloss => gloss.text).join("; ")}
                  </p>
                )}
                {sense.refs && sense.refs.length > 0 && (
                  <p
                    className="text-[13px] text-[var(--lf-secondary)]"
                    lang="ja"
                  >
                    参见 {sense.refs.join("、")}
                  </p>
                )}

                {Boolean(sense.antonyms?.length) && (
                  <p className="text-sm text-[var(--lf-secondary)]">反义词　{sense.antonyms?.join("、")}</p>
                )}
                {tags.length > 0 && <p className="text-sm text-[var(--lf-muted)]">{tags.join(" · ")}</p>}
                {sense.info?.map((text, i) => <p key={i} lang="en" className="text-sm italic">{text}</p>)}
              </div>
            </li>
          );
        })}
      </ol>

      <footer className="pt-4 border-t border-[var(--lf-border)] text-[11.5px] text-[var(--lf-muted)]">
        <a
          href="https://www.edrdg.org/wiki/JMdict-EDICT_Dictionary_Project.html"
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-[var(--lf-text)]"
        >
          JMdict © EDRDG
        </a>
        {" · "}版本 {source.releaseId}
        {chineseExportedAt && (
          <>
            {" · "}中文释义{" "}
            <a
              href="https://github.com/tomoshi-app/tomoshi-dict-data"
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-[var(--lf-text)]"
            >
              Tomoshi
            </a>{" "}
            (CC BY-SA 4.0)
          </>
        )}
      </footer>
    </div>
  );
}

export function DictionaryPage() {
  return (
    <main className="mx-auto w-full max-w-[1040px] px-4 sm:px-6 pt-8 pb-20 space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[var(--lf-text)]">
          日语词典
        </h1>
        <p className="text-[14px] text-[var(--lf-muted)]">
          支持汉字、假名和罗马字检索（JMdict + Tomoshi 中文释义）。
        </p>
      </header>
      <DictionarySearch />
    </main>
  );
}

export function DictionarySearch() {
  const [input, setInput] = useState("");
  const debouncedQuery = useDebouncedValue(input.trim(), 220);
  const [viewState, setViewState] = useState<{
    query: string;
    entryId?: number;
  }>({ query: "" });
  const selectedEntryId =
    viewState.query === debouncedQuery ? viewState.entryId : undefined;
  const detailId = useId();
  const detailRef = useRef<HTMLElement>(null);

  const listRef = useRef<HTMLElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const results = useInfiniteQuery({
    queryKey: ["dictionary", "search", debouncedQuery],
    initialPageParam: 0,
    queryFn: ({ signal, pageParam }) =>
      searchDictionary(debouncedQuery, PAGE_SIZE, pageParam, signal),
    getNextPageParam: (page, _pages, offset) =>
      page.hasMore ? offset + page.items.length : undefined,
    enabled: debouncedQuery !== "",
    retry: false,
  });
  const { hasNextPage, isFetching, fetchNextPage, isFetchNextPageError } = results;
  const items = results.data?.pages.flatMap(page => page.items) ?? [];
  const activeEntryId = selectedEntryId ?? items[0]?.entryId;

  function navigateResults(event: KeyboardEvent<HTMLInputElement | HTMLButtonElement>) {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    if (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229 ||
        event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (!items.length || input.trim() !== debouncedQuery) return;
    event.preventDefault();

    const fromButton = event.currentTarget instanceof HTMLButtonElement;
    const current = fromButton ? Number(event.currentTarget.dataset.entryId) : activeEntryId;
    const index = items.findIndex(item => item.entryId === current);
    const next = items[index + (event.key === "ArrowDown" ? 1 : -1)];
    if (!next) return;

    setViewState({ query: debouncedQuery, entryId: next.entryId });
    const list = listRef.current;
    const button = list?.querySelector<HTMLButtonElement>(`[data-entry-id="${next.entryId}"]`);
    if (!list || !button) return;
    if (fromButton) button.focus({ preventScroll: true });
    const row = button.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    if (row.bottom > bounds.bottom) list.scrollTop += row.bottom - bounds.bottom;
    else if (row.top < bounds.top) list.scrollTop += row.top - bounds.top;
  }

  useEffect(() => {
    if (!hasNextPage || isFetching || isFetchNextPageError || !endRef.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void fetchNextPage({ cancelRefetch: false });
    }, { root: listRef.current, rootMargin: "0px 0px 80px" });
    observer.observe(endRef.current);
    return () => observer.disconnect();
  }, [debouncedQuery, hasNextPage, isFetching, isFetchNextPageError, fetchNextPage]);

  return (
    <div className="space-y-5">
      <div className="max-w-lg">
        <TextInput
          type="search"
          onKeyDown={navigateResults}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onClear={() => setInput("")}
          leadingIcon={<Search size={15} />}
          aria-label="搜索日语词典"
          placeholder="输入日语词条，例如 予定、よてい、yotei…"
        />
      </div>

      {!debouncedQuery ? (
        <div className="flex flex-col items-center justify-center gap-2 py-8 text-center">
          <BookOpen size={24} className="text-[var(--lf-muted)]" />
          <p className="text-[14px] text-[var(--lf-muted)]">
            输入日文写法、假名或罗马字开始查词
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-6 md:gap-8 items-start">
          <section
            key={debouncedQuery}
            ref={listRef}
            aria-label="词典搜索结果"
            aria-busy={results.isFetching}
            className="min-w-0 max-h-[45dvh] overflow-y-auto overscroll-contain md:max-h-[70dvh]"
          >
            {results.isPending && !results.data && (
              <LoadingState message="正在查词…" />
            )}
            {results.isError && !isFetchNextPageError && (
              <ErrorState
                message="暂时无法查词，请检查后端是否运行。"
                onRetry={() => void results.refetch()}
              />
            )}
            {results.isSuccess && items.length === 0 && (
              <EmptyState message={`没有找到「${debouncedQuery}」。`} />
            )}
            {results.data && items.length > 0 && (
              <>
                <ul
                  className="space-y-1 transition-opacity"
                >
                  {items.map((item) => {
                    const readings = item.readings.join("、");
                    const word = item.surfaces.join("、") || readings;
                    const isCurrent = activeEntryId === item.entryId;

                    return (
                      <li key={item.entryId}>
                        <button
                          type="button"
                          data-entry-id={item.entryId}
                          onKeyDown={navigateResults}
                          aria-controls={detailId}
                          aria-current={isCurrent || undefined}
                          onClick={() => {
                            setViewState({
                              query: debouncedQuery,
                              entryId: item.entryId,
                            });
                            if (window.innerWidth < 768) {
                              detailRef.current?.scrollIntoView({
                                behavior: "smooth",
                                block: "start",
                              });
                            }
                          }}
                          className={cn(
                            "w-full rounded-md px-3 py-3 text-left transition-colors cursor-pointer",
                            isCurrent
                              ? "bg-[var(--lf-accent-soft)] text-[var(--lf-accent)]"
                              : "hover:bg-[var(--lf-surface-hover)] focus-visible:bg-[var(--lf-surface-hover)] text-[var(--lf-text)]",
                          )}
                        >
                          <div
                            className="flex flex-wrap items-baseline gap-x-2"
                            lang="ja"
                          >
                            <strong className="text-[15px] font-semibold">
                              {word}
                            </strong>
                            {item.surfaces.length > 0 && (
                              <span className="text-[12.5px] text-[var(--lf-muted)]">
                                {readings}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--lf-secondary)] line-clamp-2">
                            {item.gloss?.language === ZH_LANG
                              ? item.gloss.text
                              : "暂无中文释义"}
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                {hasNextPage && <div ref={endRef} aria-hidden="true" className="h-px" />}
                {isFetchNextPageError && (
                  <ErrorState message="后续词条加载失败。" onRetry={() => void fetchNextPage()} />
                )}
              </>
            )}
          </section>

          <section
            id={detailId}
            ref={detailRef}
            aria-label="词条详情"
            className="min-w-0 scroll-mt-[calc(var(--lf-header-h)+16px)] break-words"
          >
            {activeEntryId !== undefined ? (
              <DictionaryEntryDetail id={activeEntryId} />
            ) : null}
          </section>
        </div>
      )}
    </div>
  );
}
