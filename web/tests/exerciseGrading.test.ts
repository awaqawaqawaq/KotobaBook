import { expect, test } from "bun:test";
import {
  canSubmitExercise,
  exerciseReferenceAnswers,
  isCorrectExerciseAnswer,
} from "../src/curriculum/exerciseGrading";
import type { Exercise } from "../src/curriculum/protocol";

const multipleSelectExercise: Exercise = {
  id: "preview-place-select",
  type: "multiple_select",
  prompt: "选出表示动作场所的句子",
  knowledgeRefs: [],
  explanation: "",
  options: [
    { id: "study", text: "図書館で勉強する" },
    { id: "eat", text: "食堂で昼ご飯を食べる" },
    { id: "bus", text: "バスで行く" },
  ],
  grading: { mode: "exact", acceptedAnswers: [["study", "eat"]] },
};

const matchingExercise: Exercise = {
  id: "preview-schedule-match",
  type: "matching",
  prompt: "把词条与对应情境配对",
  knowledgeRefs: [],
  explanation: "",
  prompts: [
    { id: "p1", text: "予定" },
    { id: "p2", text: "用事" },
    { id: "p3", text: "都合" },
  ],
  options: [
    { id: "schedule", text: "查看明天下午排好的行程" },
    { id: "bank", text: "临时去银行办点事" },
    { id: "free", text: "确认周六方不方便见面" },
  ],
  grading: { mode: "exact", acceptedAnswers: [["schedule", "bank", "free"]] },
};

const reorderingExercise: Exercise = {
  id: "preview-reason-order",
  type: "reordering",
  prompt: "排列句子片段",
  knowledgeRefs: [],
  explanation: "",
  options: [
    { id: "reason", text: "雨が降った" },
    { id: "link", text: "ので" },
    { id: "result", text: "中止になった" },
  ],
  grading: {
    mode: "exact",
    acceptedAnswers: [
      ["reason", "link", "result"],
      ["link", "reason", "result"],
    ],
  },
};

test("多选忽略点击顺序，但要求选全且没有多选", () => {
  expect(isCorrectExerciseAnswer(multipleSelectExercise, ["eat", "study"])).toBe(true);
  expect(isCorrectExerciseAnswer(multipleSelectExercise, ["study"])).toBe(false);
  expect(
    isCorrectExerciseAnswer(multipleSelectExercise, ["study", "bus", "eat"]),
  ).toBe(false);
});

test("配对按题目顺序判定，所有项目均有选择才能提交", () => {
  expect(canSubmitExercise(matchingExercise, ["schedule", "", "free"])).toBe(false);
  expect(
    isCorrectExerciseAnswer(matchingExercise, ["schedule", "bank", "free"]),
  ).toBe(true);
  expect(
    isCorrectExerciseAnswer(matchingExercise, ["bank", "schedule", "free"]),
  ).toBe(false);
  expect(exerciseReferenceAnswers(matchingExercise)[0]).toContain(
    "予定 → 查看明天下午排好的行程",
  );
});

test("排序区分先后，并接受明确列出的多个顺序", () => {
  expect(canSubmitExercise(reorderingExercise, ["reason", "link"])).toBe(false);
  expect(
    isCorrectExerciseAnswer(reorderingExercise, ["reason", "link", "result"]),
  ).toBe(true);
  expect(
    isCorrectExerciseAnswer(reorderingExercise, ["link", "reason", "result"]),
  ).toBe(true);
  expect(
    isCorrectExerciseAnswer(reorderingExercise, ["result", "link", "reason"]),
  ).toBe(false);
});

test("文本答案沿用日语字符规范化和首尾空格处理", () => {
  const exercise: Exercise = {
    id: "kana",
    type: "fill_blank",
    prompt: "假名",
    knowledgeRefs: [],
    explanation: "",
    grading: { mode: "exact", acceptedAnswers: ["が"] },
  };
  expect(isCorrectExerciseAnswer(exercise, " か\u3099 ")).toBe(true);
  expect(isCorrectExerciseAnswer(exercise, "か")).toBe(false);
});
