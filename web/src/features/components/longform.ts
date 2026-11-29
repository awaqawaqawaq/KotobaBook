import type { ContentBlock } from "../../curriculum/protocol";

export const longform: ContentBlock[] = [
  {
    id: "longform-intro",
    type: "prose",
    markdown: `同事问你为什么要先走，你可能会说:quote[:ruby[用事]{reading=ようじ}があるので、先に:ruby[帰]{reading=かえ}ります]。和熟悉的朋友说话时，也可以说:quote[用事があるから、先に帰るね]。这两句都在交代**先走的理由**:aside[有事要办]。先找出理由从句，再看说话人如何用:term[ので]{id=grammar-node}或:term[から]{id=grammar-kara}接到后面的决定。

这一节会分开三个容易混在一起的判断：**时态**决定事情处于什么时间，**接续**决定两个从句怎样连起来，**语气**则取决于整句话怎么说。举个例子，:quote[今日は休みだから、家にいる]里的 \`だ\` 属于名词谓语的接续；:quote[家にいます]里的敬体和你对谁说话有关。*第一次读时，把注意力放在连接词两边。* 想先确认名词怎么接，可以直接看[接续速查表](#longform-forms)。`,
  },
  {
    id: "longform-syntax",
    type: "heading",
    level: 3,
    text: "一、先找理由，再找结论",
  },
  {
    id: "longform-analysis",
    type: "prose",
    markdown: `#### 1. 看连接词前后的两件事

把:quote[今日は:ruby[疲]{reading=つか}れたから、もう:ruby[寝]{reading=ね}る]暂时拆成两个独立的句子：:quote[今日は疲れた]和:quote[もう寝る]。前一句陈述今天的状态，后一句给出接下来的决定。加上:term[から]{id=grammar-kara} :aside[这里说明原因]后，听话人就知道说话人把这份疲惫当成了早点睡觉的理由。这个拆法在长句里也管用。即使理由里还有:quote[朝からずっと働いていた]这样的背景，第一次读的时候也可以:mark[先找主干]，把具体细节留到第二遍。

> 已经听懂「为什么」的人，通常更关心说话人打算怎么做。练习时先用一句中文指出结论，再回头核对理由。

##### 自己拆一句

1. 先读到句末，圈出真正的动作或决定。
   - :quote[もう寝る]的动作是:term[寝る]{id=word-neru}。这里的:ja[もう]指接下来就要睡，在别处也可能表示「已经」。
   - :quote[先に帰ります]的动作来自:term[帰る]{id=word-kaeru}。:ja[先に]补充的是动作的顺序。
2. 找到连接词，把它前面的部分完整地读一遍。前面的时间、否定和修饰成分都属于这个理由。
3. 把理由换成另一个事实，确认后半句还有没有道理。比如把「疲れた」换成「明日は朝早い」，仍然可以保留「もう寝る」。`,
  },
  { id: "longform-tired", type: "example", exampleId: "example-tired" },
  {
    id: "longform-parts",
    type: "comparison",
    title: "同一句话，分开看两部分",
    items: [
      {
        title: "理由",
        text: "今日は疲れた",
        meaning: "今天累了。陈述说话人的状态。",
      },
      {
        title: "结论",
        text: "もう寝る",
        meaning: "接下来就睡。陈述说话人的决定。",
      },
    ],
  },
  {
    id: "longform-connection",
    type: "heading",
    level: 3,
    text: "二、检查接续，尤其是名词和な形容词",
  },
  {
    id: "longform-forms-intro",
    type: "prose",
    markdown: `日语的谓语可以是动词、形容词，也可以是名词。上面已经用过:quote[疲れたから]，接下来试试:quote[休みだから]和:quote[休みなので]。三个例子都在说理由。名词和な形容词的关键变化在连接词前面:aside[下表带底色的位置]。比较时开口读一遍，再把整段放回完整的句子里。`,
  },
  {
    id: "longform-forms",
    type: "prose",
    markdown: `| 前接内容 | 用から | 用ので |
| --- | --- | --- |
| 动词「行く」 | 行くから | 行くので |
| い形容词「高い」 | 高いから | 高いので |
| な形容词:quote[静か] | 静か:mark[だ]から | 静か:mark[な]ので |
| 名词:quote[休み] | 休み:mark[だ]から | 休み:mark[な]ので |

#### 2. 换时态和肯否定时，先读谓语

如果要表达「因为昨天休息，所以今天有时间」，可以说:quote[昨日は休みだったから、今日は時間がある]。先把「昨天休息」说完整，再接上连接词。否定也可以按这个顺序处理：先看:quote[今日は休みじゃない]，再读:quote[今日は休みじゃないから、出かけられない]。可以把过程记成 \`确定谓语 → 接上理由 → 补完整句\`。*时态和否定落在谓语本身。* 找到完整的理由从句之后，可以[用一道填空检查名词接续](#longform-practice)。`,
  },
  {
    id: "longform-context",
    type: "heading",
    level: 3,
    text: "三、把语气放回对话里读",
  },
  {
    id: "longform-context-text",
    type: "prose",
    markdown: `想象你在办公室已经收拾好东西，同事还在开会。你和身边的人说:quote[用事があるので、先に帰ります]，是在解释自己为什么先走。换成跟熟悉的朋友道别，:quote[用事があるから、先に帰るね]也能达到相同目的。前一句的:term[ので]{id=grammar-node}常把注意力引向背景，后一句用:term[から]{id=grammar-kara}直接交代理由。两句听起来不同，还有:quote[帰ります]和:quote[帰るね]在起作用。只替换连接词时，记得:mark[连句末一起读一遍]。

#### 对话里的停顿也提供线索

> **A**　:quote[もう帰るの？]  
> **B**　:quote[うん、明日は朝早いから、今日は早めに帰るね。]

这里 B 先确认要走，然后说理由，最后再说决定。「明日は朝早い」单独拿出来是一个事实；加上「から」以后，就能回答 A 话里那个没说全的「为什么」。读到更长的回复时，你还可以试着给背景、理由和决定分别画线。即使中间碰见生词，先看清这三段的关系，往往也能继续跟上下文。

| 场景 | 理由 | 决定 | 听起来怎样 |
| --- | --- | --- | --- |
| 跟同事道别 | :ruby[用事]{reading=ようじ}がある:term[ので]{id=grammar-node} | :ruby[先]{reading=さき}に:ruby[帰]{reading=かえ}ります | 交代先走的背景，用敬体结束。 |
| 跟朋友道别 | :ruby[明日]{reading=あした}は:ruby[朝]{reading=あさ}が:ruby[早]{reading=はや}い:term[から]{id=grammar-kara} | :ruby[今日]{reading=きょう}は:ruby[早]{reading=はや}めに:ruby[帰]{reading=かえ}るね | 直接说明理由，句末用「ね」接住对话。 |`,
  },
  { id: "longform-leave", type: "example", exampleId: "example-leave" },
  {
    id: "longform-practice",
    type: "exercise",
    exerciseId: "ex-node-noun",
  },
  {
    id: "longform-expand",
    type: "accordion",
    title: "展开解析：为什么这里要用「なので」？",
    children: [
      {
        id: "longform-answer",
        type: "prose",
        markdown: `题目要求用:term[ので]{id=grammar-node}。理由从句里的:quote[休み]是名词:aside[这里表示休息日]，整段接成:quote[今日は休みなので]。如果把理由改成动词:quote[明日は早く起きる]，连接处就可以直接写:quote[明日は早く起きるので]。对照两句读时，把注意力放在连接词前一个词上。

再试一个改写：保留:quote[家にいる]，把理由换成:quote[天気が悪い]。因为:ja[悪い]是い形容词，可以说:quote[天気が悪いので、家にいる]。[回到接续表](#longform-forms) 核对这一行，再比较:quote[天気が悪いから、家にいる]。`,
      },
    ],
  },
];
