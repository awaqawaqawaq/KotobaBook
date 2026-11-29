const partsOfSpeech: Record<string, string> = {
  n: "名词", "n-pref": "前缀性名词", "n-suf": "后缀性名词", pn: "代词", num: "数词", ctr: "量词",
  "adj-i": "い形容词", "adj-ix": "い形容词（いい型）", "adj-na": "な形容词", "adj-no": "の形修饰",
  "adj-f": "连体修饰", "adj-pn": "连体词", "adj-t": "タルト型形容词",
  adv: "副词", "adv-to": "と型副词", conj: "接续词", int: "感叹词", prt: "助词",
  aux: "助动成分", "aux-v": "助动词", "aux-adj": "补助形容词", cop: "系词",
  exp: "惯用表达", pref: "前缀", suf: "后缀", vi: "自动词", vt: "他动词",
  v1: "一段动词", "v1-s": "一段动词（くれる型）", vk: "カ变动词",
  vs: "可接する的名词", "vs-i": "サ变动词", "vs-s": "サ变动词（特殊活用）",
  "vs-c": "サ变动词（古语）", vz: "ザ变动词", "v-unspec": "动词",
  v5u: "ワ行五段动词", v5k: "カ行五段动词", v5g: "ガ行五段动词",
  v5s: "サ行五段动词", v5t: "タ行五段动词", v5n: "ナ行五段动词",
  v5b: "バ行五段动词", v5m: "マ行五段动词", v5r: "ラ行五段动词",
  "v5k-s": "カ行五段动词（行く型）", "v5r-i": "ラ行五段动词（不规则）",
  "v5u-s": "ワ行五段动词（特殊活用）", v5aru: "五段动词（ある特殊活用）",
};

export function partOfSpeech(code: string, labels: Record<string, string>) {
  return partsOfSpeech[code] ?? labels[code] ?? code;
}
