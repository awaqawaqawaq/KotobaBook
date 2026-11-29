import "./gallery.css";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Collapsible } from "@base-ui/react/collapsible";
import { useQuery } from "@tanstack/react-query";
import { Link2, PanelLeft, Settings2 } from "lucide-react";
import { buttonStyles } from "../../components/ui/buttonStyles";
import { Button } from "../../components/ui/Button";
import { TextInput } from "../../components/ui/Input";
import { Overlay } from "../../components/ui/Overlay";
import { ErrorState, LoadingState } from "../../components/ui/StateMessage";
import { flattenBlocks } from "../../curriculum/contentIndex";
import type { ContentBlock, CourseOutline, LessonSummary } from "../../curriculum/protocol";
import type { ReadingPreferences } from "../../lib/preferences";
import { loadSampleCurriculum } from "../../lib/sampleCurriculum";
import { DictionarySearch } from "../lexicon/DictionaryPage";
import { LookupProvider } from "../lookup/LookupContext";
import { LookupDetails } from "../lookup/LookupDetails";
import { AnchoredBlock, BlockRenderer } from "../reader/blocks/BlockRenderer";
import { CourseSidebar } from "../reader/CourseSidebar";
import { ReadingThemePicker } from "../reader/ReadingThemePicker";
import { longform } from "./longform";
import { additionalExercises, practiceExamples } from "./practiceExamples";

const blockGroups = [
  { id: "text", title: "正文与标注", examples: [
    ["heading", "小节标题"], ["prose", "富文本正文"],
    ["example", "注音例句"], ["passage", "阅读段落"],
  ] },
  { id: "knowledge", title: "知识组织", examples: [
    ["grammar_card", "语法卡"], ["word_card", "词卡"], ["vocabulary_group", "词汇组"],
    ["comparison", "语气对照"], ["table", "接续表"],
  ] },
  { id: "layout", title: "强调与布局", examples: [
    ["callout", "学习提示"], ["summary", "课末总结"],
    ["columns", "多列"], ["accordion", "折叠区"],
  ] },
] as const satisfies readonly {
  id: string;
  title: string;
  examples: readonly (readonly [ContentBlock["type"], string])[];
}[];

const sections = [
  { id: "controls", title: "按钮与弹层" },
  { id: "themes", title: "阅读配色" },
  ...blockGroups,
  { id: "practice", title: "练习与反馈" },
  { id: "longform", title: "长文排版" },
  { id: "navigation", title: "课程目录" },
  { id: "dictionary", title: "词典查询" },
];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className="lf-gallery-section" id={`component-${id}`}>
      <h2 className="lf-section-heading">{title}</h2>
      {children}
    </section>
  );
}

function ControlExamples() {
  const [selected, setSelected] = useState(false);
  const [text, setText] = useState("");

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" aria-pressed={selected} onClick={() => setSelected(!selected)}>
          {selected ? "已选中" : "主要按钮"}
        </Button>
        <Button disabled>已禁用</Button>
        <Button loading>加载中</Button>
        <Overlay
          title="弹层示例"
          trigger={<><Settings2 size={15} aria-hidden="true" />打开弹层</>}
        >
          {(close) => (
            <div className="space-y-3">
              <p>可以按 Esc、点击外部或用下面的按钮关闭。</p>
              <Button size="sm" onClick={close}>关闭示例</Button>
            </div>
          )}
        </Overlay>
      </div>
      <TextInput
        aria-label="输入框示例"
        placeholder="输入文字试试"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onClear={() => setText("")}
        className="max-w-[320px]"
      />
    </div>
  );
}

