import type { ContentBlock, Exercise } from "../../curriculum/protocol";

export const practiceExamples: { label: string; block: ContentBlock }[] = [
  {
    label: "单选",
    block: {
      id: "component-practice-single",
      type: "exercise",
      exerciseId: "ex-youji-meaning",
    },
  },
  {
    label: "填空",
    block: {
      id: "component-practice-blank",
      type: "exercise",
      exerciseId: "ex-kara-connect",
    },
  },
  {
    label: "多选",
    block: {
      id: "component-practice-multiple",
      type: "exercise",
      exerciseId: "preview-place-select",
    },
  },
  {
    label: "配对",
    block: {
      id: "component-practice-matching",
      type: "exercise",
      exerciseId: "preview-schedule-match",
    },
  },
  {
    label: "排序",
    block: {
      id: "component-practice-order",
      type: "exercise",
      exerciseId: "preview-reason-order",
    },
  },
  {
    label: "改错",
    block: {
      id: "component-practice-correction",
      type: "exercise_group",
      title: "改错 · 场所助词",
      markdown:
        "想表达「明天在图书馆学习」，原句写成了 :ja[明日、図書館に勉強します。]",
      exerciseIds: ["preview-correction-locate", "preview-correction-replace"],
    },
  },
  {
    label: "阅读题组",
    block: {
      id: "component-practice-reading",
      type: "exercise_group",
      title: "阅读题组 · 明日の授業",
      markdown:
        "**先生**　:ja[明日の授業に来られますか。]\n\n**佐藤**　:ruby[用事]{reading=ようじ}:ja[があるので、明日は出られません。]\n\n**田中**　:ja[明日は行けます。]",
      exerciseIds: ["preview-reading-person", "preview-reading-evidence"],
    },
  },
];

export const additionalExercises: Exercise[] = [
  {
    id: "preview-place-select",
    type: "multiple_select",
    prompt: "选出所有用「で」标记动作发生场所的句子。",
    options: [
      { id: "study", text: "図書館で勉強します。" },
      { id: "bus", text: "バスで学校に行きます。" },
      { id: "eat", text: "家で昼ご飯を食べます。" },
      { id: "pen", text: "ペンで名前を書きます。" },
    ],
    grading: { mode: "exact", acceptedAnswers: [["study", "eat"]] },
    knowledgeRefs: [],
    explanation:
      "图书馆和家是动作发生的场所。バス表示交通工具，ペン表示写字的工具。",
  },
  {
    id: "preview-schedule-match",
    type: "matching",
    prompt: "把三个词分别配到最贴切的情境。",
    prompts: [
      { id: "plan", text: "予定" },
      { id: "errand", text: "用事" },
      { id: "availability", text: "都合" },
    ],
    options: [
      { id: "bank", text: "要去银行办一件事" },
      { id: "free", text: "确认周五的时间方不方便" },
      { id: "schedule", text: "查看明天下午排好的行程" },
    ],
    grading: { mode: "exact", acceptedAnswers: [["schedule", "bank", "free"]] },
    knowledgeRefs: [
      { kind: "word", id: "word-yotei", role: "review" },
      { kind: "word", id: "word-youji", role: "review" },
      { kind: "word", id: "word-tsugou", role: "review" },
    ],
    explanation:
      "予定表示安排或计划，用事表示要办的事，都合表示时间或情况是否合适。",
  },
  {
    id: "preview-reason-order",
    type: "reordering",
    prompt:
      "依次点选片段，用「から」连接。把理由放前面，再点已选片段可以撤回。",
    options: [
      { id: "result", text: "今日は早く寝ます。" },
      { id: "reason", text: "明日は試験がある" },
      { id: "link", text: "から、" },
    ],
    grading: {
      mode: "exact",
      acceptedAnswers: [["reason", "link", "result"]],
      referenceAnswers: ["明日は試験があるから、今日は早く寝ます。"],
    },
    knowledgeRefs: [{ kind: "grammar", id: "grammar-kara", role: "review" }],
    explanation:
      "「明日は試験がある」是理由。接上「から」后，再说今天要早点睡。",
  },
  {
    id: "preview-correction-locate",
    type: "multiple_choice",
    prompt: "哪个片段需要修改？",
    options: [
      { id: "time", text: "明日" },
      { id: "place", text: "図書館に" },
      { id: "action", text: "勉強します" },
    ],
    grading: { mode: "exact", acceptedAnswers: ["place"] },
    knowledgeRefs: [],
    explanation:
      "「図書館に」所用的助词需要修改。这里的图书馆是学习这一动作发生的场所。",
  },
  {
    id: "preview-correction-replace",
    type: "multiple_choice",
    prompt: "填哪个助词能表达「在图书馆学习」？　図書館＿＿勉強します。",
    options: [
      { id: "ni", text: "に" },
      { id: "wo", text: "を" },
      { id: "de", text: "で" },
    ],
    grading: {
      mode: "exact",
      acceptedAnswers: ["de"],
      referenceAnswers: ["明日、図書館で勉強します。"],
    },
    knowledgeRefs: [],
    explanation: "用「场所＋で＋动作」表达动作发生在哪里。",
  },
  {
    id: "preview-reading-person",
    type: "comprehension",
    prompt: "根据对话，谁明天不能来上课？",
    options: [
      { id: "sato", text: "佐藤" },
      { id: "tanaka", text: "田中" },
      { id: "both", text: "两个人都不能来" },
    ],
    grading: { mode: "exact", acceptedAnswers: ["sato"] },
    knowledgeRefs: [],
    explanation:
      "佐藤说「明日は出られません」，意思是明天不能来上课。田中说了明天能来。",
  },
  {
    id: "preview-reading-evidence",
    type: "comprehension",
    prompt: "哪句话说明了不能上课的原因？",
    options: [
      { id: "question", text: "明日の授業に来られますか。" },
      { id: "reason", text: "用事があるので、明日は出られません。" },
      { id: "can", text: "明日は行けます。" },
    ],
    grading: { mode: "exact", acceptedAnswers: ["reason"] },
    knowledgeRefs: [{ kind: "grammar", id: "grammar-node", role: "review" }],
    explanation:
      "「ので」前面的「用事がある」表示理由，后面的「明日は出られません」表示结果。",
  },
];
