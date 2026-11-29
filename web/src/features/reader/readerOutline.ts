import type { ContentBlock, Lesson } from "../../curriculum/protocol";
import type { SectionLink } from "../../hooks/useReadingPosition";

function blockHeading(block: ContentBlock, index: number): string | undefined {
  switch (block.type) {
    case "heading":
      return block.text;
    case "vocabulary_group":
      return block.title;
    case "summary":
      return "本课小结";
    case "exercise_group":
      return block.title;
    case "table":
      return index === 0 ? "接续表" : undefined;
    case "exercise":
      return "练习";
    default:
      return undefined;
  }
}

export function extractSectionLinks(lesson: Lesson): SectionLink[] {
  const links: SectionLink[] = [];
  let exerciseCount = 0;

  lesson.blocks.forEach((block, index) => {
    if (block.type === "exercise") {
      exerciseCount += 1;
      if (exerciseCount === 1) {
        links.push({ id: block.id, label: "课后练习" });
      }
      return;
    }
    const label = blockHeading(block, index);
    if (label) {
      links.push({ id: block.id, label });
    }
  });

  return links;
}