export default function ComponentGallery({
  outline, currentLessonId, onSelectLesson,
  preferences,
  onChangePreferences,
  onSelectSampleLesson,
}: {
  outline?: CourseOutline;
  currentLessonId?: string;
  onSelectLesson: (lesson: LessonSummary) => void;
  preferences: ReadingPreferences;
  onChangePreferences: (preferences: ReadingPreferences) => void;
  onSelectSampleLesson: (lesson: LessonSummary) => void;
}) {
  const sample = useQuery({
    queryKey: ["curriculum", "component-samples"],
    queryFn: loadSampleCurriculum,
    staleTime: Infinity,
  });
  const bundle = sample.data;
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const blocks = useMemo(
    () => flattenBlocks(bundle?.lessons.flatMap((lesson) => lesson.blocks) ?? []),
    [bundle],
  );
  const content = useMemo(() => bundle && ({
    ...bundle.content,
    exercises: new Map([
      ...bundle.content.exercises,
      ...additionalExercises.map((exercise) => [exercise.id, exercise] as const),
    ]),
  }), [bundle]);

  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id !== "components") {
      document.getElementById(id)?.scrollIntoView({ behavior: "instant" });
    }
  }, [bundle]);

  return (
    <main id="components" className="lf-gallery">
      <header>
        <h1 className="lf-reading-title">组件预览</h1>
        <nav className="lf-gallery-nav" aria-label="组件分组">
          {sections.map(({ id, title }) => (
            <a key={id} href={`#component-${id}`}>{title}</a>
          ))}
        </nav>
      </header>

      <Section id="controls" title="按钮与弹层"><ControlExamples /></Section>
      <Section id="themes" title="阅读配色">
        <ReadingThemePicker
          value={preferences.theme}
          onChange={(theme) => onChangePreferences({ ...preferences, theme })}
        />
      </Section>

      {bundle && content ? (
        <LookupProvider
          locationKey="components"
          hoverEnabled={preferences.hoverLookup}
          renderDetails={(item, close) => (
            <LookupDetails
              item={item}
              content={content}
              sources={bundle.lessons.filter((lesson) =>
                lesson.knowledgeRefs.some((ref) => ref.id === item.id && ref.kind === item.kind)
              )}
              bookmarked={bookmarks.includes(item.id)}
              onBookmark={() => setBookmarks((previous) =>
                previous.includes(item.id)
                  ? previous.filter((id) => id !== item.id)
                  : [...previous, item.id]
              )}
              onSelectLesson={(lesson) => {
                close();
                onSelectSampleLesson(lesson);
              }}
            />
          )}
        >
          {blockGroups.map(({ id, title, examples }) => (
            <Section key={id} id={id} title={title}>
              {examples.map(([type, label]) => {
                const source = blocks.find((block) => block.type === type);
                if (!source) return null;
                const example = source.type === "prose"
                  ? { ...source, markdown: source.markdown.replaceAll("](#formation)", "](#component-table)") }
                  : source;
                return (
                  <div className="lf-gallery-specimen" key={type} id={`component-${type}`}>
                    <p className="lf-gallery-label">
                      {label}
                      <a href={`#component-${type}`} aria-label={`${label}的链接`}>
                        <Link2 size={14} aria-hidden="true" />
                      </a>
                    </p>
                    <div className="min-w-0"><BlockRenderer block={example} content={content} /></div>
                  </div>
                );
              })}
            </Section>
          ))}

          <Section id="practice" title="练习与反馈">
            <nav className="lf-gallery-nav" aria-label="练习题型">
              {practiceExamples.map(({ label, block }) => (
                <a key={block.id} href={`#${block.id}`}>{label}</a>
              ))}
            </nav>
            {practiceExamples.map(({ block }) => (
              <AnchoredBlock key={block.id} block={block} content={content} />
            ))}
          </Section>

          <Section id="longform" title="长文排版">
            <article aria-labelledby="lf-longform-title">
              <h3 id="lf-longform-title" className="lf-reading-title">
                从「から」到「ので」：理由从句怎么读
              </h3>
              {longform.map((block) => (
                <AnchoredBlock key={block.id} block={block} content={content} />
              ))}
            </article>
          </Section>

          <Section id="navigation" title="课程目录">
            <Collapsible.Root open={directoryOpen} onOpenChange={setDirectoryOpen}>
              <Collapsible.Trigger className={buttonStyles()}>
                <PanelLeft size={16} aria-hidden="true" />目录
              </Collapsible.Trigger>
              <Collapsible.Panel className="lf-collapsible-panel max-w-sm">
                <div className="pt-3">
                  <CourseSidebar
                    picker
                    units={(outline ?? bundle.outline).units}
                    currentLessonId={currentLessonId}
                    completedIds={[]}
                    onSelectLesson={(lesson) => {
                      setDirectoryOpen(false);
                      (outline ? onSelectLesson : onSelectSampleLesson)(lesson);
                    }}
                  />
                </div>
              </Collapsible.Panel>
            </Collapsible.Root>
          </Section>
        </LookupProvider>
      ) : sample.isError ? (
        <ErrorState message="组件样例载入失败。" onRetry={() => void sample.refetch()} />
      ) : (
        <LoadingState message="正在载入教材组件样例…" />
      )}

      <Section id="dictionary" title="词典查询">
        <DictionarySearch />
        <a className={buttonStyles("subtle", "sm", "mt-3")} href="#dictionary">打开日语词典</a>
      </Section>
    </main>
  );
}
