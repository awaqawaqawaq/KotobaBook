import type { Exercise, Lesson } from "../curriculum/protocol";

export const lessonTypes: Record<Lesson["type"], string> = {
  grammar: "语法",
  vocabulary: "词汇",
  reading: "阅读",
  practice: "练习",
  review: "复习",
  assessment: "测评",
};

export const exerciseTypes: Record<Exercise["type"], string> = {
  multiple_choice: "选择题",
  multiple_select: "多选题",
  fill_blank: "填空题",
  conjugation: "变形题",
  reading: "读音题",
  translation: "翻译题",
  comprehension: "阅读理解",
  matching: "配对题",
  reordering: "排序题",
};

export const partsOfSpeech: Record<string, string> = {
  noun: "名词",
  verb: "动词",
  i_adj: "い形容词",
  na_adj: "な形容词",
  adverb: "副词",
  particle: "助词",
  conjunction: "接续词",
  expression: "表达",
};

export function formatLessonNumber(order: number): string {
  return String(order).padStart(2, "0");
}
