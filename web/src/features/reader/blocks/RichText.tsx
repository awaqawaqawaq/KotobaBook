import { useMemo, type ReactNode } from "react";
import type { Paragraph, PhrasingContent, Root } from "mdast";
import { CornerDownRight } from "lucide-react";
import { toString } from "mdast-util-to-string";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkCjkFriendly from "remark-cjk-friendly/parseOnly";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import { visit } from "unist-util-visit";
import type { ContentIndex } from "../../../curriculum/protocol";
import { LookupTrigger } from "../../lookup/LookupContext";
import { ContentTable, TableCellContent } from "./TeachingTable";
import { shouldStackTable } from "./tableLayout";

function dialogueTurns(paragraph: Paragraph): Paragraph[] {
  const lines: PhrasingContent[][] = [[]];
  for (const node of paragraph.children) {
    if (node.type === "break") lines.push([]);
    else lines[lines.length - 1].push(node);
  }
  const count = lines.length / 2;
  if (!Number.isInteger(count) || count < 2) return [paragraph];

  const turns = lines.map(([first, ...rest]) => {
    const match = first?.type === "text" && /^([A-Z])[　 ]+/.exec(first.value);
    if (!match || first.type !== "text") return null;
    return {
      speaker: match[1],
      words: [{ ...first, value: first.value.slice(match[0].length) }, ...rest],
    };
  });

  const result: Paragraph[] = [];
  for (let i = 0; i < count; i++) {
    const ja = turns[i];
    const zh = turns[i + count];
    if (
      !ja ||
      !zh ||
      ja.speaker !== zh.speaker ||
      !/[ぁ-ヿ]/u.test(ja.words.map((n) => toString(n)).join("")) ||
      /[ぁ-ヿ]/u.test(zh.words.map((n) => toString(n)).join(""))
    ) {
      return [paragraph];
    }
    result.push({
      type: "paragraph",
      data: { hProperties: { className: ["lf-dialogue-turn"] } },
      children: [
        {
          type: "strong",
          data: {
            hName: "span",
            hProperties: { className: ["lf-dialogue-speaker"] },
          },
          children: [{ type: "text", value: ja.speaker }],
        },
        {
          type: "strong",
          data: { hName: "span", hProperties: { lang: "ja" } },
          children: ja.words,
        },
        {
          type: "strong",
          data: {
            hName: "span",
            hProperties: { lang: "zh-Hans", className: ["lf-translation"] },
          },
          children: zh.words,
        },
      ],
    });
  }
  return result;
}

function remarkStudyAnnotations() {
  return (tree: Root) => {
    visit(tree, "blockquote", (quote) => {
      quote.children = quote.children.flatMap<(typeof quote.children)[number]>(
        (node) => (node.type === "paragraph" ? dialogueTurns(node) : [node]),
      );
    });
    visit(tree, "table", (table) => {
      const [heading, ...rows] = table.children;
      if (!heading) return;
      const headers = heading.children.map((cell) => toString(cell));
      if (!shouldStackTable(headers)) return;

      table.data = { hProperties: { dataStack: true } };
      for (const row of rows) {
        for (const [index, cell] of row.children.entries()) {
          if (headers[index]) {
            cell.data = { hProperties: { dataColumnLabel: headers[index] } };
          }
        }
      }
    });
    visit(tree, "textDirective", (node) => {
      const language = node.attributes?.lang === "zh-Hans" ? "zh-Hans" : "ja";
      switch (node.name) {
        case "quote":
          node.data = { hName: "q", hProperties: { lang: language } };
          break;
        case "aside":
          node.data = { hName: "span", hProperties: { dataStudyAside: true } };
          break;
        case "mark":
          node.data = { hName: "mark" };
          break;
        case "ja":
          node.data = { hName: "span", hProperties: { lang: "ja" } };
          break;
        case "ruby":
          node.data = {
            hName: "span",
            hProperties: { dataStudyReading: node.attributes?.reading ?? "" },
          };
          break;
        case "term":
          node.data = {
            hName: "span",
            hProperties: { dataStudyTerm: node.attributes?.id ?? "" },
          };
          break;
        default:
          node.data = { hName: "span" };
      }
    });
  };
}

const remarkPlugins = [remarkGfm, remarkCjkFriendly, remarkDirective, remarkStudyAnnotations];

export function ConceptLink({
  content,
  id,
  children,
}: {
  content: ContentIndex;
  id: string;
  children: ReactNode;
}) {
  const word = content.words.get(id);
  const grammar = content.grammars.get(id);
  if (!word && !grammar) return <span lang="ja">{children}</span>;

  const kind = word ? "word" : "grammar";
  return (
    <LookupTrigger
      className="lf-concept-link"
      item={{ kind, id }}
      lang="ja"
      label={
        word ? `查看词条：${word.surface}` : `查看语法：${grammar?.pattern}`
      }
    >
      {children}
    </LookupTrigger>
  );
}

function buildStudyComponents(content: ContentIndex): Components {
  return {
    blockquote({ children }) {
      return <blockquote className="lf-quote-block">{children}</blockquote>;
    },
    table({ node, children }) {
      return (
        <ContentTable stacked={node?.properties.dataStack === true}>
          {children}
        </ContentTable>
      );
    },
    th({ node: _node, ...props }) {
      return (
        <th
          scope="col"
          className="text-left"
          {...props}
        />
      );
    },
    td({ node, children, style }) {
      const label = node?.properties.dataColumnLabel;
      return (
        <td
          style={style}
          className="align-top border-[var(--lf-border)] not-first:border-l"
        >
          <TableCellContent
            label={typeof label === "string" ? label : undefined}
          >
            {children}
          </TableCellContent>
        </td>
      );
    },
    span({ node, children, ...props }) {
      const termId = node?.properties.dataStudyTerm;
      if (typeof termId === "string") {
        return (
          <ConceptLink content={content} id={termId}>
            {children}
          </ConceptLink>
        );
      }
      if (node?.properties.dataStudyAside) {
        return (
          <span className="text-[0.92em] text-[var(--lf-muted)]">
            （{children}）
          </span>
        );
      }
      const reading = node?.properties.dataStudyReading;
      if (typeof reading === "string" && reading.trim()) {
        return (
          <ruby className="whitespace-nowrap" lang="ja">
            {children}
            <rt>{reading.trim()}</rt>
          </ruby>
        );
      }
      return <span {...props}>{children}</span>;
    },
    a({ href, children, title }) {
      const jump = href?.startsWith("#");
      return (
        <a
          href={href}
          title={title}
          className={
            jump
              ? "inline-flex items-baseline gap-0.5 font-medium text-[var(--lf-accent)] hover:underline"
              : undefined
          }
        >
          {jump && (
            <CornerDownRight
              size={13}
              className="inline self-center shrink-0"
              aria-hidden="true"
            />
          )}
          {children}
        </a>
      );
    },
  };
}

export function RichText({
  markdown,
  content,
}: {
  markdown: string;
  content: ContentIndex;
}) {
  const components = useMemo(() => buildStudyComponents(content), [content]);
  return (
    <div className="lf-prose">
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        skipHtml
        components={components}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
